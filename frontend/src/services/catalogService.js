import { supabase } from './supabaseClient'
import { catalogToApp, catalogToDB } from './dbMapper'

async function getUserId () {
  const { data: { user } } = await supabase.auth.getUser()
  return user.id
}

export async function fetchCatalog () {
  const { data, error } = await supabase
    .from('catalog')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map(catalogToApp)
}

export async function createCatalogItem (payload) {
  const uid = await getUserId()
  const { data, error } = await supabase
    .from('catalog')
    .insert({ ...catalogToDB(payload), user_id: uid })
    .select()
    .single()
  if (error) throw error
  return catalogToApp(data)
}

export async function updateCatalogItem (id, payload) {
  const { data, error } = await supabase
    .from('catalog')
    .update(catalogToDB(payload))
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return catalogToApp(data)
}

export async function deleteCatalogItem (id) {
  const { error } = await supabase.from('catalog').delete().eq('id', id)
  if (error) throw error
}

export async function adjustStock (id, currentStock, delta) {
  const newStock = Math.max(0, currentStock + delta)
  const { data, error } = await supabase
    .from('catalog')
    .update({ stock: newStock })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return catalogToApp(data)
}
