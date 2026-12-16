// Validasi input untuk form autentikasi & manajemen user.

export function isEmail (value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim())
}

export function isPhone (value) {
  const v = String(value || '').trim()
  return !v || /^\+?[0-9\s-]{6,20}$/.test(v)
}

export function isStrongPassword (value) {
  const v = String(value || '')
  return v.length >= 10 && /[a-z]/.test(v) && /[A-Z]/.test(v) && /[0-9]/.test(v)
}

export function passwordRulesText () {
  return 'Minimal 10 karakter, mengandung huruf besar, huruf kecil, dan angka.'
}

export function isName (value) {
  return String(value || '').trim().length >= 2
}

/** Terjemahkan pesan error Supabase ke bahasa Indonesia yang aman. */
export function translateAuthError (error) {
  const msg = String(error?.message || error?.error_description || error || '')
  if (/invalid login credentials/i.test(msg)) {
    return 'Email atau kata sandi tidak sesuai. Periksa kembali data Anda.'
  }
  if (/email not confirmed/i.test(msg)) {
    return 'Akun Anda belum aktif. Hubungi Admin Utama.'
  }
  if (/failed to fetch|network/i.test(msg)) {
    return 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.'
  }
  if (/rate limit|too many/i.test(msg)) {
    return 'Terlalu banyak percobaan. Coba beberapa saat lagi.'
  }
  return 'Terjadi kesalahan saat masuk. Coba beberapa saat lagi.'
}
