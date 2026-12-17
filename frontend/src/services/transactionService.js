import { supabase } from './supabaseClient'
import { transactionToApp, transactionToDB } from './dbMapper'

async function getUserId () {
  const { data: { user } } = await supabase.auth.getUser()
  return user.id
}

export async function fetchTransactions () {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map(transactionToApp)
}

export async function createTransaction (payload) {
  const uid = await getUserId()
  const { data: invoice, error: rpcError } = await supabase
    .rpc('next_code', { p_user_id: uid, p_table: 'transactions', p_prefix: 'INV' })
  if (rpcError) throw rpcError
  const { data, error } = await supabase
    .from('transactions')
    .insert({ ...transactionToDB(payload), user_id: uid, invoice })
    .select()
    .single()
  if (error) throw error
  return transactionToApp(data)
}

export async function deleteTransaction (id) {
  const { error } = await supabase.from('transactions').delete().eq('id', id)
  if (error) throw error
}
