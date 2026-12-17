import { fetchEvents, createEvent, updateEvent, deleteEvent } from '@/services/eventService'
import { todayISO } from '@/utils/id'

const state = () => ({ list: [], loaded: false })

const getters = {
  list: s => s.list,
  count: s => s.list.length,
  byId: s => id => s.list.find(e => e.id === id),
  byDate: s => date => s.list.filter(e => e.date === date),
  upcoming: s => {
    const today = todayISO()
    return [...s.list]
      .filter(e => e.date >= today)
      .sort((a, b) => `${a.date}${a.startTime || ''}`.localeCompare(`${b.date}${b.startTime || ''}`))
  },
  monthRange: s => (year, month) => {
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}`
    return s.list.filter(e => String(e.date).startsWith(prefix))
  },
  todayEvents: s => s.list.filter(e => e.date === todayISO())
}

const mutations = {
  SET_LIST (s, list) { s.list = list; s.loaded = true },
  ADD (s, item) { s.list.push(item) },
  UPDATE (s, item) {
    const idx = s.list.findIndex(e => e.id === item.id)
    if (idx !== -1) s.list.splice(idx, 1, item)
  },
  REMOVE (s, id) { s.list = s.list.filter(e => e.id !== id) }
}

const actions = {
  async load ({ commit, state }) {
    if (state.loaded) return
    const data = await fetchEvents()
    commit('SET_LIST', data)
  },
  // payload camelCase dari EventDialog — service handle konversi via eventToDB
  async add ({ commit }, payload) {
    const item = await createEvent(payload)
    commit('ADD', item)
    return item
  },
  async edit ({ commit }, { id, data }) {
    const item = await updateEvent(id, data)
    commit('UPDATE', item)
    return item
  },
  async remove ({ commit }, id) {
    await deleteEvent(id)
    commit('REMOVE', id)
  }
}

export default { namespaced: true, state, getters, mutations, actions }
