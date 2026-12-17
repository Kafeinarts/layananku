import { fetchCustomers, createCustomer, updateCustomer, deleteCustomer } from '@/services/customerService'

const state = () => ({ list: [], loaded: false })

const getters = {
  list: s => s.list,
  count: s => s.list.length,
  activeCount: s => s.list.filter(c => c.status === 'active').length,
  byId: s => id => s.list.find(c => c.id === id),
  options: s => s.list.map(c => ({ value: c.id, title: c.company ? `${c.name} — ${c.company}` : c.name })),
  search: s => q => {
    const needle = String(q || '').toLowerCase().trim()
    if (!needle) return s.list
    return s.list.filter(c =>
      [c.name, c.company, c.email, c.phone, c.category, c.address, c.notes]
        .some(v => String(v || '').toLowerCase().includes(needle))
    )
  }
}

const mutations = {
  SET_LIST (s, list) { s.list = list; s.loaded = true },
  ADD (s, item) { s.list.unshift(item) },
  UPDATE (s, item) {
    const idx = s.list.findIndex(c => c.id === item.id)
    if (idx !== -1) s.list.splice(idx, 1, item)
  },
  REMOVE (s, id) { s.list = s.list.filter(c => c.id !== id) }
}

const actions = {
  async load ({ commit, state }) {
    if (state.loaded) return
    const data = await fetchCustomers()
    commit('SET_LIST', data)
  },
  // payload sudah camelCase dari dialog — service akan konversi ke snake_case
  async add ({ commit }, payload) {
    const item = await createCustomer(payload)
    commit('ADD', item)
    return item
  },
  async edit ({ commit }, { id, data }) {
    const item = await updateCustomer(id, data)
    commit('UPDATE', item)
    return item
  },
  async remove ({ commit }, id) {
    await deleteCustomer(id)
    commit('REMOVE', id)
  }
}

export default { namespaced: true, state, getters, mutations, actions }
