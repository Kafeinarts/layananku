import { supabase } from './supabaseClient'
import { customerToApp, customerToDB } from './dbMapper'

async function getUserId () {
  const { data: { user } } = await supabase.auth.getUser()
  return user.id
}

export async function fetchCustomers () {
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map(customerToApp)
}

export async function createCustomer (payload) {
  const uid = await getUserId()
  const { data, error } = await supabase
    .from('customers')
    .insert({ ...customerToDB(payload), user_id: uid })
    .select()
    .single()
  if (error) throw error
  return customerToApp(data)
}

export async function updateCustomer (id, payload) {
  const { data, error } = await supabase
    .from('customers')
    .update(customerToDB(payload))
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return customerToApp(data)
}

export async function deleteCustomer (id) {
  const { error } = await supabase.from('customers').delete().eq('id', id)
  if (error) throw error
}
