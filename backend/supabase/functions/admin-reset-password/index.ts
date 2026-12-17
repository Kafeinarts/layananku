// ═══════════════════════════════════════════════════════════════
// Edge Function: admin-reset-password
// Atur kata sandi sementara baru. Hanya bisa dipanggil Admin Utama.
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
