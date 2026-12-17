import { fetchStaff, createStaff, updateStaff, deleteStaff } from '@/services/staffService'

const CUSTOM_KEY = 'staff_custom'

function readCustom () {
  try {
    const raw = localStorage.getItem('smt_' + CUSTOM_KEY)
    return raw ? JSON.parse(raw) : { divisions: [], positions: {} }
  } catch (e) { return { divisions: [], positions: {} } }
}
function writeCustom (data) {
  try { localStorage.setItem('smt_' + CUSTOM_KEY, JSON.stringify(data)) } catch (e) { /* ignore */ }
}
function sameText (a, b) {
  return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()
}

const state = () => ({
  list: [],
  loaded: false,
  // Divisi & jabatan kustom tetap di localStorage — ini preferensi UI, bukan data bisnis
  custom: readCustom()
})

const getters = {
  list: s => s.list,
  count: s => s.list.length,
  byId: s => id => s.list.find(x => x.id === id),
  options: s => s.list.map(x => ({ value: x.id, title: x.name + (x.position ? ` — ${x.position}` : '') })),
  byDivision: s => div => s.list.filter(x => x.division === div),
  divisions: s => [...new Set(s.list.map(x => x.division).filter(Boolean))],
  custom: s => s.custom,
  customDivisions: s => s.custom.divisions,
  customPositions: s => s.custom.positions
}

const mutations = {
  SET_LIST (s, list) { s.list = list; s.loaded = true },
  ADD (s, item) { s.list.unshift(item) },
  UPDATE (s, item) {
    const idx = s.list.findIndex(x => x.id === item.id)
    if (idx !== -1) s.list.splice(idx, 1, item)
  },
  REMOVE (s, id) { s.list = s.list.filter(x => x.id !== id) },
  ADD_CUSTOM_DIVISION (s, title) {
    const value = String(title || '').trim()
    if (!value || s.custom.divisions.some(d => sameText(d, value))) return
    s.custom.divisions.push(value)
    writeCustom(s.custom)
  },
  ADD_CUSTOM_POSITION (s, { division, title }) {
    const div = String(division || '').trim()
    const value = String(title || '').trim()
    if (!div || !value) return
    const key = Object.keys(s.custom.positions).find(k => sameText(k, div)) || div
    const list = Array.isArray(s.custom.positions[key]) ? s.custom.positions[key] : []
    if (!list.some(x => sameText(x, value))) list.push(value)
    s.custom.positions = { ...s.custom.positions, [key]: list }
    writeCustom(s.custom)
  },
  REMOVE_CUSTOM_DIVISION (s, title) {
    const value = String(title || '').trim()
    s.custom.divisions = s.custom.divisions.filter(d => !sameText(d, value))
    const key = Object.keys(s.custom.positions).find(k => sameText(k, value))
    if (key) { const next = { ...s.custom.positions }; delete next[key]; s.custom.positions = next }
    writeCustom(s.custom)
  },
  REMOVE_CUSTOM_POSITION (s, { division, title }) {
    const div = String(division || '').trim()
    const value = String(title || '').trim()
    const key = Object.keys(s.custom.positions).find(k => sameText(k, div))
    if (!key) return
    const list = (s.custom.positions[key] || []).filter(x => !sameText(x, value))
    const next = { ...s.custom.positions }
    if (list.length) next[key] = list; else delete next[key]
    s.custom.positions = next
    writeCustom(s.custom)
  }
}

const actions = {
  async load ({ commit, state }) {
    if (state.loaded) return
    const data = await fetchStaff()
    commit('SET_LIST', data)
  },
  // payload camelCase dari StaffView — service handle konversi via staffToDB
  async add ({ commit }, payload) {
    const item = await createStaff(payload)
    commit('ADD', item)
    return item
  },
  async edit ({ commit }, { id, data }) {
    const item = await updateStaff(id, data)
    commit('UPDATE', item)
    return item
  },
  async remove ({ commit }, id) {
    await deleteStaff(id)
    commit('REMOVE', id)
  }
}

export default { namespaced: true, state, getters, mutations, actions }
