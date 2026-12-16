import { supabase } from './supabaseClient'

const SAFE_COLUMNS = 'id, full_name, email, phone, avatar_url, avatar_public_id, role, account_status, subscription_start_at, subscription_end_at, must_change_password, created_at, updated_at, last_login_at'

export async function getProfile (userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select(SAFE_COLUMNS)
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  return data
}

/** Perbarui kolom aman milik sendiri (nama, telepon, avatar). */
export async function updateOwnProfile (patch) {
  const allowed = {}
  if (patch.full_name !== undefined) allowed.full_name = patch.full_name
  if (patch.phone !== undefined) allowed.phone = patch.phone
  if (patch.avatar_url !== undefined) allowed.avatar_url = patch.avatar_url
  if (patch.avatar_public_id !== undefined) allowed.avatar_public_id = patch.avatar_public_id
  const { data, error } = await supabase
    .from('profiles')
    .update(allowed)
    .eq('id', (await supabase.auth.getUser()).data.user.id)
    .select(SAFE_COLUMNS)
    .single()
  if (error) throw error
  return data
}
