import { supabase, extractEdgeFunctionError } from './supabaseClient'
import { evaluateSubscription } from '@/utils/subscriptionStatus'

const PROFILE_COLUMNS = 'id, full_name, email, phone, avatar_url, avatar_public_id, role, account_status, subscription_start_at, subscription_end_at, must_change_password, internal_notes, last_login_at, created_at, updated_at'

function requireEnv () {
  const url = process.env.VUE_APP_SUPABASE_URL
  if (!url) throw new Error('Konfigurasi Supabase belum diisi (.env).')
  return url
}

async function invokeEdge (name, body) {
  const { data, error } = await supabase.functions.invoke(name, { body })
  if (error || (data && typeof data === 'object' && data.error)) {
    const message = await extractEdgeFunctionError(error, data)
    throw new Error(message)
  }
  return data
}

/** Daftar user dengan filter status. */
export async function listUsers (filterStatus = 'all', warningDays = 7) {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .order('created_at', { ascending: false })
  if (error) throw new Error('Gagal memuat daftar user.')
  const users = (data || []).map(u => ({
    ...u,
    subscriptionStatus: evaluateSubscription(u, new Date(), warningDays)
  }))
  if (filterStatus === 'all') return users
  return users.filter(u => u.subscriptionStatus.code === filterStatus)
}

/** Ringkasan untuk dashboard admin. */
export function summarizeUsers (users) {
  const s = users.map(u => u.subscriptionStatus.code)
  return {
    total: users.length,
    active: s.filter(c => c === 'active').length,
    expiringSoon: s.filter(c => c === 'expiring_soon').length,
    expired: s.filter(c => c === 'expired').length,
    notStarted: s.filter(c => c === 'not_started').length,
    suspended: s.filter(c => c === 'suspended').length
  }
}

export async function getAuditLogs (limit = 200) {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('id, action, metadata, created_at, actor:actor_id(full_name, email), target_user:target_user_id(full_name, email)')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw new Error('Gagal memuat audit log.')
  return data || []
}

export async function createAdminUser (payload) {
  return invokeEdge('admin-create-user', payload)
}

export async function manageUser (payload) {
  return invokeEdge('admin-manage-user', payload)
}

export async function resetUserPassword (userId) {
  return invokeEdge('admin-reset-password', { userId })
}

export async function getAppSettings () {
  const { data, error } = await supabase
    .from('app_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle()
  if (error) throw new Error('Gagal memuat pengaturan.')
  return data
}

export async function updateAppSettings (patch) {
  const allowed = {}
  ;['default_subscription_days', 'expiry_warning_days', 'support_name', 'support_email', 'support_whatsapp', 'support_message']
    .forEach(k => { if (patch[k] !== undefined) allowed[k] = patch[k] })
  const { data, error } = await supabase
    .from('app_settings')
    .update(allowed)
    .eq('id', 1)
    .select('*')
    .single()
  if (error) throw new Error('Gagal menyimpan pengaturan.')
  return data
}

export function edgeUrl (name) {
  return `${requireEnv()}/functions/v1/${name}`
}
