import { fetchCatalog, createCatalogItem, updateCatalogItem, deleteCatalogItem, adjustStock } from '@/services/catalogService'

const state = () => ({ list: [], loaded: false })

const getters = {
  list: s => s.list,
  count: s => s.list.length,
  products: s => s.list.filter(p => p.type === 'product'),
  services: s => s.list.filter(p => p.type === 'service'),
  activeItems: s => s.list.filter(p => p.active !== false),
  byId: s => id => s.list.find(p => p.id === id),
  categories: s => [...new Set(s.list.map(p => p.category).filter(Boolean))].sort(),
  lowStock: (s, g, _rootState, rootGetters) => {
    const threshold = rootGetters['settings/business'].lowStockThreshold || 5
    return s.list.filter(p => p.type === 'product' && p.active !== false && Number(p.stock) <= threshold)
  },
  stockValue: s => s.list
    .filter(p => p.type === 'product')
    .reduce((sum, p) => sum + (Number(p.cost) || 0) * (Number(p.stock) || 0), 0),
  search: s => ({ q, type, category }) => {
    const needle = String(q || '').toLowerCase().trim()
    return s.list.filter(p => {
      if (type && p.type !== type) return false
      if (category && p.category !== category) return false
      if (!needle) return true
      return [p.name, p.sku, p.category, p.description].some(v => String(v || '').toLowerCase().includes(needle))
    })
  }
}

const mutations = {
  SET_LIST (s, list) { s.list = list; s.loaded = true },
  ADD (s, item) { s.list.unshift(item) },
  UPDATE (s, item) {
    const idx = s.list.findIndex(p => p.id === item.id)
    if (idx !== -1) s.list.splice(idx, 1, item)
  },
  REMOVE (s, id) { s.list = s.list.filter(p => p.id !== id) }
}

const actions = {
  async load ({ commit, state }) {
    if (state.loaded) return
    const data = await fetchCatalog()
    commit('SET_LIST', data)
  },
  async add ({ commit }, payload) {
    const item = await createCatalogItem(payload)
    commit('ADD', item)
    return item
  },
  async edit ({ commit }, { id, data }) {
    const item = await updateCatalogItem(id, data)
    commit('UPDATE', item)
    return item
  },
  async remove ({ commit }, id) {
    await deleteCatalogItem(id)
    commit('REMOVE', id)
  },
  async adjustStock ({ commit, state }, { id, delta }) {
    const current = state.list.find(p => p.id === id)
    if (!current) return
    const item = await adjustStock(id, Number(current.stock) || 0, delta)
    commit('UPDATE', item)
    return item
  }
}

export default { namespaced: true, state, getters, mutations, actions }
