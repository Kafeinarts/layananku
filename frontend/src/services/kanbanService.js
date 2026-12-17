import { supabase } from './supabaseClient'
import { boardToApp, boardToDB, taskToApp, taskToDB } from './dbMapper'

async function getUserId () {
  const { data: { user } } = await supabase.auth.getUser()
  return user.id
}

export async function fetchBoards () {
  const { data, error } = await supabase
    .from('kanban_boards')
    .select('*')
    .order('sort_order', { ascending: true })
  if (error) throw error
  return (data || []).map(boardToApp)
}

export async function createBoard (payload) {
  const uid = await getUserId()
  const { data, error } = await supabase
    .from('kanban_boards')
    .insert({ ...boardToDB(payload), user_id: uid })
    .select()
    .single()
  if (error) throw error
  return boardToApp(data)
}

export async function updateBoard (id, payload) {
  const { data, error } = await supabase
    .from('kanban_boards')
    .update(boardToDB(payload))
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return boardToApp(data)
}

export async function deleteBoard (id) {
  const { error } = await supabase.from('kanban_boards').delete().eq('id', id)
  if (error) throw error
}

export async function fetchTasks (boardId) {
  const { data, error } = await supabase
    .from('kanban_tasks')
    .select('*')
    .eq('board_id', boardId)
    .order('sort_order', { ascending: true })
  if (error) throw error
  return (data || []).map(taskToApp)
}

export async function createTask (payload) {
  const uid = await getUserId()
  const { data, error } = await supabase
    .from('kanban_tasks')
    .insert({ ...taskToDB(payload), user_id: uid })
    .select()
    .single()
  if (error) throw error
  return taskToApp(data)
}

export async function updateTask (id, payload) {
  const { data, error } = await supabase
    .from('kanban_tasks')
    .update(taskToDB(payload))
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return taskToApp(data)
}

export async function deleteTask (id) {
  const { error } = await supabase.from('kanban_tasks').delete().eq('id', id)
  if (error) throw error
}
