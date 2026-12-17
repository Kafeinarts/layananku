import { supabase } from './supabaseClient'
import { mitraToApp, mitraToDB } from './dbMapper'

async function getUserId () {
  const { data: { user } } = await supabase.auth.getUser()
  return user.id
}

export async function fetchMitras () {
  const { data, error } = await supabase
    .from('mitras')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map(mitraToApp)
}

export async function createMitra (payload) {
  const uid = await getUserId()
  const { data, error } = await supabase
    .from('mitras')
    .insert({ ...mitraToDB(payload), user_id: uid })
    .select()
    .single()
  if (error) throw error
  return mitraToApp(data)
}

export async function updateMitra (id, payload) {
  const { data, error } = await supabase
    .from('mitras')
    .update(mitraToDB(payload))
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return mitraToApp(data)
}

export async function deleteMitra (id) {
  const { error } = await supabase.from('mitras').delete().eq('id', id)
  if (error) throw error
}
