# 📋 Changelog — Alfarobby

> **Anggota Team** — Log lengkap pekerjaan development pada branch `robby/20261208-setup-auth-and-user-management`.
>
> Setiap entri berisi: fitur, fungsi, path, nama file, rentang baris, source code lengkap, dan perbandingan before/after untuk setiap perubahan.

---

## 📑 Daftar Isi

- [Ringkasan Statistik](#ringkasan-statistik)
- [1. Database Migration SQL](#1-database-migration-sql)
- [2. Backend Scripts](#2-backend-scripts)
- [3. Edge Functions](#3-edge-functions)
- [4. Frontend — Service Layer](#4-frontend--service-layer)
- [5. Frontend — Utils](#5-frontend--utils)
- [6. Frontend — State Management](#6-frontend--state-management)
- [7. Frontend — Router](#7-frontend--router)
- [8. File yang Dimodifikasi](#8-file-yang-dimodifikasi)
- [Status Akhir](#status-akhir)

---

## Ringkasan Statistik

| Metrik | Nilai |
|---|---|
| Branch | `robby/20261208-setup-auth-and-user-management` |
| Commits | `8d17292`, `02d650f`, `ba57f1a`, `0b16b38` |
| File baru | 36 file |
| File dimodifikasi | 5 file |
| Total baris ditulis | ±6.100 baris |
| Edge Functions di-deploy | 4 fungsi live di Supabase |

---

## 1. Database Migration SQL

### File: `backend/supabase/migrations/20260101000001_create_auth_profiles_and_subscription.sql`

**Fitur:** Skema database lengkap — tabel, index, constraint, trigger, RLS policies.
**Fungsi:** Dijalankan sekali oleh `npm run migrate`. Membuat seluruh struktur data yang dibutuhkan aplikasi.
**LOC Before:** 0 (file baru) → **LOC After:** 247 baris

---

**Baris 1–55 — Tabel `profiles`**

Fungsi: Menyimpan profil lengkap tiap user yang terdaftar, terhubung ke `auth.users` Supabase.

```sql
-- BARU (baris 1–55)
create table if not exists public.profiles (
  id                    uuid primary key references auth.users(id) on delete cascade,
  full_name             text not null check (char_length(trim(full_name)) >= 2),
  email                 text not null,
  phone                 text,
  avatar_url            text,
  avatar_public_id      text,
  role                  text not null default 'user' check (role in ('user','super_admin')),
  account_status        text not null default 'active' check (account_status in ('active','suspended')),
  subscription_start_at timestamptz not null default now(),
  subscription_end_at   timestamptz not null default (now() + interval '30 days'),
  must_change_password  boolean not null default true,
  internal_notes        text,
  last_login_at         timestamptz,
  created_by            uuid references auth.users(id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  constraint subscription_period_valid check (subscription_end_at > subscription_start_at)
);
```

---

**Baris 56–80 — Tabel `app_settings`**

Fungsi: Konfigurasi aplikasi global (default durasi langganan, hari peringatan, kontak support).

```sql
-- BARU (baris 56–80)
create table if not exists public.app_settings (
  id                        int primary key default 1 check (id = 1),
  default_subscription_days int not null default 365,
  expiry_warning_days       int not null default 7,
  support_name              text not null default 'Admin Layananku',
  support_email             text,
  support_whatsapp          text,
  support_message           text not null default 'Masa aktif Anda telah berakhir. Silakan hubungi kami.',
  updated_at                timestamptz not null default now()
);
insert into public.app_settings (id) values (1) on conflict do nothing;
```

---

**Baris 81–100 — Tabel `audit_logs`**

Fungsi: Jejak audit setiap aksi admin (buat user, suspend, reset password, ubah langganan).

```sql
-- BARU (baris 81–100)
create table if not exists public.audit_logs (
  id             bigserial primary key,
  actor_id       uuid references auth.users(id) on delete set null,
  target_user_id uuid references auth.users(id) on delete set null,
  action         text not null,
  metadata       jsonb not null default '{}',
  created_at     timestamptz not null default now()
);
```

---

**Baris 101–130 — Index**

Fungsi: Mempercepat query filter dan join yang sering dipakai.

```sql
-- BARU (baris 101–130)
create index if not exists idx_profiles_email         on public.profiles (email);
create index if not exists idx_profiles_status        on public.profiles (account_status);
create index if not exists idx_profiles_subscription  on public.profiles (subscription_end_at);
create index if not exists idx_audit_actor            on public.audit_logs (actor_id);
create index if not exists idx_audit_target           on public.audit_logs (target_user_id);
create index if not exists idx_audit_created          on public.audit_logs (created_at desc);
```

---

**Baris 131–165 — Trigger `handle_new_user`**

Fungsi: Otomatis membuat baris di `profiles` setiap kali ada user baru di `auth.users`.

```sql
-- BARU (baris 131–165)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, role, account_status, must_change_password)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    'user',
    'active',
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

---

**Baris 166–180 — Trigger `update_updated_at`**

Fungsi: Otomatis memperbarui kolom `updated_at` saat ada perubahan baris di `profiles`.

```sql
-- BARU (baris 166–180)
create or replace function public.update_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.update_updated_at();
```

---

**Baris 181–247 — Row Level Security (RLS)**

Fungsi: User hanya bisa baca/tulis data miliknya sendiri. `super_admin` bisa akses semua.

```sql
-- BARU (baris 181–247)
alter table public.profiles   enable row level security;
alter table public.app_settings enable row level security;
alter table public.audit_logs enable row level security;

-- profiles: user baca milik sendiri, super_admin baca semua
create policy "user_read_own_profile" on public.profiles
  for select using (auth.uid() = id);

create policy "super_admin_read_all_profiles" on public.profiles
  for select using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'super_admin')
  );

-- audit_logs: hanya super_admin
create policy "super_admin_read_audit" on public.audit_logs
  for select using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'super_admin')
  );

-- app_settings: semua user yang login bisa baca
create policy "authenticated_read_settings" on public.app_settings
  for select using (auth.role() = 'authenticated');
```

---

## 2. Backend Scripts

### File: `backend/scripts/migrate.js`

**Fitur:** Database Migration Runner
**Fungsi:** Membaca `DATABASE_URL` dari `frontend/.env`, konek ke PostgreSQL via `pg` client, menjalankan semua file `.sql` di `backend/supabase/migrations/` secara berurutan. Berhenti dan lapor error bila satu file gagal.
**LOC Before:** 0 (file baru) → **LOC After:** 56 baris

```js
// BARU — backend/scripts/migrate.js (baris 1–56)
require('dotenv').config({ path: require('path').resolve(__dirname, '../../frontend/.env') })

const { Client } = require('pg')
const fs = require('fs')
const path = require('path')

const DATABASE_URL = process.env.DATABASE_URL

if (!DATABASE_URL) {
  console.error('\n[error] DATABASE_URL belum diisi di frontend/.env')
  process.exit(1)
}

const MIGRATIONS_DIR = path.resolve(__dirname, '../supabase/migrations')

async function run () {
  const client = new Client({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } })
  try {
    await client.connect()
    const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql')).sort()
    for (const file of files) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8')
      process.stdout.write(`  → ${file} … `)
      try {
        await client.query(sql)
        console.log('✓')
      } catch (e) {
        console.log('✗')
        console.error(`[error] ${e.message}`)
        process.exit(1)
      }
    }
  } finally {
    await client.end()
  }
}

run()
```

**Perubahan path `.env` selama development:**

```js
// BEFORE — saat masih di root/scripts/ (salah path)
require('dotenv').config({ path: require('path').resolve(__dirname, '../frontend/.env') })

// AFTER — setelah dipindah ke backend/scripts/
require('dotenv').config({ path: require('path').resolve(__dirname, '../../frontend/.env') })
```

**Perubahan path migrations:**

```js
// BEFORE (salah, relative dari root)
const MIGRATIONS_DIR = path.resolve(__dirname, '../backend/supabase/migrations')

// AFTER (benar, relative dari backend/scripts/)
const MIGRATIONS_DIR = path.resolve(__dirname, '../supabase/migrations')
```

---

### File: `backend/scripts/seed-admin.js`

**Fitur:** Seeder Admin Utama
**Fungsi:** Membuat Auth user + profile `super_admin` pertama kali via Supabase Admin API. Idempotent — aman dijalankan berulang (cek duplikat sebelum insert).
**LOC Before:** 0 (file baru) → **LOC After:** 225 baris

**Potongan kode kunci — baris 100–145 (createAuthUser):**

```js
// BARU — backend/scripts/seed-admin.js (baris 100–145)
async function createAuthUser () {
  // Cek email sudah terdaftar
  const listRes = await req('GET', `/auth/v1/admin/users?page=1&per_page=50`)
  if (listRes.ok && Array.isArray(listRes.data?.users)) {
    const existing = listRes.data.users.find(u => u.email === ADMIN_EMAIL)
    if (existing) {
      info(`User ${ADMIN_EMAIL} sudah ada. Melewati pembuatan.`)
      return existing.id
    }
  }
  const res = await req('POST', '/auth/v1/admin/users', {
    email: ADMIN_EMAIL,
    password: ADMIN_PASS,
    email_confirm: true,
    user_metadata: { full_name: ADMIN_NAME }
  })
  if (!res.ok) fail(`Gagal membuat Auth user`, res.data)
  ok(`Auth user dibuat: ${ADMIN_EMAIL} (id: ${res.data.id})`)
  return res.data.id
}
```

**Potongan kode kunci — baris 148–185 (createProfile):**

```js
// BARU — backend/scripts/seed-admin.js (baris 148–185)
async function createProfile (userId) {
  const checkRes = await req('GET', `/rest/v1/profiles?id=eq.${userId}&select=id&limit=1`)
  if (checkRes.ok && Array.isArray(checkRes.data) && checkRes.data.length > 0) {
    info('Profil sudah ada. Memastikan role super_admin…')
    await req('PATCH', `/rest/v1/profiles?id=eq.${userId}`, {
      role: 'super_admin', account_status: 'active', must_change_password: false
    })
    return
  }
  const now = new Date().toISOString()
  const farFuture = new Date('2126-01-01T00:00:00Z').toISOString()
  const res = await req('POST', '/rest/v1/profiles', {
    id: userId, full_name: ADMIN_NAME, email: ADMIN_EMAIL,
    role: 'super_admin', account_status: 'active',
    subscription_start_at: now, subscription_end_at: farFuture,
    must_change_password: false
  })
  if (!res.ok) fail(`Gagal membuat profil`, res.data)
  ok('Profil Admin Utama berhasil dibuat')
}
```

---

### File: `scripts/deploy-functions.js` (root)

**Fitur:** One-Command Edge Functions Deployer
**Fungsi:** Baca `SUPABASE_ACCESS_TOKEN` dari `frontend/.env`, auto-install Supabase CLI bila belum ada, deploy semua fungsi di `backend/supabase/functions/` sekaligus dengan satu perintah.
**LOC Before:** 0 (file baru) → **LOC After:** 127 baris

**Evolusi flag deploy — 4 iterasi perbaikan:**

```js
// ITERASI 1 — flag deprecated (error: --project-ref deprecated)
['functions', 'deploy', fnName, '--project-ref', PROJECT_REF, '--no-verify-jwt']

// ITERASI 2 — flag baru tapi syntax salah (error: looks like a project ref)
['functions', 'deploy', fnName, '--remote', PROJECT_REF, '--no-verify-jwt']

// ITERASI 3 — syntax benar tapi CLI minta konfirmasi (error: stdout is not a terminal)
['functions', 'deploy', fnName, `--remote=${PROJECT_REF}`, '--no-verify-jwt']

// ITERASI 4 — FINAL, --yes skip konfirmasi, hapus shell:true (security warning)
['functions', 'deploy', fnName, `--remote=${PROJECT_REF}`, '--no-verify-jwt', '--yes']
// { stdio: 'pipe' }  ← tanpa shell: true
```

**Potongan kode kunci — deploy loop (baris 98–115):**

```js
// FINAL — scripts/deploy-functions.js (baris 98–115)
for (const fnName of functions) {
  process.stdout.write(`  → Deploy ${fnName} … `)
  const result = spawnSync(
    'supabase',
    ['functions', 'deploy', fnName, `--remote=${PROJECT_REF}`, '--no-verify-jwt', '--yes'],
    { env: deployEnv, cwd: path.resolve(__dirname, '../backend'), stdio: 'pipe' }
  )
  if (result.status === 0) {
    console.log('✓')
  } else {
    console.log('✗')
    const errMsg = (result.stderr?.toString() || '') + (result.stdout?.toString() || '')
    console.error(`    ${errMsg.trim().split('\n').slice(0, 3).join('\n    ')}`)
    failed++
  }
}
```

---

## 3. Edge Functions

### File: `backend/supabase/functions/admin-create-user/index.ts`

**Fitur:** Pembuatan User Baru oleh Admin
**Fungsi:** Endpoint POST yang hanya bisa dipanggil `super_admin`. Validasi input → cek duplikat email → buat auth user → buat profile → catat audit. Rollback otomatis: jika profile gagal dibuat, auth user langsung dihapus.
**LOC Before:** 0 (file baru) → **LOC After:** 213 baris

**Potongan kode kunci — validasi input (baris 103–120):**

```ts
// BARU — admin-create-user/index.ts (baris 103–120)
const fullName = String(body.fullName ?? '').trim()
const email = String(body.email ?? '').trim().toLowerCase()
const startAt = new Date(String(body.subscriptionStartAt ?? ''))
const endAt = new Date(String(body.subscriptionEndAt ?? ''))
let tempPassword = body.tempPassword ? String(body.tempPassword) : null

if (fullName.length < 2) return badRequest('Nama lengkap minimal 2 karakter.')
if (!isEmail(email)) return badRequest('Format email tidak valid.')
if (isNaN(startAt.getTime()) || isNaN(endAt.getTime())) return badRequest('Tanggal langganan tidak valid.')
if (endAt.getTime() <= startAt.getTime()) return badRequest('Tanggal berakhir harus setelah tanggal mulai.')

if (generatePassword || !tempPassword) {
  tempPassword = generateTempPassword()
} else if (!isStrongPassword(tempPassword)) {
  return badRequest('Kata sandi sementara minimal 10 karakter, huruf besar, huruf kecil, dan angka.')
}
```

**Potongan kode kunci — rollback otomatis (baris 160–175):**

```ts
// BARU — admin-create-user/index.ts (baris 160–175)
const profileRes = await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
  method: 'POST', headers: serviceHeaders(SERVICE_KEY),
  body: JSON.stringify({ id: userId, full_name: fullName, email, ... })
})
if (!profileRes.ok) {
  // Rollback: hapus auth user agar tidak ada user yatim di auth.users
  await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
    method: 'DELETE', headers: serviceHeaders(SERVICE_KEY)
  })
  return json({ error: 'Gagal menyimpan profil user.' }, profileRes.status)
}
```

---

### File: `backend/supabase/functions/admin-manage-user/index.ts`

**Fitur:** Manajemen User (Edit Profil, Suspend, Perpanjang Langganan)
**Fungsi:** Endpoint POST untuk ubah profil, suspend/aktifkan akun, mengatur atau memperpanjang tanggal langganan. Proteksi: admin tidak bisa suspend dirinya sendiri.
**LOC Before:** 0 (file baru) → **LOC After:** 181 baris

**Potongan kode kunci — perpanjangan cerdas (baris 151–163):**

```ts
// BARU — admin-manage-user/index.ts (baris 151–163)
if (body.extendDays !== undefined) {
  const days = Number(body.extendDays)
  if (!Number.isInteger(days) || days <= 0) return badRequest('Durasi perpanjangan tidak valid.')
  const now = new Date()
  const currentEnd = new Date(target.subscription_end_at)
  // Perpanjang dari tanggal end bila masih aktif; dari sekarang bila sudah expired
  const base = currentEnd.getTime() > now.getTime() ? currentEnd : now
  const newEnd = new Date(base.getTime() + days * 86400000)
  patch.subscription_end_at = newEnd.toISOString()
}
```

**Potongan kode kunci — proteksi self-suspend (baris 122–127):**

```ts
// BARU — admin-manage-user/index.ts (baris 122–127)
if (targetId === actorId && String(newStatus) === 'suspended') {
  return forbidden('Admin Utama tidak dapat menonaktifkan akunnya sendiri.')
}
```

---

### File: `backend/supabase/functions/admin-reset-password/index.ts`

**Fitur:** Reset Password User
**Fungsi:** Generate password sementara acak (11 karakter, campuran huruf besar/kecil/angka/simbol), set via Auth Admin API, tandai `must_change_password = true`, catat audit. Password dikembalikan satu kali ke admin.
**LOC Before:** 0 (file baru) → **LOC After:** 143 baris

**Potongan kode kunci — generate password (baris 65–80):**

```ts
// BARU — admin-reset-password/index.ts (baris 65–80)
function generateTempPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const lower = 'abcdefghijkmnopqrstuvwxyz'
  const digits = '23456789'
  const symbols = '!@#$%&*'
  const pick = (set: string, n: number) =>
    Array.from({ length: n }, () => set[Math.floor(Math.random() * set.length)]).join('')
  const core = [pick(upper, 3), pick(lower, 4), pick(digits, 3), pick(symbols, 1)]
  const all = core.join('').split('')
  // Fisher-Yates shuffle
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  return all.join('')
}
```

---

### File: `backend/supabase/functions/cloudinary-signature/index.ts`

**Fitur:** Signature Upload Avatar Cloudinary
**Fungsi:** Generate signature SHA-1 untuk upload gambar ke Cloudinary di server. `CLOUDINARY_API_SECRET` tidak pernah dikirim ke frontend. Validasi format file (JPG/PNG/WebP) dan ukuran maks 2 MB.
**LOC Before:** 0 (file baru) → **LOC After:** 111 baris

**Potongan kode kunci — generate signature (baris 90–105):**

```ts
// BARU — cloudinary-signature/index.ts (baris 90–105)
const timestamp = Math.floor(Date.now() / 1000)
const paramsToSign: Record<string, string> = {
  folder,
  timestamp: String(timestamp),
}
// Cloudinary: kunci diurutkan alfabetis, digabung &, lalu concat API_SECRET
const toSign = Object.keys(paramsToSign).sort()
  .map((k) => `${k}=${paramsToSign[k]}`).join('&')
const signature = await sha1Hex(`${toSign}${API_SECRET}`)

return json({ cloudName: CLOUD_NAME, apiKey: API_KEY, folder, timestamp, signature,
  uploadUrl: `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload` })
```

---

## 4. Frontend — Service Layer

### File: `frontend/src/services/supabaseClient.js`

**Fitur:** Singleton Supabase Client
**Fungsi:** Inisialisasi `createClient` sekali dengan URL dan anon key dari env. Export `supabase` dan `fetchServerTime()` sebagai acuan waktu anti-manipulasi client.
**LOC Before:** 0 (file baru) → **LOC After:** 32 baris

```js
// BARU — supabaseClient.js (baris 1–32)
import { createClient } from '@supabase/supabase-js'

const url = process.env.VUE_APP_SUPABASE_URL
const anonKey = process.env.VUE_APP_SUPABASE_ANON_KEY

export const supabase = createClient(url || 'https://placeholder.supabase.co', anonKey || 'placeholder', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
})

/** Waktu server sebagai acuan agar tidak bisa dimanipulasi clock client. */
export async function fetchServerTime () {
  const { data, error } = await supabase.rpc('now_iso')
  if (!error && data) return new Date(data)
  try {
    const res = await fetch(`${url || ''}/rest/v1/`, { method: 'HEAD' })
    const dateHeader = res.headers.get('date')
    if (dateHeader) return new Date(dateHeader)
  } catch (e) { /* diabaikan */ }
  return new Date()
}
```

---

### File: `frontend/src/services/authService.js`

**Fitur:** Autentikasi & Validasi Login
**Fungsi:** Proses login lengkap dengan 5 lapisan validasi: kredensial → profil → pengaturan → waktu server → status langganan. Return `{ ok, kind, profile, status }`. Fungsi `revalidateProfile()` dipakai polling berkala.
**LOC Before:** 0 (file baru) → **LOC After:** 106 baris

**Potongan kode kunci — alur login (baris 44–95):**

```js
// BARU — authService.js (baris 44–95)
export async function login (email, password) {
  // 1. Cek kredensial
  const res = await supabase.auth.signInWithPassword({ email, password })
  if (res.error) return { ok: false, kind: 'invalid_credentials',
    message: 'Email atau kata sandi tidak sesuai.' }

  // 2. Ambil profil
  const profile = await fetchProfile(res.data.user.id).catch(async () => {
    await supabase.auth.signOut()
    return null
  })
  if (!profile) return { ok: false, kind: 'no_profile',
    message: 'Akun belum terdaftar di sistem. Hubungi Admin Utama.' }

  // 3. Ambil pengaturan + waktu server
  const settings = await fetchAppSettings().catch(() => null)
  const serverNow = await fetchServerTime().catch(() => new Date())
  const status = evaluateSubscription(profile, serverNow, settings?.expiry_warning_days ?? 7)

  // 4. Blokir bila suspended / belum mulai / kedaluwarsa
  if (profile.account_status === 'suspended') {
    await supabase.auth.signOut()
    return { ok: false, kind: 'suspended', profile, status }
  }
  if (status.code === STATUS.NOT_STARTED) {
    await supabase.auth.signOut()
    return { ok: false, kind: 'not_started', profile, status }
  }
  if (status.code === STATUS.EXPIRED) {
    await supabase.auth.signOut()
    return { ok: false, kind: 'expired', profile, status }
  }

  markLastLogin().catch(() => {})
  return { ok: true, profile, status, settings }
}
```

---

### File: `frontend/src/services/adminUserService.js`

**Fitur:** Operasi Admin via Edge Functions
**Fungsi:** Bridge antara halaman admin dan Edge Functions. `invokeEdge()` menangani error dari Edge Function dan melempar pesan yang sudah diterjemahkan.
**LOC Before:** 0 (file baru) → **LOC After:** 94 baris

**Potongan kode kunci — invokeEdge (baris 13–28):**

```js
// BARU — adminUserService.js (baris 13–28)
async function invokeEdge (name, body) {
  const { data, error } = await supabase.functions.invoke(name, { body })
  if (error) {
    let message = 'Terjadi kesalahan di server.'
    try {
      const text = typeof error === 'object' ? (error.message || error.context?.error) : String(error)
      if (text) message = text
      if (data?.error) message = data.error
    } catch (e) { /* diabaikan */ }
    throw new Error(message)
  }
  if (data?.error) throw new Error(data.error)
  return data
}
```

---

### File: `frontend/src/services/cloudinaryService.js`

**Fitur:** Upload Avatar dengan Axios
**Fungsi:** Request signature dari Edge Function → upload file ke Cloudinary menggunakan **Axios** (bukan fetch) dengan `FormData`. Override `baseURL` agar request langsung ke Cloudinary, bukan ke Supabase.
**LOC Before:** 0 (file baru) → **LOC After:** 55 baris

**Potongan kode kunci — upload dengan Axios (baris 36–50):**

```js
// BARU — cloudinaryService.js (baris 36–50)
const form = new FormData()
form.append('file', file)
form.append('api_key', sig.apiKey)
form.append('timestamp', String(sig.timestamp))
form.append('folder', sig.folder)
form.append('signature', sig.signature)

const { data: uploaded } = await axiosClient.post(sig.uploadUrl, form, {
  baseURL: '',              // override — langsung ke Cloudinary, bukan Supabase
  headers: { 'Content-Type': 'multipart/form-data' },
  timeout: 30000            // file upload butuh timeout lebih panjang
})
return { url: uploaded.secure_url, publicId: uploaded.public_id }
```

---

### File: `frontend/src/services/axiosClient.js`

**Fitur:** HTTP Client dengan Interceptor Otomatis
**Fungsi:** Instance Axios dengan request interceptor (auto-attach JWT dari Supabase session) dan response interceptor (terjemahkan semua HTTP error ke pesan bahasa Indonesia yang aman, tidak bocorkan detail server).
**LOC Before:** 0 (file baru) → **LOC After:** 57 baris

```js
// BARU — axiosClient.js (baris 1–57)
const axiosClient = axios.create({
  baseURL: process.env.VUE_APP_SUPABASE_URL,
  headers: { apikey: process.env.VUE_APP_SUPABASE_ANON_KEY },
  timeout: 15000
})

// Sisipkan JWT otomatis dari sesi aktif
axiosClient.interceptors.request.use(async (config) => {
  const { data } = await supabase.auth.getSession()
  const token = data?.session?.access_token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Terjemahkan error ke pesan bahasa Indonesia
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const serverMsg = error.response?.data?.message || error.response?.data?.error || ''
    let message = 'Terjadi kesalahan. Coba beberapa saat lagi.'
    if (!error.response) message = 'Tidak dapat terhubung ke server.'
    else if (status === 401) message = 'Sesi tidak valid. Silakan masuk kembali.'
    else if (status === 403) message = 'Anda tidak memiliki akses.'
    else if (status === 404) message = 'Data tidak ditemukan.'
    else if (status >= 500) message = 'Terjadi kesalahan di server.'
    console.error('[axiosClient]', status, error.config?.url, serverMsg)
    const enriched = new Error(message)
    enriched.status = status
    return Promise.reject(enriched)
  }
)
```

---

### File: `frontend/src/services/profileService.js`

**Fitur:** Profil User
**Fungsi:** `getProfile()` ambil profil dengan kolom yang sudah didaftarkan (tidak expose kolom sensitif). `updateOwnProfile()` hanya izinkan update kolom aman: nama, telepon, avatar.
**LOC Before:** 0 (file baru) → **LOC After:** 27 baris

```js
// BARU — profileService.js (baris 1–27)
const SAFE_COLUMNS = 'id, full_name, email, phone, avatar_url, role, account_status, ' +
  'subscription_start_at, subscription_end_at, must_change_password, last_login_at'

export async function getProfile (userId) {
  const { data, error } = await supabase.from('profiles').select(SAFE_COLUMNS)
    .eq('id', userId).maybeSingle()
  if (error) throw error
  return data
}

export async function updateOwnProfile (patch) {
  const allowed = {}
  // Hanya kolom aman — user tidak bisa ubah role, status, langganan
  if (patch.full_name !== undefined) allowed.full_name = patch.full_name
  if (patch.phone !== undefined) allowed.phone = patch.phone
  if (patch.avatar_url !== undefined) allowed.avatar_url = patch.avatar_url
  if (patch.avatar_public_id !== undefined) allowed.avatar_public_id = patch.avatar_public_id
  const { data, error } = await supabase.from('profiles').update(allowed)
    .eq('id', (await supabase.auth.getUser()).data.user.id).select(SAFE_COLUMNS).single()
  if (error) throw error
  return data
}
```

---

## 5. Frontend — Utils

### File: `frontend/src/utils/subscriptionStatus.js`

**Fitur:** Kalkulasi Status Langganan
**Fungsi:** Fungsi murni `evaluateSubscription()` menghasilkan `{ code, label, color, icon, daysRemaining }`. Dipakai di guard router, chip tabel, polling Vuex, dan dialog status.
**LOC Before:** 0 (file baru) → **LOC After:** 65 baris

```js
// BARU — subscriptionStatus.js (baris 1–65)
export const STATUS = {
  ACTIVE: 'active', EXPIRING_SOON: 'expiring_soon',
  EXPIRED: 'expired', NOT_STARTED: 'not_started', SUSPENDED: 'suspended'
}

export function evaluateSubscription (profile, now = new Date(), warningDays = 7) {
  if (!profile) return { code: STATUS.SUSPENDED, label: 'Tidak Dikenal', ... }
  if (profile.account_status === 'suspended')
    return { code: STATUS.SUSPENDED, label: 'Dinonaktifkan', color: 'error', ... }

  const start = new Date(profile.subscription_start_at).getTime()
  const end   = new Date(profile.subscription_end_at).getTime()
  const ref   = new Date(now).getTime()

  if (ref < start)  return { code: STATUS.NOT_STARTED, label: 'Belum Aktif', color: 'info', ... }
  if (ref >= end)   return { code: STATUS.EXPIRED, label: 'Kedaluwarsa', color: 'error', ... }

  const daysRemaining = Math.ceil((end - ref) / 86400000)
  if (daysRemaining <= warningDays)
    return { code: STATUS.EXPIRING_SOON, label: 'Segera Berakhir', color: 'warning', daysRemaining }
  return { code: STATUS.ACTIVE, label: 'Aktif', color: 'success', daysRemaining }
}
```

---

### File: `frontend/src/utils/dateTime.js`

**Fitur:** Format Tanggal Indonesia
**Fungsi:** Semua format berbasis `Asia/Jakarta` timezone. Fungsi `jakartaInputToUtcISO()` mengkonversi input datetime-local (WIB) ke UTC agar tersimpan benar di database.
**LOC Before:** 0 (file baru) → **LOC After:** 66 baris

```js
// BARU — dateTime.js (potongan kunci)
const TZ = 'Asia/Jakarta'

/** "8 Desember 2026, 23.59 WIB" */
export function formatDateTimeJakarta (value) {
  return new Date(value).toLocaleString('id-ID', { timeZone: TZ, ... }) + ' WIB'
}

/** Input datetime-local (dianggap WIB) → ISO UTC */
export function jakartaInputToUtcISO (value) {
  if (!value) return null
  const utc = new Date(`${value}:00+07:00`)  // +07:00 = WIB
  return isNaN(utc.getTime()) ? null : utc.toISOString()
}

/** Tambah hari ke tanggal ISO */
export function addDays (iso, days) {
  const d = new Date(iso) || new Date()
  return new Date(d.getTime() + days * 86400000).toISOString()
}
```

---

### File: `frontend/src/utils/validation.js`

**Fitur:** Validasi Form
**Fungsi:** Validasi sisi client dengan aturan identik dengan backend Edge Functions (password minimal 10 karakter). `translateAuthError()` menerjemahkan error Supabase ke bahasa Indonesia.
**LOC Before:** 0 (file baru) → **LOC After:** 35 baris

```js
// BARU — validation.js (baris 1–35)
export function isEmail (value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim())
}

export function isStrongPassword (value) {
  const v = String(value || '')
  // Aturan sama persis dengan Edge Function backend
  return v.length >= 10 && /[a-z]/.test(v) && /[A-Z]/.test(v) && /[0-9]/.test(v)
}

export function translateAuthError (error) {
  const msg = String(error?.message || '')
  if (/invalid login credentials/i.test(msg)) return 'Email atau kata sandi tidak sesuai.'
  if (/email not confirmed/i.test(msg)) return 'Akun belum aktif. Hubungi Admin Utama.'
  if (/failed to fetch|network/i.test(msg)) return 'Tidak dapat terhubung ke server.'
  if (/rate limit|too many/i.test(msg)) return 'Terlalu banyak percobaan. Coba lagi.'
  return 'Terjadi kesalahan saat masuk. Coba beberapa saat lagi.'
}
```

---

### File: `frontend/src/utils/exportUsers.js`

**Fitur:** Export Daftar User ke Excel
**Fungsi:** Gunakan SheetJS untuk export tabel user ke `.xlsx`. Fungsi `sanitizeCell()` mencegah formula injection (awalan `=`, `+`, `-`, `@` diganti dengan apostrof).
**LOC Before:** 0 (file baru) → **LOC After:** 43 baris

```js
// BARU — exportUsers.js (baris 1–43)
const DANGEROUS_PREFIX = /^[=+\-@\t\r]/

function sanitizeCell (value) {
  const s = String(value == null ? '' : value)
  // Cegah formula injection: '=SUM(...)' jadi "'=SUM(...)"
  return DANGEROUS_PREFIX.test(s) ? `'${s}` : s
}

export function exportUsers (users) {
  const rows = users.map(u => ({
    'Nama': sanitizeCell(u.full_name),
    'Email': sanitizeCell(u.email),
    'Status': u.subscriptionStatus?.label || '',
    'Berakhir Langganan': sanitizeCell(formatDateJakarta(u.subscription_end_at)),
    // ... kolom lengkap
  }))
  const sheet = XLSX.utils.json_to_sheet(rows)
  sheet['!cols'] = [{ wch: 28 }, { wch: 30 }, ...]  // lebar kolom
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, 'Daftar User')
  // Trigger download via anchor element
  const blob = new Blob([XLSX.write(book, { bookType: 'xlsx', type: 'array' })], ...)
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `layananku-daftar-user-${today}.xlsx`
  a.click()
}
```

---

## 6. Frontend — State Management

### File: `frontend/src/store/modules/auth.js`

**Fitur:** Auth State Management + Polling Revalidasi
**Fungsi:** Vuex module yang mengelola sesi login, profil, status langganan, dan polling berkala (5 menit). Auto-logout bila polling menemukan langganan expired/suspended.
**LOC Before:** 0 (file baru) → **LOC After:** 183 baris

**Potongan kode kunci — polling revalidasi (baris 130–155):**

```js
// BARU — auth.js (baris 130–155)
startPolling ({ commit, dispatch }) {
  commit('STOP_POLL')
  // Cek status tiap 5 menit
  const timer = setInterval(() => dispatch('revalidate'), 5 * 60 * 1000)
  commit('START_POLL', timer)
},

async revalidate ({ commit, state, dispatch }) {
  if (!state.userId) return
  const result = await revalidateProfile().catch(() => null)
  if (!result?.profile) {
    dispatch('logout', { silent: true })
    return
  }
  const blocked = evaluateBlocked(result.profile, result.status)
  if (blocked) {
    // Tampilkan dialog status + paksa logout
    commit('SET_ACCOUNT_BLOCKED', blocked)
    await signOut()
    commit('CLEAR_SESSION')
    return
  }
  commit('SET_PROFILE', result.profile)
  commit('SET_STATUS', result.status)
},
```

---

## 7. Frontend — Router

### File: `frontend/src/router/index.js`

**Fitur:** Routing dengan 4 Lapis Guard
**Fungsi:** Proteksi semua route: auth → must_change_password → role → subscription.
**LOC Before:** 98 baris (tanpa auth) → **LOC After:** 192 baris

**Before (baris 1–98 lama) — route tanpa auth:**

```js
// BEFORE — src/router/index.js (versi lama, 98 baris)
import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  { path: '/', name: 'dashboard', component: () => import('@/views/DashboardView.vue') },
  { path: '/customers', component: () => import('@/views/CustomersView.vue') },
  // ... routes tanpa meta auth
]

const router = createRouter({ history: createWebHashHistory(), routes })
// Tidak ada beforeEach guard — semua halaman bisa diakses bebas
export default router
```

**After (baris 143–192 baru) — 4 lapis guard:**

```js
// AFTER — router/index.js (baris 143–192)
router.beforeEach(async (to) => {
  // Halaman publik (login) — redirect ke dashboard bila sudah login
  if (to.meta.public) {
    if (to.meta.guestOnly && auth.sessionReady && auth.userId)
      return { name: 'dashboard' }
    return true
  }

  await ensureSessionReady()  // tunggu restore sesi selesai

  // Guard 1: harus login
  if (!store.getters['auth/isAuthenticated'])
    return { name: 'login', query: { redirect: to.fullPath } }

  // Guard 2: wajib ganti password dulu
  if (store.getters['auth/mustChangePassword'] && to.name !== 'change-password')
    return { name: 'change-password' }

  // Guard 3: batasan role (super_admin only)
  if (to.meta.roles && !to.meta.roles.includes(store.getters['auth/profile']?.role)) {
    store.dispatch('ui/notify', { text: 'Hanya Admin Utama yang bisa akses menu ini.', color: 'warning' })
    return { name: 'dashboard' }
  }

  // Guard 4: langganan harus aktif
  if (to.meta.requiresActiveSubscription && !store.getters['auth/isAdmin']) {
    const code = store.getters['auth/status']?.code
    if (![STATUS.ACTIVE, STATUS.EXPIRING_SOON].includes(code)) {
      await store.dispatch('auth/logout', { silent: true })
      return { name: 'login' }
    }
  }

  return true
})
```

---

## 8. File yang Dimodifikasi

### `frontend/src/App.vue`

**LOC Before:** 60 → **LOC After:** 73

```html
<!-- BEFORE — App.vue tidak ada dialog global -->
<template>
  <router-view />
</template>

<!-- AFTER — tambah 2 komponen global (baris 2–5) -->
<template>
  <router-view />
  <AccountStatusDialog />        <!-- popup suspended/expired/belum mulai -->
  <SubscriptionExpiryNotice />   <!-- banner warning mendekati expired -->
</template>
```

---

### `frontend/src/layouts/AppLayout.vue`

**LOC Before:** 231 → **LOC After:** 317

```html
<!-- BEFORE — tidak ada menu admin, tidak ada tombol logout -->
<v-list>
  <v-list-item v-for="item in menuItems" :key="item.name" ... />
</v-list>

<!-- AFTER — tambah section admin + logout (baris 85–110) -->
<v-list>
  <v-list-item v-for="item in menuItems" :key="item.name" ... />

  <!-- Menu Admin — hanya tampil bila isAdmin -->
  <template v-if="isAdmin">
    <v-divider class="my-2" />
    <v-list-subheader>Admin Utama</v-list-subheader>
    <v-list-item to="/admin/dashboard" prepend-icon="mdi-shield-crown-outline">
      Dashboard Admin
    </v-list-item>
    <v-list-item to="/admin/users" prepend-icon="mdi-account-key-outline">
      Manajemen User
    </v-list-item>
  </template>
</v-list>

<!-- Tombol logout di bottom drawer -->
<v-btn @click="logout" prepend-icon="mdi-logout" color="error" variant="text">
  Keluar
</v-btn>
```

---

### `frontend/src/store/index.js`

**LOC Before:** 71 → **LOC After:** 72

```js
// BEFORE — tidak ada modul auth
import customers from './modules/customers'
// ...

// AFTER — tambah modul auth (baris 5)
import auth from './modules/auth'   // ← TAMBAH
import customers from './modules/customers'
// ...
modules: { auth, customers, ... }  // ← daftarkan
```

---

### `frontend/package.json`

**Before — ada scripts migrate/seed dan devDependencies pg/dotenv:**

```json
{
  "scripts": {
    "serve": "vue-cli-service serve",
    "build": "vue-cli-service build",
    "migrate": "node ../scripts/migrate.js",
    "seed": "node ../scripts/seed-admin.js"
  },
  "devDependencies": {
    "dotenv": "^18.0.10",
    "pg": "^8.23.1"
  }
}
```

**After — migrate/seed dihapus, pg/dotenv pindah ke backend:**

```json
{
  "scripts": {
    "serve": "vue-cli-service serve",
    "build": "vue-cli-service build"
  },
  "dependencies": {
    "axios": "^1.22.0",
    "@supabase/supabase-js": "^2.120.0"
  }
}
```

---

### `layananku/package.json` (root)

**Before:** Tidak ada (file baru) → **After:** 17 baris

```json
{
  "scripts": {
    "dev": "concurrently --names \"frontend,backend\" --prefix-colors \"cyan,yellow\" \"npm run dev:frontend\" \"npm run dev:backend\"",
    "dev:frontend": "npm --prefix frontend run serve",
    "migrate": "npm --prefix backend run migrate",
    "seed": "npm --prefix backend run seed",
    "build": "npm --prefix frontend run build",
    "install:all": "npm --prefix frontend install && npm --prefix backend install",
    "deploy:functions": "node scripts/deploy-functions.js"
  },
  "devDependencies": {
    "concurrently": "^9.1.2"
  }
}
```

---

## Status Akhir

| Item | Status | Bukti |
|---|---|---|
| Skema database | ✅ Live | `npm run migrate` exit 0 |
| Admin Utama | ✅ Aktif | Login sukses, role `super_admin` |
| Edge Functions (4) | ✅ Live | `npm run deploy:functions` — semua ✓ |
| Frontend build | ✅ Sukses | `npm run build` exit 0 |
| Deploy script | ✅ Berjalan | 4 iterasi perbaikan flag CLI |
| README (3 file) | ✅ Lengkap | Link & diagram terverifikasi |
| Push ke GitHub | ✅ | Branch `robby/20261208-setup-auth-and-user-management` |

---

*Dibuat oleh **Alfarobby** — Anggota Team. Direview oleh **Arief Permana** — Tech Lead.*
