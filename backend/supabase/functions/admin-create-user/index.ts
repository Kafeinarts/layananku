// ═══════════════════════════════════════════════════════════════
// Edge Function: admin-create-user
// Membuat user baru. Hanya bisa dipanggil oleh Admin Utama.
// ═══════════════════════════════════════════════════════════════

// ── Shared utils (inline) ────────────────────────────────────────
const corsHeaders = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOW_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function preflight(): Response {
  return new Response('ok', { headers: corsHeaders })
}

function badRequest(message: string): Response {
  return json({ error: message }, 400)
}

function forbidden(message = 'Akses ditolak.'): Response {
  return json({ error: message }, 403)
}

function unauthorized(message = 'Tidak diizinkan.'): Response {
  return json({ error: message }, 401)
}

function serverError(message = 'Terjadi kesalahan di server.'): Response {
  return json({ error: message }, 500)
}

function serviceHeaders(serviceKey: string) {
  return {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
    'Accept-Profile': 'public',
    Prefer: 'return=representation',
  }
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function isPhone(value: string): boolean {
  return /^\+?[0-9\s-]{6,20}$/.test(value)
}

function isStrongPassword(value: string): boolean {
  return (
    value.length >= 10 &&
    /[a-z]/.test(value) &&
    /[A-Z]/.test(value) &&
    /[0-9]/.test(value)
  )
}

function generateTempPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const lower = 'abcdefghijkmnopqrstuvwxyz'
  const digits = '23456789'
  const symbols = '!@#$%&*'
  const pick = (set: string, n: number) =>
    Array.from({ length: n }, () => set[Math.floor(Math.random() * set.length)]).join('')
  const core = [pick(upper, 3), pick(lower, 4), pick(digits, 3), pick(symbols, 1)]
  const all = core.join('').split('')
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  return all.join('')
}

async function requireSuperAdmin(
  req: Request,
  supabaseUrl: string,
  anonKey: string,
): Promise<{ ok: true; userId: string; profile: any } | { ok: false; response: Response }> {
  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return { ok: false, response: unauthorized('Sesi tidak ditemukan.') }

  const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: authHeader },
  })
  if (!res.ok) return { ok: false, response: unauthorized('Sesi tidak valid.') }
  const user = await res.json()
  if (!user?.id) return { ok: false, response: unauthorized('Sesi tidak valid.') }

  const profileRes = await fetch(
    `${supabaseUrl}/rest/v1/profiles?id=eq.${user.id}&select=*&limit=1`,
    { headers: { apikey: anonKey, Authorization: authHeader, 'Accept-Profile': 'public' } },
  )
  if (!profileRes.ok) return { ok: false, response: serverError() }
  const rows: any[] = await profileRes.json()
  const profile = rows[0]
  if (!profile) return { ok: false, response: forbidden('Profil tidak ditemukan.') }
  if (profile.role !== 'super_admin' || profile.account_status !== 'active') {
    return { ok: false, response: forbidden('Hanya Admin Utama yang dapat melakukan aksi ini.') }
  }
  return { ok: true, userId: user.id, profile }
}

async function writeAudit(
  supabaseUrl: string,
  serviceKey: string,
  entry: { actorId: string | null; targetUserId?: string | null; action: string; metadata?: Record<string, unknown> },
): Promise<void> {
  await fetch(`${supabaseUrl}/rest/v1/audit_logs`, {
    method: 'POST',
    headers: serviceHeaders(serviceKey),
    body: JSON.stringify({
      actor_id: entry.actorId,
      target_user_id: entry.targetUserId ?? null,
      action: entry.action,
      metadata: entry.metadata ?? {},
    }),
  })
}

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
