// ═══════════════════════════════════════════════════════════════
// Edge Function: admin-reset-password
// Atur kata sandi sementara baru. Hanya bisa dipanggil Admin Utama.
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
    if (!body) return badRequest('Data tidak valid.')

    const targetId = String(body.userId ?? '')
    if (!/^[0-9a-f-]{36}$/i.test(targetId)) return badRequest('ID user tidak valid.')

    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/profiles?id=eq.${targetId}&select=id,email,full_name&limit=1`,
      { headers: serviceHeaders(SERVICE_KEY) },
    )
    if (!res.ok) return serverError()
    const rows: any[] = await res.json()
    const target = rows[0]
    if (!target) return badRequest('User tidak ditemukan.')

    const tempPassword = generateTempPassword()

    const passRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${targetId}`, {
      method: 'PUT',
      headers: serviceHeaders(SERVICE_KEY),
      body: JSON.stringify({ password: tempPassword }),
    })
    if (!passRes.ok) return serverError('Gagal mengatur kata sandi baru.')

    await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${targetId}`, {
      method: 'PATCH',
      headers: serviceHeaders(SERVICE_KEY),
      body: JSON.stringify({ must_change_password: true }),
    })

    await writeAudit(SUPABASE_URL, SERVICE_KEY, {
      actorId: auth.userId,
      targetUserId: targetId,
      action: 'password_reset',
      metadata: { email: target.email },
    })

    return json({ tempPassword })
  } catch (e) {
    console.error('admin-reset-password error:', e)
    return serverError('Gagal mereset kata sandi.')
  }
})
