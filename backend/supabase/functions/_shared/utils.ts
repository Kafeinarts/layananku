// Util bersama untuk Edge Functions Layananku (Deno).

export const corsHeaders = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOW_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export function json (body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

export function preflight (): Response {
  return new Response('ok', { headers: corsHeaders })
}

export function badRequest (message: string, details?: unknown): Response {
  return json({ error: message, details: details ?? null }, 400)
}

export function unauthorized (message = 'Tidak diizinkan.'): Response {
  return json({ error: message }, 401)
}

export function forbidden (message = 'Akses ditolak.'): Response {
  return json({ error: message }, 403)
}

export function serverError (message = 'Terjadi kesalahan di server.'): Response {
  return json({ error: message }, 500)
}

/** Buat klien Supabase dengan kredensial user (JWT pemanggil). */
export function createUserClient (req: Request, url: string, anonKey: string) {
  const authHeader = req.headers.get('Authorization') ?? ''
  return {
    headers: {
      apikey: anonKey,
      Authorization: authHeader,
      'Content-Type': 'application/json',
    },
    url,
  }
}

/** Verifikasi JWT dan pastikan pemanggil adalah Admin Utama aktif. */
export async function requireSuperAdmin (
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
    {
      headers: {
        apikey: anonKey,
        Authorization: authHeader,
        'Accept-Profile': 'public',
      },
    },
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

/** Klien service role untuk operasi admin (buat user, reset password). */
export function serviceHeaders (serviceKey: string, authHeader?: string) {
  return {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
    'Accept-Profile': 'public',
    Prefer: 'return=representation',
  }
}

export function isEmail (value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export function isPhone (value: string): boolean {
  return /^\+?[0-9\s-]{6,20}$/.test(value)
}

/** Password kuat: minimal 10 karakter, ada huruf besar, kecil, dan angka. */
export function isStrongPassword (value: string): boolean {
  return value.length >= 10 &&
    /[a-z]/.test(value) &&
    /[A-Z]/.test(value) &&
    /[0-9]/.test(value)
}

/** Buat kata sandi sementara yang kuat dan mudah disalin. */
export function generateTempPassword (): string {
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

export async function writeAudit (
  supabaseUrl: string,
  serviceKey: string,
  entry: {
    actorId: string | null
    targetUserId?: string | null
    action: string
    metadata?: Record<string, unknown>
  },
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
