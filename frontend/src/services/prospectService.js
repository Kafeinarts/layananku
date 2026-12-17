import { supabase } from './supabaseClient'
import { prospectToApp, prospectToDB } from './dbMapper'

async function getUserId () {
  const { data: { user } } = await supabase.auth.getUser()
  return user.id
}

export async function fetchProspects () {
  const { data, error } = await supabase
    .from('prospects')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map(prospectToApp)
}

export async function createProspect (payload) {
  const uid = await getUserId()
  const { data, error } = await supabase
    .from('prospects')
    .insert({ ...prospectToDB(payload), user_id: uid })
    .select()
    .single()
  if (error) throw error
  return prospectToApp(data)
}

export async function updateProspect (id, payload) {
  const { data, error } = await supabase
    .from('prospects')
    .update(prospectToDB(payload))
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return prospectToApp(data)
}

export async function deleteProspect (id) {
  const { error } = await supabase.from('prospects').delete().eq('id', id)
  if (error) throw error
}
