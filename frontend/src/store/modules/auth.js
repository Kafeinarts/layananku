import { login, revalidateProfile, signOut, fetchAppSettings, completePasswordChange, changeOwnPassword } from '@/services/authService'
import { evaluateSubscription, STATUS } from '@/utils/subscriptionStatus'

const POLL_INTERVAL_MS = 5 * 60 * 1000 // pemeriksaan berkala tiap 5 menit

export default {
  namespaced: true,
  state: () => ({
    sessionReady: false,        // pemulihan sesi setelah refresh selesai
    userId: null,
    profile: null,
    status: null,               // hasil evaluateSubscription
    appSettings: null,
    pollTimer: null,
    expiryNoticeShown: false,   // peringatan segera berakhir: sekali per sesi
    // Dialog status akun (kedaluwarsa/dinonaktifkan/belum aktif)
    accountBlocked: null        // { kind, profile, status }
  }),

  getters: {
    sessionReady: s => s.sessionReady,
    isAuthenticated: s => !!s.userId && !!s.profile,
    profile: s => s.profile,
    status: s => s.status,
    appSettings: s => s.appSettings,
    isAdmin: s => s.profile?.role === 'super_admin',
    mustChangePassword: s => !!s.profile?.must_change_password,
    displayName: s => s.profile?.full_name || 'Pengguna',
    email: s => s.profile?.email || '',
    avatarUrl: s => s.profile?.avatar_url || null,
    initials: (s) => {
      const name = s.profile?.full_name || ''
      const parts = name.trim().split(/\s+/).slice(0, 2)
      return parts.map(p => p[0]?.toUpperCase() || '').join('') || '?'
    },
    canUseApp: (s, g) => {
      if (g.isAdmin) return true
      return g.isAuthenticated && [STATUS.ACTIVE, STATUS.EXPIRING_SOON].includes(s.status?.code)
    },
    support: s => ({
      name: s.appSettings?.support_name || '',
      email: s.appSettings?.support_email || '',
      whatsapp: s.appSettings?.support_whatsapp || '',
      message: s.appSettings?.support_message || ''
    })
  },

  mutations: {
    SET_SESSION (s, { userId, profile, status, appSettings }) {
      s.userId = userId
      s.profile = profile
      s.status = status
      if (appSettings) s.appSettings = appSettings
    },
    CLEAR_SESSION (s) {
      s.userId = null
      s.profile = null
      s.status = null
      s.expiryNoticeShown = false
      s.accountBlocked = null
    },
    SET_SESSION_READY (s, v) { s.sessionReady = v },
    SET_PROFILE (s, profile) { s.profile = profile },
    SET_STATUS (s, status) { s.status = status },
    SET_APP_SETTINGS (s, settings) { s.appSettings = settings },
    SET_ACCOUNT_BLOCKED (s, payload) { s.accountBlocked = payload },
    SET_EXPIRY_NOTICE_SHOWN (s, v) { s.expiryNoticeShown = v },
    START_POLL (s, timer) { s.pollTimer = timer },
    STOP_POLL (s) {
      if (s.pollTimer) { clearInterval(s.pollTimer); s.pollTimer = null }
    }
  },

  actions: {
    /**
     * Pulihkan sesi saat refresh (dipanggil sekali sebelum router siap).
     * Route guard menunggu promise ini supaya user aktif tidak terlempar.
     */
    async initialize ({ commit, dispatch }) {
      commit('SET_SESSION_READY', false)
      try {
        const result = await revalidateProfile()
        if (result && result.profile) {
          commit('SET_SESSION', {
            userId: result.profile.id,
            profile: result.profile,
            status: result.status,
            appSettings: result.settings
          })
          // User kedaluwarsa/dinonaktifkan saat sesi terbuka: akhiri sesi.
          const blocked = evaluateBlocked(result.profile, result.status)
          if (blocked) {
            commit('SET_ACCOUNT_BLOCKED', blocked)
            await signOut()
            commit('CLEAR_SESSION')
          } else {
            // Muat data aplikasi setelah sesi dipulihkan (reload tab)
            dispatch('loadAllData', null, { root: true }).catch(() => {})
          }
        } else {
          commit('CLEAR_SESSION')
        }
      } catch (e) {
        commit('CLEAR_SESSION')
      } finally {
        commit('SET_SESSION_READY', true)
      }
    },

    /** Login dari halaman /login. */
    async performLogin ({ commit, dispatch }, { email, password }) {
      const result = await login(email, password)
      if (!result.ok) {
        if (['suspended', 'not_started', 'expired'].includes(result.kind)) {
          commit('SET_ACCOUNT_BLOCKED', {
            kind: result.kind,
            profile: result.profile,
            status: result.status
          })
        }
        return result
      }
      commit('CLEAR_SESSION')
      commit('SET_SESSION', {
        userId: result.profile.id,
        profile: result.profile,
        status: result.status,
        appSettings: result.settings
      })
      dispatch('startPolling')
      // Muat semua data aplikasi dari Supabase
      dispatch('loadAllData', null, { root: true }).catch(() => {})
      return result
    },

    async refreshAppSettings ({ commit }) {
      const settings = await fetchAppSettings().catch(() => null)
      if (settings) commit('SET_APP_SETTINGS', settings)
      return settings
    },

    startPolling ({ commit, dispatch }) {
      commit('STOP_POLL')
      const timer = setInterval(() => dispatch('revalidate'), POLL_INTERVAL_MS)
      commit('START_POLL', timer)
    },

    stopPolling ({ commit }) { commit('STOP_POLL') },

    /** Pemeriksaan berkala: akhiri sesi bila langganan habis. */
    async revalidate ({ commit, state, dispatch }) {
      if (!state.userId) return
      const result = await revalidateProfile().catch(() => null)
      if (!result || !result.profile) {
        dispatch('logout', { silent: true })
        return
      }
      const blocked = evaluateBlocked(result.profile, result.status)
      if (blocked) {
        commit('SET_ACCOUNT_BLOCKED', blocked)
        await signOut()
        commit('CLEAR_SESSION')
        commit('SET_SESSION_READY', true)
        return
      }
      commit('SET_PROFILE', result.profile)
      commit('SET_STATUS', result.status)
    },

    async logout ({ commit, dispatch }, { silent } = {}) {
      commit('STOP_POLL')
      await signOut().catch(() => {})
      commit('CLEAR_SESSION')
      // Bersihkan data aplikasi dari Vuex
      dispatch('clearAllData', null, { root: true })
      try { if (window.caches) { (await caches.keys()).forEach(k => { if (k.startsWith('app-data')) caches.delete(k) }) } } catch (e) { /* diabaikan */ }
      if (!silent) {
        dispatch('ui/notify', { text: 'Anda telah keluar dari akun.', color: 'success' }, { root: true })
      }
    },

    /** Ganti kata sandi pertama kali. */
    async changePassword ({ commit, state }, { newPassword }) {
      await changeOwnPassword(newPassword)
      await completePasswordChange()
      const profile = { ...state.profile, must_change_password: false }
      commit('SET_PROFILE', profile)
      return profile
    },

    dismissAccountBlocked ({ commit }) {
      commit('SET_ACCOUNT_BLOCKED', null)
    },

    markExpiryNoticeShown ({ commit }) { commit('SET_EXPIRY_NOTICE_SHOWN', true) }
  }
}

function evaluateBlocked (profile, status) {
  if (profile.account_status === 'suspended') return { kind: 'suspended', profile, status }
  if (status?.code === STATUS.NOT_STARTED) return { kind: 'not_started', profile, status }
  if (status?.code === STATUS.EXPIRED) return { kind: 'expired', profile, status }
  return null
}
