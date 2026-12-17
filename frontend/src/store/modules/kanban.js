import {
  fetchBoards, createBoard, updateBoard, deleteBoard,
  fetchTasks, createTask, updateTask, deleteTask
} from '@/services/kanbanService'
import { nowISO, todayISO } from '@/utils/id'

export const MAX_BOARDS = 15
export const CUSTOM_COLUMN_ICON = 'mdi-circle-outline'
export const CUSTOM_COLUMN_COLOR = 'secondary'

export const DEFAULT_COLUMNS = () => ([
  { id: 'todo', title: 'To Do', icon: 'mdi-clock-outline', color: 'primary' },
  { id: 'doing', title: 'Dikerjakan', icon: 'mdi-progress-clock', color: 'warning' },
  { id: 'done', title: 'Selesai', icon: 'mdi-check-circle-outline', color: 'success' }
])

export const BOARD_COLORS = [
  'primary', 'secondary', 'success', 'warning', 'error', 'purple', 'teal', 'deep-orange', 'indigo', 'blue-grey'
]

const DAY = 86400000

function normalizeBoard (board, tasks = []) {
  const defs = DEFAULT_COLUMNS()
  let cols = Array.isArray(board.columns) && board.columns.length
    ? board.columns.map(c => {
        const def = defs.find(d => d.id === c.id)
        return {
          id: c.id || `col-${Date.now()}`,
          title: c.title || (def ? def.title : 'Kolom'),
          icon: c.icon || (def ? def.icon : CUSTOM_COLUMN_ICON),
          color: c.color || (def ? def.color : CUSTOM_COLUMN_COLOR)
        }
      })
    : defs
  const valid = new Set(cols.map(c => c.id))
  const normalizedTasks = tasks.map(t => ({
    ...t,
    // Normalkan ke "column" (camelCase) untuk kompatibilitas view
    column: valid.has(t.column) ? t.column : (cols[0] ? cols[0].id : ''),
    todos: Array.isArray(t.todos) ? t.todos : []
  }))
  return { ...board, columns: cols, tasks: normalizedTasks }
}

const state = () => ({ list: [], loaded: false })

const getters = {
  boards: s => s.list,
  count: s => s.list.length,
  full: s => s.list.length >= MAX_BOARDS,
  taskCount: s => s.list.reduce((n, b) => n + (b.tasks || []).length, 0),
  stats: s => {
    let total = 0, late = 0, soon = 0
    const t0 = new Date(todayISO() + 'T00:00:00').getTime()
    s.list.forEach(b => (b.tasks || []).forEach(t => {
      total += 1
      if (t.deadline) {
        const d = new Date(String(t.deadline).slice(0, 10) + 'T00:00:00').getTime()
        const diff = Math.round((d - t0) / DAY)
        if (diff < 0) late += 1
        else if (diff <= 3) soon += 1
      }
    }))
    return { total, late, soon, boards: s.list.length }
  }
}

const mutations = {
  SET_LIST (s, list) { s.list = list; s.loaded = true },
  ADD_BOARD (s, board) { s.list.push(normalizeBoard(board, [])) },
  UPDATE_BOARD (s, board) {
    const idx = s.list.findIndex(b => b.id === board.id)
    if (idx !== -1) {
      s.list.splice(idx, 1, normalizeBoard(board, s.list[idx].tasks || []))
    }
  },
  REMOVE_BOARD (s, id) { s.list = s.list.filter(b => b.id !== id) },
  ADD_TASK (s, { boardId, task }) {
    const board = s.list.find(b => b.id === boardId)
    if (board) board.tasks = [...(board.tasks || []), { ...task, column: task.column || task.column_id, todos: task.todos || [] }]
  },
  UPDATE_TASK (s, { boardId, task }) {
    const board = s.list.find(b => b.id === boardId)
    if (!board) return
    const idx = (board.tasks || []).findIndex(t => t.id === task.id)
    const normalized = { ...task, column: task.column || task.column_id, todos: task.todos || [] }
    if (idx !== -1) board.tasks.splice(idx, 1, normalized)
  },
  REMOVE_TASK (s, { boardId, taskId }) {
    const board = s.list.find(b => b.id === boardId)
    if (board) board.tasks = (board.tasks || []).filter(t => t.id !== taskId)
  }
}

const actions = {
  async load ({ commit, state }) {
    if (state.loaded) return
    const boards = await fetchBoards()
    const boardsWithTasks = await Promise.all(
      boards.map(async b => {
        const tasks = await fetchTasks(b.id).catch(() => [])
        return normalizeBoard(b, tasks)
      })
    )
    commit('SET_LIST', boardsWithTasks)
  },

  async addBoard ({ commit, state }, { name, color }) {
    if (state.list.length >= MAX_BOARDS) return
    const board = await createBoard({
      name: String(name).trim() || 'Board Baru',
      color: color || 'primary',
      sort_order: state.list.length,
      columns: DEFAULT_COLUMNS()
    })
    commit('ADD_BOARD', board)
    return board
  },

  async editBoard ({ commit }, { id, data }) {
    const board = await updateBoard(id, data)
    commit('UPDATE_BOARD', board)
    return board
  },

  async removeBoard ({ commit }, id) {
    await deleteBoard(id)
    commit('REMOVE_BOARD', id)
  },

  async addColumn ({ commit, state }, { boardId, title }) {
    const board = state.list.find(b => b.id === boardId)
    if (!board) return
    const newCol = {
      id: `col-${Date.now()}`,
      title: String(title).trim() || 'Kolom Baru',
      icon: CUSTOM_COLUMN_ICON,
      color: CUSTOM_COLUMN_COLOR
    }
    const updated = await updateBoard(boardId, { columns: [...(board.columns || []), newCol] })
    commit('UPDATE_BOARD', { ...updated, tasks: board.tasks })
    return updated
  },

  async editColumn ({ commit, state }, { boardId, columnId, data }) {
    const board = state.list.find(b => b.id === boardId)
    if (!board) return
    const columns = (board.columns || []).map(c => c.id === columnId ? { ...c, ...data } : c)
    const updated = await updateBoard(boardId, { columns })
    commit('UPDATE_BOARD', { ...updated, tasks: board.tasks })
    return updated
  },

  async removeColumn ({ commit, state }, { boardId, columnId }) {
    const board = state.list.find(b => b.id === boardId)
    if (!board || (board.columns || []).length <= 1) return
    const survivor = (board.columns || []).find(c => c.id !== columnId)
    if (!survivor) return
    const columns = (board.columns || []).filter(c => c.id !== columnId)
    for (const t of (board.tasks || []).filter(t => t.column === columnId)) {
      await updateTask(t.id, { column: survivor.id }).catch(() => {})
    }
    const updated = await updateBoard(boardId, { columns })
    const newTasks = (board.tasks || []).map(t => t.column === columnId ? { ...t, column: survivor.id } : t)
    commit('UPDATE_BOARD', { ...updated, tasks: newTasks })
    return updated
  },

  async addTask ({ commit }, { boardId, task }) {
    const item = await createTask({
      boardId,
      column: task.column,
      title: String(task.title || '').trim() || 'Tugas',
      description: task.description || null,
      deadline: task.deadline || null,
      todos: []
    })
    commit('ADD_TASK', { boardId, task: item })
    return item
  },

  async editTask ({ commit }, { boardId, taskId, data }) {
    const item = await updateTask(taskId, data)
    commit('UPDATE_TASK', { boardId, task: item })
    return item
  },

  async removeTask ({ commit }, { boardId, taskId }) {
    await deleteTask(taskId)
    commit('REMOVE_TASK', { boardId, taskId })
  },

  async moveTask ({ commit }, { boardId, taskId, column }) {
    const item = await updateTask(taskId, { column })
    commit('UPDATE_TASK', { boardId, task: item })
    return item
  },

  async toggleTodo ({ commit, state }, { boardId, taskId, todoId }) {
    const board = state.list.find(b => b.id === boardId)
    const task = board && (board.tasks || []).find(t => t.id === taskId)
    if (!task) return
    const todos = (task.todos || []).map(td => td.id === todoId ? { ...td, done: !td.done } : td)
    const item = await updateTask(taskId, { todos })
    commit('UPDATE_TASK', { boardId, task: item })
    return item
  },

  async addTodo ({ commit, state }, { boardId, taskId, text }) {
    const board = state.list.find(b => b.id === boardId)
    const task = board && (board.tasks || []).find(t => t.id === taskId)
    if (!task || !String(text).trim()) return
    const newTodo = { id: `tdo-${Date.now()}`, text: String(text).trim(), done: false, createdAt: nowISO() }
    const todos = [...(task.todos || []), newTodo]
    const item = await updateTask(taskId, { todos })
    commit('UPDATE_TASK', { boardId, task: item })
    return item
  },

  async removeTodo ({ commit, state }, { boardId, taskId, todoId }) {
    const board = state.list.find(b => b.id === boardId)
    const task = board && (board.tasks || []).find(t => t.id === taskId)
    if (!task) return
    const todos = (task.todos || []).filter(t => t.id !== todoId)
    const item = await updateTask(taskId, { todos })
    commit('UPDATE_TASK', { boardId, task: item })
    return item
  }
}

export default { namespaced: true, state, getters, mutations, actions }
