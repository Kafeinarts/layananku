import { createStore } from 'vuex'
import auth from './modules/auth'
import settings from './modules/settings'
import customers from './modules/customers'
import tickets from './modules/tickets'
import catalog from './modules/catalog'
import transactions from './modules/transactions'
import events from './modules/events'
import ui from './modules/ui'
import menu from './modules/menu'
import staff from './modules/staff'
import mitras from './modules/mitras'
import projects from './modules/projects'
import prospects from './modules/prospects'
import kanban from './modules/kanban'

const store = createStore({
  modules: {
    auth, settings, customers, tickets, catalog, transactions,
    events, ui, menu, staff, mitras, projects, prospects, kanban
  },
  actions: {
    /**
     * Load semua data dari Supabase setelah user login.
     * Dipanggil dari auth/performLogin dan auth/initialize.
     */
    async loadAllData ({ dispatch }) {
      await Promise.allSettled([
        dispatch('customers/load'),
        dispatch('catalog/load'),
        dispatch('tickets/load'),
        dispatch('transactions/load'),
        dispatch('events/load'),
        dispatch('staff/load'),
        dispatch('mitras/load'),
        dispatch('projects/load'),
        dispatch('prospects/load'),
        dispatch('kanban/load')
      ])
    },

    /**
     * Reset semua state data saat logout.
     */
    clearAllData ({ commit }) {
      const modules = ['customers', 'tickets', 'catalog', 'transactions', 'events', 'staff', 'mitras', 'projects', 'prospects', 'kanban']
      modules.forEach(m => commit(`${m}/SET_LIST`, []))
    }
  }
})

export default store
