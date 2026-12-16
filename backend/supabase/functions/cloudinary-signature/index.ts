// ═══════════════════════════════════════════════════════════════
// Edge Function: cloudinary-signature
// Generate signature upload Cloudinary di server.
// API secret tidak pernah dikirim ke frontend.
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

function unauthorized(message = 'Tidak diizinkan.'): Response {
  return json({ error: message }, 401)
}

function serverError(message = 'Terjadi kesalahan di server.'): Response {
  return json({ error: message }, 500)
}

async function sha1Hex(message: string): Promise<string> {
  const data = new TextEncoder().encode(message)
  const digest = await crypto.subtle.digest('SHA-1', data)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 2 * 1024 * 1024 // 2 MB

// ── Handler utama ─────────────────────────────────────────────────
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight()
  if (req.method !== 'POST') return json({ error: 'Metode tidak didukung.' }, 405)

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
  const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
  const CLOUD_NAME = Deno.env.get('CLOUDINARY_CLOUD_NAME') ?? ''
  const API_KEY = Deno.env.get('CLOUDINARY_API_KEY') ?? ''
  const API_SECRET = Deno.env.get('CLOUDINARY_API_SECRET') ?? ''

  if (!CLOUD_NAME || !API_KEY || !API_SECRET) {
    return serverError('Cloudinary belum dikonfigurasi di server.')
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return unauthorized('Sesi tidak ditemukan.')

    const meRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: ANON_KEY, Authorization: authHeader },
    })
    if (!meRes.ok) return unauthorized('Sesi tidak valid.')
    const me = await meRes.json()
    if (!me?.id) return unauthorized('Sesi tidak valid.')

    // Cek apakah admin atau langganan aktif
    const profileRes = await fetch(
      `${SUPABASE_URL}/rest/v1/profiles?id=eq.${me.id}&select=role,account_status,subscription_end_at&limit=1`,
      { headers: { apikey: ANON_KEY, Authorization: authHeader } },
    )
    if (!profileRes.ok) return serverError()
    const profiles: any[] = await profileRes.json()
    const profile = profiles[0]
    if (!profile) return unauthorized('Profil tidak ditemukan.')

    const isAdmin = profile.role === 'super_admin' && profile.account_status === 'active'
    const isActive = profile.account_status === 'active' &&
      new Date(profile.subscription_end_at).getTime() > Date.now()

    if (!isAdmin && !isActive) {
      return json({ error: 'Masa langganan Anda tidak aktif sehingga tidak dapat mengunggah gambar.' }, 403)
    }

    const body = await req.json().catch(() => null)
    if (!body) return badRequest('Data tidak valid.')

    const mime = String(body.fileType ?? '')
    const fileSize = Number(body.fileSize ?? 0)

    if (!ALLOWED_MIME.includes(mime)) return badRequest('Format gambar harus JPG, PNG, atau WebP.')
    if (!Number.isFinite(fileSize) || fileSize <= 0) return badRequest('Ukuran file tidak valid.')
    if (fileSize > MAX_BYTES) return badRequest('Ukuran gambar maksimal 2 MB.')

    const requestedFolder = String(body.folder ?? '')
    let folder: string
    if (isAdmin && requestedFolder.startsWith('layananku/users/') && requestedFolder.length > 'layananku/users/'.length) {
      folder = requestedFolder
    } else {
      folder = `layananku/avatars/${me.id}`
    }

    const timestamp = Math.floor(Date.now() / 1000)
    const paramsToSign: Record<string, string> = {
      folder,
      timestamp: String(timestamp),
    }
    const toSign = Object.keys(paramsToSign)
      .sort()
      .map((k) => `${k}=${paramsToSign[k]}`)
      .join('&')
    const signature = await sha1Hex(`${toSign}${API_SECRET}`)

    return json({
      cloudName: CLOUD_NAME,
      apiKey: API_KEY,
      folder,
      timestamp,
      signature,
      uploadUrl: `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    })
  } catch (e) {
    console.error('cloudinary-signature error:', e)
    return serverError('Gagal menyiapkan unggahan gambar.')
  }
})
