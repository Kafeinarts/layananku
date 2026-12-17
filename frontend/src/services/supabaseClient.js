import { createClient } from '@supabase/supabase-js'

const url = process.env.VUE_APP_SUPABASE_URL
const anonKey = process.env.VUE_APP_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  console.warn(
    '[Layananku] VUE_APP_SUPABASE_URL / VUE_APP_SUPABASE_ANON_KEY belum diisi. ' +
    'Salin .env.example menjadi .env dan isi kredensial Supabase Anda.'
  )
}

export const supabase = createClient(
  url || 'https://placeholder.supabase.co',
  anonKey || 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      // false karena app ini hanya pakai email/password login (tidak ada OAuth,
      // magic link, atau email verification redirect). Jika alur tersebut
      // ditambahkan di masa depan, ubah menjadi true.
      detectSessionInUrl: false
    }
  }
)

/** Ambil pesan error yang aman dari hasil `supabase.functions.invoke`. */
export async function extractEdgeFunctionError (error, data, fallback = 'Terjadi kesalahan di server.') {
  if (data && typeof data === 'object' && data.error) {
    return data.error
  }
  const ctx = error?.context
  if (ctx && typeof ctx.json === 'function') {
    try {
      const parsed = await ctx.clone().json()
      if (parsed?.error) return parsed.error
    } catch (e) { /* abaikan respons non-JSON */ }
  }
  if (typeof error?.context?.error === 'string' && error.context.error) {
    return error.context.error
  }
  if (typeof error?.message === 'string' && error.message && !error.message.startsWith('Edge Function returned a non-2xx')) {
    return error.message
  }
  return fallback
}

/** Ambil waktu server Supabase sebagai acuan kedaluwarsa. */
export async function fetchServerTime () {
  const { data, error } = await supabase.rpc('now_iso')
  if (!error && data) return new Date(data)
  // RPC fallback: gunakan header tanggal respons REST.
  try {
    const res = await fetch(`${url || ''}/rest/v1/`, { method: 'HEAD' })
    const dateHeader = res.headers.get('date')
    if (dateHeader) return new Date(dateHeader)
  } catch (e) { /* diabaikan */ }
  return new Date()
}
