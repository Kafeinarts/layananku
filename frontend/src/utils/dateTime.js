// Format tanggal-waktu zona Asia/Jakarta, bahasa Indonesia.

const TZ = 'Asia/Jakarta'

function toDate (value) {
  if (value instanceof Date) return value
  const d = new Date(value)
  return isNaN(d.getTime()) ? null : d
}

/** Contoh: 8 Desember 2026, 23.59 WIB */
export function formatDateTimeJakarta (value) {
  const d = toDate(value)
  if (!d) return '—'
  return d.toLocaleString('id-ID', {
    timeZone: TZ,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).replace(/\.$/, '') + ' WIB'
}

/** Contoh: 8 Desember 2026 */
export function formatDateJakarta (value) {
  const d = toDate(value)
  if (!d) return '—'
  return d.toLocaleDateString('id-ID', {
    timeZone: TZ,
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

/** Input untuk v-date-picker / datetime-local (YYYY-MM-DD). */
export function toDateInputValue (value) {
  const d = toDate(value)
  if (!d) return ''
  const jakarta = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(d)
  return jakarta
}

/** datetime-local value (YYYY-MM-DDTHH:mm) berdasar zona Jakarta. */
export function toDateTimeInputValue (value) {
  const d = toDate(value)
  if (!d) return ''
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).formatToParts(d)
  const get = t => parts.find(p => p.type === t)?.value ?? '00'
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`
}

/** Ubah input datetime-local (dianggap WIB) menjadi ISO UTC. */
export function jakartaInputToUtcISO (value) {
  if (!value) return null
  // WIB = UTC+7
  const utc = new Date(`${value}:00+07:00`)
  return isNaN(utc.getTime()) ? null : utc.toISOString()
}

/** Tambah durasi hari ke ISO akhir langganan (menghasilkan ISO). */
export function addDays (iso, days) {
  const d = toDate(iso) || new Date()
  return new Date(d.getTime() + days * 86400000).toISOString()
}

export function currentDateTimeJakarta () {
  return formatDateTimeJakarta(new Date())
}
