import { fetchProjects, createProject, updateProject, deleteProject } from '@/services/projectService'

// totals tetap export agar dipakai ProjectsView & MitrasView
const featureSubtotal = p => (p.features || [])
  .reduce((sum, f) => sum + (Number(f.price) || 0) * (Number(f.qty) || 1), 0)

const hostingCost = p => (p.hostedBy === 'kita' ? (Number(p.hosting && p.hosting.price) || 0) : 0)

export function totals (p) {
  if (!p) return { subtotal: 0, discount: 0, tax: 0, total: 0, paid: 0, remaining: 0, fullyPaid: false }
  const subtotal = featureSubtotal(p) + hostingCost(p)
  const discount = Math.min(Number(p.discount) || 0, subtotal)
  const taxable = Math.max(0, subtotal - discount)
  const tax = Math.round(taxable * (Number(p.taxPercent) || 0) / 100)
  const total = taxable + tax
  const paid = (p.payments || []).reduce((s, pay) => s + (Number(pay.amount) || 0), 0)
  const remaining = Math.max(0, total - paid)
  return { subtotal, discount, tax, total, paid, remaining, fullyPaid: remaining <= 0 && total > 0 }
}

const state = () => ({ list: [], loaded: false })

const getters = {
  list: s => s.list,
  count: s => s.list.length,
  byId: s => id => s.list.find(x => x.id === id),
  byMitra: s => id => s.list.filter(p => p.mitraId === id),
  byStaff: s => id => s.list.filter(p => p.staffId === id),
  byStatus: s => status => s.list.filter(p => p.status === status),
  byType: s => type => s.list.filter(p => p.type === type),
  totalsOf: s => id => totals(s.list.find(x => x.id === id)),
  grand: s => {
    let total = 0, paid = 0
    s.list.forEach(p => { const t = totals(p); total += t.total; paid += t.paid })
    return { total, paid, remaining: Math.max(0, total - paid) }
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
    const data = await fetchProjects()
    commit('SET_LIST', data)
  },
  // payload camelCase dari ProjectDialog — service handle konversi via projectToDB
  async add ({ commit }, payload) {
    const item = await createProject(payload)
    commit('ADD', item)
    return item
  },
  async edit ({ commit }, { id, data }) {
    const item = await updateProject(id, data)
    commit('UPDATE', item)
    return item
  },
  async remove ({ commit }, id) {
    await deleteProject(id)
    commit('REMOVE', id)
  },
  async addPayment ({ commit, state }, { id, payment }) {
    const proj = state.list.find(x => x.id === id)
    if (!proj) return
    const newPayment = { id: `pay-${Date.now()}`, ...payment }
    const payments = [...(proj.payments || []), newPayment]
    const item = await updateProject(id, { payments })
    commit('UPDATE', item)
    return item
  },
  async removePayment ({ commit, state }, { id, paymentId }) {
    const proj = state.list.find(x => x.id === id)
    if (!proj) return
    const payments = (proj.payments || []).filter(p => p.id !== paymentId)
    const item = await updateProject(id, { payments })
    commit('UPDATE', item)
    return item
  }
}

export default { namespaced: true, state, getters, mutations, actions }
