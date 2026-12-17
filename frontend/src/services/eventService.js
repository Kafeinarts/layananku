import { supabase } from './supabaseClient'
import { eventToApp, eventToDB } from './dbMapper'

async function getUserId () {
  const { data: { user } } = await supabase.auth.getUser()
  return user.id
}

export async function fetchEvents () {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .order('date', { ascending: true })
  if (error) throw error
  return (data || []).map(eventToApp)
}

export async function createEvent (payload) {
  const uid = await getUserId()
  const { data, error } = await supabase
    .from('events')
    .insert({ ...eventToDB(payload), user_id: uid })
    .select()
    .single()
  if (error) throw error
  return eventToApp(data)
}

export async function updateEvent (id, payload) {
  const { data, error } = await supabase
    .from('events')
    .update(eventToDB(payload))
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return eventToApp(data)
}

export async function deleteEvent (id) {
  const { error } = await supabase.from('events').delete().eq('id', id)
  if (error) throw error
}
