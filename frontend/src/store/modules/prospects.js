import { fetchProspects, createProspect, updateProspect, deleteProspect } from '@/services/prospectService'

const state = () => ({ list: [], loaded: false })

const getters = {
  list: s => s.list,
  count: s => s.list.length,
  byStatus: s => st => s.list.filter(p => p.status === st),
  countsByStatus: s => {
    const map = {}
    s.list.forEach(p => { map[p.status] = (map[p.status] || 0) + 1 })
    return map
  },
  search: s => q => {
    const n = String(q || '').toLowerCase().trim()
    if (!n) return s.list
    return s.list.filter(p => [p.name, p.company, p.phone, p.email, p.interest, p.notes]
      .some(v => String(v || '').toLowerCase().includes(n)))
  }
}

const mutations = {
  SET_LIST (s, list) { s.list = list; s.loaded = true },
  ADD (s, item) { s.list.unshift(item) },
  UPDATE (s, item) {
    const idx = s.list.findIndex(x => x.id === item.id)
    if (idx !== -1) s.list.splice(idx, 1, item)
  },
  REMOVE (s, id) { s.list = s.list.filter(x => x.id !== id) }
}

const actions = {
  async load ({ commit, state }) {
    if (state.loaded) return
    const data = await fetchProspects()
    commit('SET_LIST', data)
  },
  async add ({ commit }, payload) {
    const item = await createProspect(payload)
    commit('ADD', item)
    return item
  },
  async edit ({ commit }, { id, data }) {
    const item = await updateProspect(id, data)
    commit('UPDATE', item)
    return item
  },
  async remove ({ commit }, id) {
    await deleteProspect(id)
    commit('REMOVE', id)
  }
}

export default { namespaced: true, state, getters, mutations, actions }
