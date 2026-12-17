// ═══════════════════════════════════════════════════════════════
// Edge Function: admin-create-user
// Membuat user baru. Hanya bisa dipanggil oleh Admin Utama.
// ═══════════════════════════════════════════════════════════════

import {
  json,
  preflight,
  badRequest,
  serverError,
  requireSuperAdmin,
  serviceHeaders,
  writeAudit,
  generateTempPassword,
  isEmail,
  isPhone,
  isStrongPassword,
} from '../_shared/utils.ts'

// ── Handler utama ─────────────────────────────────────────────────
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight()
  if (req.method !== 'POST') return json({ error: 'Metode tidak didukung.' }, 405)

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
  const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

  try {
    const auth = await requireSuperAdmin(req, SUPABASE_URL, ANON_KEY)
    if (!auth.ok) return auth.response

    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') return badRequest('Data tidak valid.')

    const fullName = String(body.fullName ?? '').trim()
    const email = String(body.email ?? '').trim().toLowerCase()
    const phone = body.phone ? String(body.phone).trim() : null
    const startAt = new Date(String(body.subscriptionStartAt ?? ''))
    const endAt = new Date(String(body.subscriptionEndAt ?? ''))
    const internalNotes = body.internalNotes ? String(body.internalNotes).trim() : null
    const avatarUrl = body.avatarUrl ? String(body.avatarUrl) : null
    const avatarPublicId = body.avatarPublicId ? String(body.avatarPublicId) : null
    const generatePassword = body.generatePassword === true
    let tempPassword = body.tempPassword ? String(body.tempPassword) : null

    if (fullName.length < 2) return badRequest('Nama lengkap minimal 2 karakter.')
    if (!isEmail(email)) return badRequest('Format email tidak valid.')
    if (phone && !isPhone(phone)) return badRequest('Format nomor telepon tidak valid.')
    if (isNaN(startAt.getTime()) || isNaN(endAt.getTime())) return badRequest('Tanggal langganan tidak valid.')
    if (endAt.getTime() <= startAt.getTime()) return badRequest('Tanggal berakhir harus setelah tanggal mulai.')

    if (generatePassword || !tempPassword) {
      tempPassword = generateTempPassword()
    } else if (!isStrongPassword(tempPassword)) {
      return badRequest('Kata sandi sementara minimal 10 karakter, mengandung huruf besar, huruf kecil, dan angka.')
    }

    // Cek duplikat email
    const dupeRes = await fetch(
      `${SUPABASE_URL}/rest/v1/profiles?email=eq.${encodeURIComponent(email)}&select=id&limit=1`,
      { headers: serviceHeaders(SERVICE_KEY) },
    )
    if (!dupeRes.ok) return serverError()
    if ((await dupeRes.json()).length > 0) return badRequest('Email sudah digunakan oleh user lain.')

    // Buat auth user
    const createRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
      method: 'POST',
      headers: serviceHeaders(SERVICE_KEY),
      body: JSON.stringify({
        email,
        password: tempPassword,
        email_confirm: true,
        user_metadata: { full_name: fullName, created_by: 'admin' },
      }),
    })
    const created = await createRes.json()
    if (!createRes.ok) {
      const msg = created?.msg === 'A user with this email address has already been registered'
        ? 'Email sudah terdaftar di sistem autentikasi.'
        : 'Gagal membuat akun baru.'
      return json({ error: msg }, createRes.status)
    }
    const userId: string = created.id

    // Buat profil
    const profileRes = await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
      method: 'POST',
      headers: serviceHeaders(SERVICE_KEY),
      body: JSON.stringify({
        id: userId,
        full_name: fullName,
        email,
        phone,
        avatar_url: avatarUrl,
        avatar_public_id: avatarPublicId,
        role: 'user',
        account_status: 'active',
        subscription_start_at: startAt.toISOString(),
        subscription_end_at: endAt.toISOString(),
        must_change_password: true,
        internal_notes: internalNotes,
        created_by: auth.userId,
      }),
    })
    if (!profileRes.ok) {
      // Rollback: hapus auth user
      await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
        method: 'DELETE',
        headers: serviceHeaders(SERVICE_KEY),
      })
      const err = await profileRes.json().catch(() => null)
      const msg = String(err?.message ?? '').includes('duplicate key')
        ? 'Email sudah digunakan oleh user lain.'
        : 'Gagal menyimpan profil user.'
      return json({ error: msg }, profileRes.status)
    }

    await writeAudit(SUPABASE_URL, SERVICE_KEY, {
      actorId: auth.userId,
      targetUserId: userId,
      action: 'user_created',
      metadata: { email, full_name: fullName },
    })

    return json({ id: userId, email, fullName, tempPassword })
  } catch (e) {
    console.error('admin-create-user error:', e)
    return serverError('Gagal membuat user. Coba lagi.')
  }
})
