// Ekspor daftar user ke Excel (SheetJS).
// Hanya kolom aman; cegah formula injection pada sel.
import * as XLSX from 'xlsx'
import { formatDateJakarta, formatDateTimeJakarta } from '@/utils/dateTime'

const DANGEROUS_PREFIX = /^[=+\-@\t\r]/

/** Awali karakter berbahaya dengan apostrof agar tidak dieksekusi sebagai formula. */
function sanitizeCell (value) {
  const s = String(value == null ? '' : value)
  return DANGEROUS_PREFIX.test(s) ? `'${s}` : s
}

export function exportUsers (users) {
  if (!Array.isArray(users) || !users.length) {
    throw new Error('Tidak ada data user untuk diekspor.')
  }

  const rows = users.map(u => ({
    'Nama': sanitizeCell(u.full_name),
    'Email': sanitizeCell(u.email),
    'Telepon': sanitizeCell(u.phone || ''),
    'Role': u.role === 'super_admin' ? 'Admin Utama' : 'User',
    'Status': u.subscriptionStatus?.label || '',
    'Mulai Langganan': sanitizeCell(formatDateJakarta(u.subscription_start_at)),
    'Berakhir Langganan': sanitizeCell(formatDateJakarta(u.subscription_end_at)),
    'Login Terakhir': sanitizeCell(u.last_login_at ? formatDateTimeJakarta(u.last_login_at) : 'Belum pernah')
  }))

  const sheet = XLSX.utils.json_to_sheet(rows)
  // Lebar kolom agar terbaca
  sheet['!cols'] = [
    { wch: 28 }, { wch: 30 }, { wch: 18 }, { wch: 12 }, { wch: 16 },
    { wch: 22 }, { wch: 22 }, { wch: 24 }
  ]
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, 'Daftar User')

  const today = new Date().toISOString().slice(0, 10)
  const buffer = XLSX.write(book, { bookType: 'xlsx', type: 'array' })
  const blob = new Blob([buffer], { type: 'application/octet-stream' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `layananku-daftar-user-${today}.xlsx`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
