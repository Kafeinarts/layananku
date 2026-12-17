import { supabase } from './supabaseClient'
import { projectToApp, projectToDB } from './dbMapper'

async function getUserId () {
  const { data: { user } } = await supabase.auth.getUser()
  return user.id
}

export async function fetchProjects () {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map(projectToApp)
}

export async function createProject (payload) {
  const uid = await getUserId()
  const { data: code, error: rpcError } = await supabase
    .rpc('next_code', { p_user_id: uid, p_table: 'projects', p_prefix: 'PRJ' })
  if (rpcError) throw rpcError
  const { data, error } = await supabase
    .from('projects')
    .insert({ ...projectToDB(payload), user_id: uid, code })
    .select()
    .single()
  if (error) throw error
  return projectToApp(data)
}

export async function updateProject (id, payload) {
  const { data, error } = await supabase
    .from('projects')
    .update(projectToDB(payload))
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return projectToApp(data)
}

export async function deleteProject (id) {
  const { error } = await supabase.from('projects').delete().eq('id', id)
  if (error) throw error
}
