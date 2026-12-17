import { fetchMitras, createMitra, updateMitra, deleteMitra } from '@/services/mitraService'
import { mitraSearchText } from '@/utils/options'

const state = () => ({ list: [], loaded: false })

const getters = {
  list: s => s.list,
  count: s => s.list.length,
  byId: s => id => s.list.find(x => x.id === id),
  options: s => s.list.map(x => ({ value: x.id, title: x.company ? `${x.name} — ${x.company}` : x.name })),
  search: s => q => {
    const n = String(q || '').toLowerCase().trim()
    if (!n) return s.list
    return s.list.filter(x => [x.name, x.company, x.email, x.phone, x.address, x.notes, x.jenis, x.usaha, mitraSearchText(x)]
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
    const data = await fetchMitras()
    commit('SET_LIST', data)
  },
  async add ({ commit }, payload) {
    const item = await createMitra(payload)
    commit('ADD', item)
    return item
  },
  async edit ({ commit }, { id, data }) {
    const item = await updateMitra(id, data)
    commit('UPDATE', item)
    return item
  },
  async remove ({ commit }, id) {
    await deleteMitra(id)
    commit('REMOVE', id)
  }
}

export default { namespaced: true, state, getters, mutations, actions }
