import { supabase } from './supabaseClient'
import { ticketToApp, ticketToDB } from './dbMapper'

async function getUserId () {
  const { data: { user } } = await supabase.auth.getUser()
  return user.id
}

export async function fetchTickets () {
  const { data, error } = await supabase
    .from('tickets')
    .select('*')
    .order('updated_at', { ascending: false })
  if (error) throw error
  return (data || []).map(ticketToApp)
}

export async function createTicket (payload) {
  const uid = await getUserId()
  const { data: code, error: rpcError } = await supabase
    .rpc('next_code', { p_user_id: uid, p_table: 'tickets', p_prefix: 'TK' })
  if (rpcError) throw rpcError
  const { data, error } = await supabase
    .from('tickets')
    .insert({ ...ticketToDB(payload), user_id: uid, code })
    .select()
    .single()
  if (error) throw error
  return ticketToApp(data)
}

export async function updateTicket (id, payload) {
  const { data, error } = await supabase
    .from('tickets')
    .update(ticketToDB(payload))
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return ticketToApp(data)
}

export async function deleteTicket (id) {
  const { error } = await supabase.from('tickets').delete().eq('id', id)
  if (error) throw error
}

export async function addTicketNote (id, note) {
  const { data: ticket, error: fetchError } = await supabase
    .from('tickets')
    .select('notes')
    .eq('id', id)
    .single()
  if (fetchError) throw fetchError
  const updatedNotes = [...(Array.isArray(ticket.notes) ? ticket.notes : []), note]
  const { data, error } = await supabase
    .from('tickets')
    .update({ notes: updatedNotes })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return ticketToApp(data)
}

export async function setTicketStatus (id, status) {
  const patch = { status }
  if (['resolved', 'closed'].includes(status)) patch.resolved_at = new Date().toISOString()
  else patch.resolved_at = null
  const { data, error } = await supabase
    .from('tickets')
    .update(patch)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return ticketToApp(data)
}
