import {
  fetchTickets, createTicket, updateTicket, deleteTicket,
  addTicketNote, setTicketStatus
} from '@/services/ticketService'
import { nowISO } from '@/utils/id'

const state = () => ({ list: [], loaded: false })

const getters = {
  list: s => s.list,
  count: s => s.list.length,
  openCount: s => s.list.filter(t => !['resolved', 'closed'].includes(t.status)).length,
  resolvedCount: s => s.list.filter(t => ['resolved', 'closed'].includes(t.status)).length,
  urgentOpen: s => s.list.filter(t => !['resolved', 'closed'].includes(t.status) && ['high', 'urgent'].includes(t.priority)).length,
  byId: s => id => s.list.find(t => t.id === id),
  byCustomer: s => id => s.list.filter(t => t.customerId === id),
  recent: s => n => [...s.list].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')).slice(0, n || 5),
  overdue: s => {
    const today = new Date().toISOString().slice(0, 10)
    return s.list.filter(t => t.dueDate && t.dueDate < today && !['resolved', 'closed'].includes(t.status))
  }
}

const mutations = {
  SET_LIST (s, list) { s.list = list; s.loaded = true },
  ADD (s, item) { s.list.unshift(item) },
  UPDATE (s, item) {
    const idx = s.list.findIndex(t => t.id === item.id)
    if (idx !== -1) s.list.splice(idx, 1, item)
  },
  REMOVE (s, id) { s.list = s.list.filter(t => t.id !== id) }
}

const actions = {
  async load ({ commit, state }) {
    if (state.loaded) return
    const data = await fetchTickets()
    commit('SET_LIST', data)
  },
  // payload camelCase langsung dari TicketDialog — service handle konversi
  async add ({ commit }, payload) {
    const item = await createTicket(payload)
    commit('ADD', item)
    return item
  },
  async edit ({ commit }, { id, data }) {
    const item = await updateTicket(id, data)
    commit('UPDATE', item)
    return item
  },
  async remove ({ commit }, id) {
    await deleteTicket(id)
    commit('REMOVE', id)
  },
  async addNote ({ commit }, { id, text, author }) {
    const note = { id: `note-${Date.now()}`, text, author: author || 'Agent', createdAt: nowISO() }
    const item = await addTicketNote(id, note)
    commit('UPDATE', item)
    return item
  },
  async setStatus ({ commit }, { id, status }) {
    const item = await setTicketStatus(id, status)
    commit('UPDATE', item)
    return item
  }
}

export default { namespaced: true, state, getters, mutations, actions }
