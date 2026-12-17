import { supabase } from './supabaseClient'
import { staffToApp, staffToDB } from './dbMapper'

async function getUserId () {
  const { data: { user } } = await supabase.auth.getUser()
  return user.id
}

export async function fetchStaff () {
  const { data, error } = await supabase
    .from('staff')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map(staffToApp)
}

export async function createStaff (payload) {
  const uid = await getUserId()
  const { data, error } = await supabase
    .from('staff')
    .insert({ ...staffToDB(payload), user_id: uid })
    .select()
    .single()
  if (error) throw error
  return staffToApp(data)
}

export async function updateStaff (id, payload) {
  const { data, error } = await supabase
    .from('staff')
    .update(staffToDB(payload))
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return staffToApp(data)
}

export async function deleteStaff (id) {
  const { error } = await supabase.from('staff').delete().eq('id', id)
  if (error) throw error
}
