import axios from 'axios'
import { supabase, extractEdgeFunctionError } from './supabaseClient'
import { fetchAppSettings } from './authService'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 2 * 1024 * 1024

export function validateAvatarFile (file) {
  if (!file) return 'Pilih berkas gambar terlebih dahulu.'
  if (!ALLOWED_TYPES.includes(file.type)) return 'Format gambar harus JPG, PNG, atau WebP.'
  if (file.size > MAX_BYTES) return 'Ukuran gambar maksimal 2 MB.'
  return null
}

/**
 * Unggah avatar dengan signature dari Edge Function.
 * @param {File} file
 * @param {object} opts { adminTargetUserId }
 * @returns {Promise<{url: string, publicId: string}>}
 */
export async function uploadAvatar (file, opts = {}) {
  const invalid = validateAvatarFile(file)
  if (invalid) throw new Error(invalid)

  // Minta signature dari Edge Function via Supabase JS client
  const { data: sig, error } = await supabase.functions.invoke('cloudinary-signature', {
    body: {
      fileType: file.type,
      fileSize: file.size,
      folder: opts.adminTargetUserId ? `layananku/users/${opts.adminTargetUserId}/avatars` : undefined
    }
  })
  if (error || !sig || sig.error) {
    const msg = await extractEdgeFunctionError(error, sig, 'Gagal menyiapkan unggahan gambar.')
    throw new Error(msg)
  }

  // Upload langsung ke Cloudinary menggunakan instance axios polos agar header Supabase tidak ikut terkirim
  const form = new FormData()
  form.append('file', file)
  form.append('api_key', sig.apiKey)
  form.append('timestamp', String(sig.timestamp))
  form.append('folder', sig.folder)
  form.append('signature', sig.signature)
  if (sig.transformation) {
    form.append('transformation', sig.transformation)
  }

  try {
    const { data: uploaded } = await axios.post(sig.uploadUrl, form, {
      timeout: 30000 // file upload butuh timeout lebih panjang
    })
    return { url: uploaded.secure_url, publicId: uploaded.public_id }
  } catch (e) {
    const cloudMsg = e.response?.data?.error?.message
    console.error('[cloudinaryService] upload gagal:', e.response?.status, cloudMsg || e.message)
    throw new Error('Gagal mengunggah gambar ke Cloudinary. Coba lagi.')
  }
}

/** Nama folder avatar user sendiri. */
export function avatarFolder (userId) {
  return `layananku/avatars/${userId}`
}

export { fetchAppSettings }
