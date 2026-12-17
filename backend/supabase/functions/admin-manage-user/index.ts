// ═══════════════════════════════════════════════════════════════
// Edge Function: admin-manage-user
// Ubah profil, perpanjang langganan, suspend/aktifkan user.
// Hanya bisa dipanggil oleh Admin Utama.
// ═══════════════════════════════════════════════════════════════

import {
  json,
  preflight,
  badRequest,
  forbidden,
  serverError,
  requireSuperAdmin,
  serviceHeaders,
  writeAudit,
  isPhone,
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
      `${SUPABASE_URL}/rest/v1/profiles?id=eq.${targetId}&select=*&limit=1`,
      { headers: serviceHeaders(SERVICE_KEY) },
    )
    if (!res.ok) return serverError()
    const rows: any[] = await res.json()
    const target = rows[0]
    if (!target) return badRequest('User tidak ditemukan.')

    const patch: Record<string, unknown> = {}
    const auditEntries: { actorId: string; targetUserId: string; action: string; metadata: Record<string, unknown> }[] = []
    const actorId = auth.userId

    const newStatus = body.accountStatus
    if (newStatus !== undefined) {
      if (!['active', 'suspended'].includes(String(newStatus))) return badRequest('Status akun tidak valid.')
      if (targetId === actorId && String(newStatus) === 'suspended') {
        return forbidden('Admin Utama tidak dapat menonaktifkan akunnya sendiri.')
      }
      patch.account_status = String(newStatus)
      auditEntries.push({
        actorId, targetUserId: targetId,
        action: String(newStatus) === 'suspended' ? 'user_suspended' : 'user_reactivated',
        metadata: { previous: target.account_status },
      })
    }

    if (body.fullName !== undefined) {
      const fullName = String(body.fullName).trim()
      if (fullName.length < 2) return badRequest('Nama lengkap minimal 2 karakter.')
      patch.full_name = fullName
    }
    if (body.phone !== undefined) {
      const phone = body.phone ? String(body.phone).trim() : null
      if (phone && !isPhone(phone)) return badRequest('Format nomor telepon tidak valid.')
      patch.phone = phone
    }
    if (body.internalNotes !== undefined) patch.internal_notes = body.internalNotes ? String(body.internalNotes).trim() : null
    if (body.avatarUrl !== undefined) patch.avatar_url = body.avatarUrl || null
    if (body.avatarPublicId !== undefined) patch.avatar_public_id = body.avatarPublicId || null

    if (body.subscriptionStartAt !== undefined) {
      const d = new Date(String(body.subscriptionStartAt))
      if (isNaN(d.getTime())) return badRequest('Tanggal mulai tidak valid.')
      patch.subscription_start_at = d.toISOString()
    }
    if (body.subscriptionEndAt !== undefined) {
      const d = new Date(String(body.subscriptionEndAt))
      if (isNaN(d.getTime())) return badRequest('Tanggal berakhir tidak valid.')
      patch.subscription_end_at = d.toISOString()
    }

    if (body.extendDays !== undefined) {
      const days = Number(body.extendDays)
      if (!Number.isInteger(days) || days <= 0) return badRequest('Durasi perpanjangan tidak valid.')
      const now = new Date()
      const currentEnd = new Date(target.subscription_end_at)
      const base = currentEnd.getTime() > now.getTime() ? currentEnd : now
      const newEnd = new Date(base.getTime() + days * 86400000)
      patch.subscription_end_at = newEnd.toISOString()
      auditEntries.push({
        actorId, targetUserId: targetId,
        action: 'subscription_extended',
        metadata: { days, previous_end: target.subscription_end_at, new_end: newEnd.toISOString() },
      })
    }

    const start = new Date(String(patch.subscription_start_at ?? target.subscription_start_at))
    const end = new Date(String(patch.subscription_end_at ?? target.subscription_end_at))
    if (end.getTime() <= start.getTime()) return badRequest('Tanggal berakhir harus setelah tanggal mulai.')

    if (Object.keys(patch).length === 0) return badRequest('Tidak ada perubahan.')

    const updateRes = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${targetId}`, {
      method: 'PATCH',
      headers: serviceHeaders(SERVICE_KEY),
      body: JSON.stringify(patch),
    })
    if (!updateRes.ok) return serverError('Gagal menyimpan perubahan.')
    const updatedRows: any[] = await updateRes.json()

    for (const entry of auditEntries) {
      await writeAudit(SUPABASE_URL, SERVICE_KEY, entry)
    }

    return json({ profile: updatedRows[0] })
  } catch (e) {
    console.error('admin-manage-user error:', e)
    return serverError('Gagal menyimpan perubahan.')
  }
})
