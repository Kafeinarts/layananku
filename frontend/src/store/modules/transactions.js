import { fetchTransactions, createTransaction, deleteTransaction } from '@/services/transactionService'
import { todayISO } from '@/utils/id'

const state = () => ({ list: [], loaded: false })

const getters = {
  list: s => s.list,
  count: s => s.list.length,
  byId: s => id => s.list.find(t => t.id === id),
  sorted: s => [...s.list].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
  todaySales: s => {
    const today = todayISO()
    return s.list
      .filter(t => String(t.createdAt || '').slice(0, 10) === today)
      .reduce((sum, t) => sum + (Number(t.total) || 0), 0)
  },
  todayCount: s => {
    const today = todayISO()
    return s.list.filter(t => String(t.createdAt || '').slice(0, 10) === today).length
  },
  monthSales: s => {
    const month = todayISO().slice(0, 7)
    return s.list
      .filter(t => String(t.createdAt || '').slice(0, 7) === month)
      .reduce((sum, t) => sum + (Number(t.total) || 0), 0)
  },
  byDateRange: s => (from, to) => s.list.filter(t => {
    const d = String(t.createdAt || '').slice(0, 10)
    return (!from || d >= from) && (!to || d <= to)
  }),
  topSellers: s => {
    const map = {}
    s.list.forEach(t => (t.items || []).forEach(item => {
      const key = item.productId || item.name
      if (!map[key]) map[key] = { name: item.name, qty: 0, revenue: 0 }
      map[key].qty += Number(item.qty) || 0
      map[key].revenue += (Number(item.price) || 0) * (Number(item.qty) || 0)
    }))
    return Object.values(map).sort((a, b) => b.qty - a.qty)
  }
}

const mutations = {
  SET_LIST (s, list) { s.list = list; s.loaded = true },
  ADD (s, item) { s.list.unshift(item) },
  REMOVE (s, id) { s.list = s.list.filter(t => t.id !== id) }
}

const actions = {
  async load ({ commit, state }) {
    if (state.loaded) return
    const data = await fetchTransactions()
    commit('SET_LIST', data)
  },
  // payload camelCase dari PosView — service handle konversi via transactionToDB
  async add ({ commit }, payload) {
    const item = await createTransaction(payload)
    commit('ADD', item)
    return item
  },
  async remove ({ commit }, id) {
    await deleteTransaction(id)
    commit('REMOVE', id)
  }
}

export default { namespaced: true, state, getters, mutations, actions }
