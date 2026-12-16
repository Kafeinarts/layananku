import axios from 'axios'
import { supabase } from './supabaseClient'

/**
 * Instance Axios dengan base URL Supabase.
 * - Authorization header diisi otomatis dari sesi aktif.
 * - Response error diterjemahkan ke pesan bahasa Indonesia yang aman.
 */
const axiosClient = axios.create({
  baseURL: process.env.VUE_APP_SUPABASE_URL,
  headers: {
    apikey: process.env.VUE_APP_SUPABASE_ANON_KEY,
    'Content-Type': 'application/json'
  },
  timeout: 15000
})

// Request interceptor — sisipkan JWT sesi aktif
axiosClient.interceptors.request.use(async (config) => {
  const { data } = await supabase.auth.getSession()
  const token = data?.session?.access_token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
}, (error) => Promise.reject(error))

// Response interceptor — terjemahkan error ke pesan yang aman
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const serverMsg = error.response?.data?.message || error.response?.data?.error || ''

    let message = 'Terjadi kesalahan. Coba beberapa saat lagi.'

    if (!error.response) {
      message = 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.'
    } else if (status === 400) {
      message = serverMsg || 'Permintaan tidak valid. Periksa kembali data yang dikirim.'
    } else if (status === 401) {
      message = 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.'
    } else if (status === 403) {
      message = 'Anda tidak memiliki akses untuk melakukan aksi ini.'
    } else if (status === 404) {
      message = 'Data tidak ditemukan.'
    } else if (status === 409) {
      message = serverMsg || 'Data sudah ada atau terjadi konflik.'
    } else if (status === 422) {
      message = serverMsg || 'Data tidak sesuai format yang diharapkan.'
    } else if (status >= 500) {
      message = 'Terjadi kesalahan di server. Coba beberapa saat lagi.'
    }

    // Jangan tampilkan detail internal ke user — hanya log di console untuk debugging
    console.error('[axiosClient]', status, error.config?.url, serverMsg)

    const enriched = new Error(message)
    enriched.status = status
    enriched.original = error
    return Promise.reject(enriched)
  }
)

export default axiosClient
