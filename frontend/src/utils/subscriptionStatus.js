// Fungsi murni penentu status langganan & akun.
// Semua keputusan berdasarkan waktu server yang dikirim database (ISO string).

export const STATUS = {
  ACTIVE: 'active',
  EXPIRING_SOON: 'expiring_soon',
  EXPIRED: 'expired',
  NOT_STARTED: 'not_started',
  SUSPENDED: 'suspended'
}

/**
 * Tentukan status tampilan user.
 * @param {object} profile - baris profiles (subscription_start_at, subscription_end_at, account_status)
 * @param {string|number|Date} now - waktu referensi (server) — default waktu perangkat.
 * @returns {{ code: string, label: string, color: string, icon: string, daysRemaining: number|null }}
 */
export function evaluateSubscription (profile, now = new Date(), warningDays = 7) {
  if (!profile) {
    return { code: STATUS.SUSPENDED, label: 'Tidak Dikenal', color: 'grey', icon: 'mdi-help-circle-outline', daysRemaining: null }
  }
  if (profile.account_status === 'suspended') {
    return { code: STATUS.SUSPENDED, label: 'Dinonaktifkan', color: 'error', icon: 'mdi-account-off-outline', daysRemaining: null }
  }

  const start = new Date(profile.subscription_start_at).getTime()
  const end = new Date(profile.subscription_end_at).getTime()
  const ref = new Date(now).getTime()

  if (isNaN(start) || isNaN(end)) {
    return { code: STATUS.SUSPENDED, label: 'Tidak Valid', color: 'grey', icon: 'mdi-alert-outline', daysRemaining: null }
  }
  if (ref < start) {
    return { code: STATUS.NOT_STARTED, label: 'Belum Aktif', color: 'info', icon: 'mdi-clock-outline', daysRemaining: null }
  }
  if (ref >= end) {
    const daysAgo = Math.floor((ref - end) / 86400000)
    return { code: STATUS.EXPIRED, label: 'Kedaluwarsa', color: 'error', icon: 'mdi-calendar-remove-outline', daysRemaining: -daysAgo }
  }

  const daysRemaining = Math.ceil((end - ref) / 86400000)
  if (daysRemaining <= warningDays) {
    return { code: STATUS.EXPIRING_SOON, label: 'Segera Berakhir', color: 'warning', icon: 'mdi-calendar-clock', daysRemaining }
  }
  return { code: STATUS.ACTIVE, label: 'Aktif', color: 'success', icon: 'mdi-check-circle-outline', daysRemaining }
}

/** Apakah user boleh masuk ke aplikasi (bukan super_admin). */
export function canUserLogin (profile, now = new Date(), warningDays = 7) {
  const st = evaluateSubscription(profile, now, warningDays)
  return [STATUS.ACTIVE, STATUS.EXPIRING_SOON].includes(st.code)
}

/** Teks sisa masa aktif untuk tabel. */
export function remainingLabel (status) {
  if (!status) return '—'
  if (status.daysRemaining === null) return '—'
  if (status.code === STATUS.EXPIRED) {
    const d = Math.abs(status.daysRemaining)
    return d === 0 ? 'Berakhir hari ini' : `Berakhir ${d} hari lalu`
  }
  if (status.code === STATUS.NOT_STARTED) return 'Menunggu tanggal mulai'
  if (status.daysRemaining === 0) return 'Berakhir hari ini'
  return `${status.daysRemaining} hari lagi`
}

export const QUICK_DURATIONS = [
  { label: '7 hari', days: 7 },
  { label: '30 hari', days: 30 },
  { label: '90 hari', days: 90 },
  { label: '6 bulan', days: 182 },
  { label: '1 tahun', days: 365 }
]
