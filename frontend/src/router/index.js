import { createRouter, createWebHashHistory } from 'vue-router'
import store from '@/store'
import { STATUS } from '@/utils/subscriptionStatus'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import(/* webpackChunkName: "auth" */ '@/views/auth/LoginView.vue'),
    meta: { title: 'Masuk', public: true, guestOnly: true }
  },
  {
    path: '/change-password',
    name: 'change-password',
    component: () => import(/* webpackChunkName: "auth" */ '@/views/auth/ChangePasswordView.vue'),
    meta: { title: 'Ganti Kata Sandi', requiresAuth: true }
  },

  // ================= Aplikasi utama =================
  {
    path: '/',
    name: 'dashboard',
    component: () => import(/* webpackChunkName: "dashboard" */ '@/views/DashboardView.vue'),
    meta: { title: 'Dashboard', icon: 'mdi-view-dashboard-outline', requiresAuth: true, requiresActiveSubscription: true }
  },
  {
    path: '/customers',
    name: 'customers',
    component: () => import(/* webpackChunkName: "customers" */ '@/views/CustomersView.vue'),
    meta: { title: 'Pelanggan', icon: 'mdi-account-group-outline', requiresAuth: true, requiresActiveSubscription: true }
  },
  {
    path: '/tickets',
    name: 'tickets',
    component: () => import(/* webpackChunkName: "tickets" */ '@/views/TicketsView.vue'),
    meta: { title: 'Tiket Dukungan', icon: 'mdi-lifebuoy', requiresAuth: true, requiresActiveSubscription: true }
  },
  {
    path: '/mitras',
    name: 'mitras',
    component: () => import(/* webpackChunkName: "mitras" */ '@/views/MitrasView.vue'),
    meta: { title: 'Data Mitra', icon: 'mdi-handshake-outline', requiresAuth: true, requiresActiveSubscription: true }
  },
  {
    path: '/projects',
    name: 'projects',
    component: () => import(/* webpackChunkName: "projects" */ '@/views/ProjectsView.vue'),
    meta: { title: 'Data Project', icon: 'mdi-folder-table-outline', requiresAuth: true, requiresActiveSubscription: true }
  },
  {
    path: '/staff',
    name: 'staff',
    component: () => import(/* webpackChunkName: "staff" */ '@/views/StaffView.vue'),
    meta: { title: 'Data Staff', icon: 'mdi-account-hard-hat-outline', requiresAuth: true, requiresActiveSubscription: true }
  },
  {
    path: '/prospects',
    name: 'prospects',
    component: () => import(/* webpackChunkName: "prospects" */ '@/views/ProspectsView.vue'),
    meta: { title: 'Calon Customer', icon: 'mdi-bullhorn-outline', requiresAuth: true, requiresActiveSubscription: true }
  },
  {
    path: '/kanban',
    name: 'kanban',
    component: () => import(/* webpackChunkName: "kanban" */ '@/views/KanbanView.vue'),
    meta: { title: 'Todo Kanban', icon: 'mdi-view-column-outline', requiresAuth: true, requiresActiveSubscription: true }
  },
  {
    path: '/catalog',
    name: 'catalog',
    component: () => import(/* webpackChunkName: "catalog" */ '@/views/CatalogView.vue'),
    meta: { title: 'Produk & Jasa', icon: 'mdi-package-variant-closed', requiresAuth: true, requiresActiveSubscription: true }
  },
  {
    path: '/pos',
    name: 'pos',
    component: () => import(/* webpackChunkName: "pos" */ '@/views/PosView.vue'),
    meta: { title: 'POS — Kasir', icon: 'mdi-cash-register', requiresAuth: true, requiresActiveSubscription: true }
  },
  {
    path: '/calendar',
    name: 'calendar',
    component: () => import(/* webpackChunkName: "calendar" */ '@/views/CalendarView.vue'),
    meta: { title: 'Kalender Event', icon: 'mdi-calendar-month-outline', requiresAuth: true, requiresActiveSubscription: true }
  },
  {
    path: '/reports',
    name: 'reports',
    component: () => import(/* webpackChunkName: "reports" */ '@/views/ReportsView.vue'),
    meta: { title: 'Laporan', icon: 'mdi-chart-box-outline', requiresAuth: true, requiresActiveSubscription: true }
  },
  {
    path: '/calculator',
    name: 'calculator',
    component: () => import(/* webpackChunkName: "calculator" */ '@/views/CalculatorView.vue'),
    meta: { title: 'Kalkulator', icon: 'mdi-calculator-variant-outline', requiresAuth: true, requiresActiveSubscription: true }
  },
  {
    path: '/settings',
    name: 'settings',
    component: () => import(/* webpackChunkName: "settings" */ '@/views/SettingsView.vue'),
    meta: { title: 'Pengaturan', icon: 'mdi-cog-outline', requiresAuth: true }
  },

  // ================= Admin Utama =================
  {
    path: '/admin/dashboard',
    name: 'admin-dashboard',
    component: () => import(/* webpackChunkName: "admin" */ '@/views/admin/AdminDashboardView.vue'),
    meta: { title: 'Dashboard Admin', icon: 'mdi-shield-crown-outline', requiresAuth: true, roles: ['super_admin'] }
  },
  {
    path: '/admin/users',
    name: 'admin-users',
    component: () => import(/* webpackChunkName: "admin" */ '@/views/admin/UserListView.vue'),
    meta: { title: 'Manajemen User', icon: 'mdi-account-key-outline', requiresAuth: true, roles: ['super_admin'] }
  },
  {
    path: '/admin/users/create',
    name: 'admin-user-create',
    component: () => import(/* webpackChunkName: "admin" */ '@/views/admin/UserCreateView.vue'),
    meta: { title: 'Tambah User', requiresAuth: true, roles: ['super_admin'] }
  },
  {
    path: '/admin/users/:id/edit',
    name: 'admin-user-edit',
    component: () => import(/* webpackChunkName: "admin" */ '@/views/admin/UserEditView.vue'),
    meta: { title: 'Edit User', requiresAuth: true, roles: ['super_admin'] }
  },
  {
    path: '/admin/settings/subscription',
    name: 'admin-subscription-settings',
    component: () => import(/* webpackChunkName: "admin" */ '@/views/admin/SubscriptionSettingsView.vue'),
    meta: { title: 'Pengaturan Masa Aktif', icon: 'mdi-calendar-cursor-outline', requiresAuth: true, roles: ['super_admin'] }
  },
  {
    path: '/admin/audit-logs',
    name: 'admin-audit-logs',
    component: () => import(/* webpackChunkName: "admin" */ '@/views/admin/AuditLogView.vue'),
    meta: { title: 'Audit Log', icon: 'mdi-file-document-search-outline', requiresAuth: true, roles: ['super_admin'] }
  },

  { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({
  history: createWebHashHistory(process.env.BASE_URL),
  routes,
  scrollBehavior () { return { top: 0 } }
})

// Pemulihan sesi dijalankan sekali; guard menunggu sampai selesai
let initPromise = null
function ensureSessionReady () {
  if (!initPromise) initPromise = store.dispatch('auth/initialize')
  return initPromise
}

router.beforeEach(async (to) => {
  // Halaman publik tidak butuh sesi
  if (to.meta.public) {
    // Halaman login: tunggu sesi pulih dulu supaya user yang sudah login
    // tidak melihat halaman login sesaat lalu ter-redirect (race condition).
    if (to.meta.guestOnly) {
      await ensureSessionReady()
      if (store.getters['auth/isAuthenticated']) {
        return { name: 'dashboard' }
      }
    }
    return true
  }

  await ensureSessionReady()

  const isAuthed = store.getters['auth/isAuthenticated']

  if (!isAuthed) {
    return to.fullPath === '/login' ? true : { name: 'login', query: to.fullPath && to.fullPath !== '/' ? { redirect: to.fullPath } : {} }
  }

  // Wajib ganti kata sandi dulu
  if (store.getters['auth/mustChangePassword'] && to.name !== 'change-password') {
    return { name: 'change-password' }
  }
  if (to.name === 'change-password' && !store.getters['auth/mustChangePassword']) {
    return { name: 'dashboard' }
  }

  // Batasan role
  if (to.meta.roles && !to.meta.roles.includes(store.getters['auth/profile']?.role)) {
    store.dispatch('ui/notify', { text: 'Menu ini hanya dapat diakses oleh Admin Utama.', color: 'warning' })
    return { name: 'dashboard' }
  }

  // Batasan langganan aktif untuk fitur SaaS (Admin Utama dikecualikan)
  if (to.meta.requiresActiveSubscription && !store.getters['auth/isAdmin']) {
    const code = store.getters['auth/status']?.code
    if (![STATUS.ACTIVE, STATUS.EXPIRING_SOON].includes(code)) {
      await store.dispatch('auth/logout', { silent: true })
      return { name: 'login' }
    }
  }

  return true
})

router.afterEach(to => {
  const title = to.meta && to.meta.title
  document.title = title ? `${title} — Layananku` : 'Layananku'
})

export default router
