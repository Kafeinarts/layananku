import { supabase, fetchServerTime } from './supabaseClient'
import { evaluateSubscription, canUserLogin, STATUS } from '@/utils/subscriptionStatus'

async function fetchProfile (userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function fetchAppSettings () {
  const { data, error } = await supabase
    .from('app_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function markLastLogin () {
  await supabase.rpc('update_last_login')
}

export async function completePasswordChange () {
  const { error } = await supabase.rpc('complete_password_change')
  if (error) throw error
}

export async function changeOwnPassword (newPassword) {
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) throw error
}

export async function signOut () {
  await supabase.auth.signOut()
}

/**
 * Proses login lengkap.
 * Mengembalikan:
 *   { ok: true, profile, status }
 *   { ok: false, kind: 'invalid_credentials'|'no_profile'|'suspended'|'not_started'|'expired'|'error', message, profile?, status? }
 */
export async function login (email, password) {
  let sessionData
  try {
    const res = await supabase.auth.signInWithPassword({ email, password })
    if (res.error) {
      return { ok: false, kind: 'invalid_credentials', message: 'Email atau kata sandi tidak sesuai. Periksa kembali data Anda.' }
    }
    sessionData = res.data
  } catch (e) {
    return { ok: false, kind: 'error', message: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.' }
  }

  const user = sessionData?.user
  if (!user) {
    return { ok: false, kind: 'error', message: 'Sesi tidak dapat dibuat. Coba lagi.' }
  }

  let profile
  try {
    profile = await fetchProfile(user.id)
  } catch (e) {
    await supabase.auth.signOut()
    return { ok: false, kind: 'error', message: 'Gagal memuat data akun. Coba beberapa saat lagi.' }
  }

  if (!profile) {
    await supabase.auth.signOut()
    return {
      ok: false,
      kind: 'no_profile',
      message: 'Akun Anda belum terdaftar di sistem Layananku. Silakan hubungi Admin Utama.'
    }
  }

  const settings = await fetchAppSettings().catch(() => null)
  const warningDays = settings?.expiry_warning_days ?? 7
  const serverNow = await fetchServerTime().catch(() => new Date())
  const status = evaluateSubscription(profile, serverNow, warningDays)

  if (profile.account_status === 'suspended') {
    await supabase.auth.signOut()
    return { ok: false, kind: 'suspended', message: '', profile, status }
  }
  if (status.code === STATUS.NOT_STARTED) {
    await supabase.auth.signOut()
    return { ok: false, kind: 'not_started', message: '', profile, status }
  }
  if (status.code === STATUS.EXPIRED) {
    await supabase.auth.signOut()
    return { ok: false, kind: 'expired', message: '', profile, status }
  }

  // Login diperbolehkan
  markLastLogin().catch(() => {})
  return { ok: true, profile, status, settings }
}

/**
 * Pemeriksaan berkala untuk user yang sedang login.
 * Mengembalikan status terbaru; null bila sesi hilang.
 */
export async function revalidateProfile () {
  const { data: sessionData } = await supabase.auth.getSession()
  const user = sessionData?.session?.user
  if (!user) return null
  const profile = await fetchProfile(user.id).catch(() => null)
  if (!profile) return null
  const settings = await fetchAppSettings().catch(() => null)
  const serverNow = await fetchServerTime().catch(() => new Date())
  const status = evaluateSubscription(profile, serverNow, settings?.expiry_warning_days ?? 7)
  return { profile, status, settings }
}

export { canUserLogin }
