/**
 * Seeder Layananku — Setup database dan Admin Utama pertama.
 *
 * Jalankan SATU KALI dari root project:
 *   node scripts/seed-admin.js
 *
 * Prasyarat:
 *   - Sudah mengisi SUPABASE_SERVICE_ROLE_KEY, VUE_APP_SUPABASE_URL,
 *     SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_ADMIN_NAME di frontend/.env
 *   - Node.js v18+ (fetch bawaan)
 */

const fs = require('fs')
const path = require('path')

// ── Baca .env ────────────────────────────────────────────────────────────────
function loadEnv (filePath) {
  if (!fs.existsSync(filePath)) {
    console.error(`[error] File .env tidak ditemukan: ${filePath}`)
    process.exit(1)
  }
  const lines = fs.readFileSync(filePath, 'utf8').split('\n')
  const env = {}
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx < 0) continue
    const key = trimmed.slice(0, idx).trim()
    const value = trimmed.slice(idx + 1).trim()
    env[key] = value
  }
  return env
}

const envPath = path.resolve(__dirname, '../../frontend/.env')
const env = loadEnv(envPath)

const SUPABASE_URL = env.VUE_APP_SUPABASE_URL
const SERVICE_KEY  = env.SUPABASE_SERVICE_ROLE_KEY
const ADMIN_EMAIL  = env.SEED_ADMIN_EMAIL
const ADMIN_PASS   = env.SEED_ADMIN_PASSWORD
const ADMIN_NAME   = env.SEED_ADMIN_NAME || 'Admin Utama'

// ── Validasi ──────────────────────────────────────────────────────────────────
const missing = []
if (!SUPABASE_URL)  missing.push('VUE_APP_SUPABASE_URL')
if (!SERVICE_KEY)   missing.push('SUPABASE_SERVICE_ROLE_KEY')
if (!ADMIN_EMAIL)   missing.push('SEED_ADMIN_EMAIL')
if (!ADMIN_PASS)    missing.push('SEED_ADMIN_PASSWORD')
if (missing.length) {
  console.error('[error] Variabel berikut belum diisi di frontend/.env:')
  missing.forEach(k => console.error(`  - ${k}`))
  process.exit(1)
}

const headers = {
  apikey: SERVICE_KEY,
  Authorization: `Bearer ${SERVICE_KEY}`,
  'Content-Type': 'application/json',
  Prefer: 'return=representation'
}

// ── Helper ────────────────────────────────────────────────────────────────────
async function req (method, path, body) {
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  })
  const text = await res.text()
  let data
  try { data = JSON.parse(text) } catch { data = text }
  return { ok: res.ok, status: res.status, data }
}

function ok (label) { console.log(`  ✓ ${label}`) }
function info (label) { console.log(`  ℹ ${label}`) }
function fail (label, detail) {
  console.error(`  ✗ ${label}`)
  if (detail) console.error(`    ${JSON.stringify(detail)}`)
  process.exit(1)
}

// ── Jalankan migrasi SQL ───────────────────────────────────────────────────────
async function runMigration () {
  const sqlPath = path.resolve(__dirname, '../supabase/migrations/20260101000001_create_auth_profiles_and_subscription.sql')
  if (!fs.existsSync(sqlPath)) {
    fail('File migrasi tidak ditemukan', sqlPath)
  }
  const sql = fs.readFileSync(sqlPath, 'utf8')

  console.log('\n[1/3] Menjalankan migrasi database…')
  const res = await req('POST', '/rest/v1/rpc/exec_sql', { query: sql }).catch(() => null)

  // Supabase REST tidak punya endpoint exec_sql publik; gunakan query langsung via pg endpoint
  // Fallback: jalankan via SQL Editor API (hanya tersedia di management API, bukan REST biasa)
  // Kita gunakan pendekatan memecah SQL per statement dan jalankan via RPC sederhana.
  // Karena Supabase tidak expose DDL via REST, kita buat fungsi exec sementara lewat auth admin.
  
  // Gunakan Supabase Management API (pg endpoint)
  const mgmtRes = await fetch(
    `https://api.supabase.com/v1/projects/${extractProjectId(SUPABASE_URL)}/database/query`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ query: sql })
    }
  )

  if (mgmtRes.ok) {
    ok('Migrasi database berhasil dijalankan via Management API')
    return
  }

  // Jika Management API tidak tersedia, instruksikan manual
  const mgmtErr = await mgmtRes.text().catch(() => '')
  info('Management API tidak tersedia atau memerlukan Personal Access Token.')
  info('Migrasi perlu dijalankan manual via Supabase SQL Editor.')
  info(`File: backend/supabase/migrations/20260101000001_create_auth_profiles_and_subscription.sql`)
  info('Lanjut ke pembuatan Admin Utama (asumsikan migrasi sudah dijalankan)…')
}

function extractProjectId (url) {
  // https://xyzabc.supabase.co → xyzabc
  const match = url.match(/https:\/\/([^.]+)\.supabase\.co/)
  return match ? match[1] : ''
}

// ── Buat Auth User ─────────────────────────────────────────────────────────────
async function createAuthUser () {
  console.log('\n[2/3] Membuat Auth user Admin Utama…')

  // Cek apakah email sudah terdaftar
  const listRes = await req('GET', `/auth/v1/admin/users?page=1&per_page=50`)
  if (listRes.ok && Array.isArray(listRes.data?.users)) {
    const existing = listRes.data.users.find(u => u.email === ADMIN_EMAIL)
    if (existing) {
      info(`User ${ADMIN_EMAIL} sudah ada di Auth (id: ${existing.id}). Melewati pembuatan.`)
      return existing.id
    }
  }

  const res = await req('POST', '/auth/v1/admin/users', {
    email: ADMIN_EMAIL,
    password: ADMIN_PASS,
    email_confirm: true,
    user_metadata: { full_name: ADMIN_NAME }
  })

  if (!res.ok) {
    const msg = res.data?.msg || res.data?.message || JSON.stringify(res.data)
    if (String(msg).toLowerCase().includes('already been registered') || String(msg).toLowerCase().includes('already exists')) {
      info(`User ${ADMIN_EMAIL} sudah terdaftar. Mencoba mengambil ID…`)
      const list2 = await req('GET', `/auth/v1/admin/users?page=1&per_page=200`)
      if (list2.ok && Array.isArray(list2.data?.users)) {
        const found = list2.data.users.find(u => u.email === ADMIN_EMAIL)
        if (found) return found.id
      }
      fail('Tidak dapat menemukan user yang sudah ada', res.data)
    }
    fail(`Gagal membuat Auth user: ${msg}`, res.data)
  }

  const userId = res.data?.id
  if (!userId) fail('Response tidak mengandung user ID', res.data)
  ok(`Auth user dibuat: ${ADMIN_EMAIL} (id: ${userId})`)
  return userId
}

// ── Buat Profil Admin ──────────────────────────────────────────────────────────
async function createProfile (userId) {
  console.log('\n[3/3] Membuat profil Admin Utama di tabel profiles…')

  // Cek apakah profil sudah ada
  const checkRes = await req('GET', `/rest/v1/profiles?id=eq.${userId}&select=id&limit=1`)
  if (checkRes.ok && Array.isArray(checkRes.data) && checkRes.data.length > 0) {
    info('Profil sudah ada. Memastikan role super_admin…')
    const patchRes = await req('PATCH', `/rest/v1/profiles?id=eq.${userId}`, {
      role: 'super_admin',
      account_status: 'active',
      must_change_password: false
    })
    if (!patchRes.ok) fail('Gagal memperbarui role profil', patchRes.data)
    ok('Profil diperbarui menjadi super_admin')
    return
  }

  const now = new Date().toISOString()
  const farFuture = new Date('2126-01-01T00:00:00Z').toISOString()

  const res = await req('POST', '/rest/v1/profiles', {
    id: userId,
    full_name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    role: 'super_admin',
    account_status: 'active',
    subscription_start_at: now,
    subscription_end_at: farFuture,
    must_change_password: false
  })

  if (!res.ok) {
    const msg = res.data?.message || JSON.stringify(res.data)
    if (String(msg).includes('duplicate key') || String(msg).includes('already exists')) {
      info('Profil sudah ada (duplikat). Melewati.')
      return
    }
    fail(`Gagal membuat profil: ${msg}`, res.data)
  }

  ok(`Profil Admin Utama berhasil dibuat`)
}

// ── Buat app_settings default ─────────────────────────────────────────────────
async function ensureAppSettings () {
  const checkRes = await req('GET', '/rest/v1/app_settings?id=eq.1&select=id&limit=1')
  if (checkRes.ok && Array.isArray(checkRes.data) && checkRes.data.length > 0) {
    info('app_settings sudah ada.')
    return
  }
  const res = await req('POST', '/rest/v1/app_settings', { id: 1 })
  if (res.ok) {
    ok('app_settings default dibuat')
  } else {
    info('app_settings sudah ada atau tidak bisa dibuat via REST (normal).')
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────
;(async () => {
  console.log('╔══════════════════════════════════════╗')
  console.log('║   Layananku — Seeder Setup Awal      ║')
  console.log('╚══════════════════════════════════════╝')
  console.log(`\nTarget  : ${SUPABASE_URL}`)
  console.log(`Admin   : ${ADMIN_EMAIL}`)
  console.log(`Nama    : ${ADMIN_NAME}`)

  await runMigration()
  const userId = await createAuthUser()
  await createProfile(userId)
  await ensureAppSettings()

  console.log('\n╔══════════════════════════════════════╗')
  console.log('║   Setup selesai!                     ║')
  console.log('╚══════════════════════════════════════╝')
  console.log(`\nSilakan login ke aplikasi:`)
  console.log(`  Email    : ${ADMIN_EMAIL}`)
  console.log(`  Password : ${ADMIN_PASS}`)
  console.log('\n⚠  Setelah berhasil login, hapus variabel SEED_ADMIN_* dari frontend/.env')
})()
