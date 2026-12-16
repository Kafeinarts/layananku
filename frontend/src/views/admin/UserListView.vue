<template>
  <div>
    <div class="d-flex flex-wrap align-center mb-4">
      <div>
        <h1 class="text-h5 font-weight-bold mb-1">Manajemen User</h1>
        <p class="text-body-2 text-medium-emphasis mb-0">
          Kelola akun, masa langganan, dan status seluruh user.
        </p>
      </div>
      <v-spacer />
      <v-btn
        class="mb-2 mr-2"
        variant="tonal"
        prepend-icon="mdi-microsoft-excel"
        :loading="exporting"
        @click="exportExcel"
      >
        Ekspor Excel
      </v-btn>
      <v-btn
        class="mb-2"
        color="primary"
        prepend-icon="mdi-account-plus-outline"
        :to="{ name: 'admin-user-create' }"
      >
        Tambah User
      </v-btn>
    </div>

    <!-- Filter -->
    <v-card rounded="lg" border class="mb-4 pa-4">
      <v-row dense>
        <v-col cols="12" sm="6" md="5">
          <v-text-field
            v-model="search"
            label="Cari nama atau email"
            prepend-inner-icon="mdi-magnify"
            variant="outlined"
            density="compact"
            clearable
            hide-details
          />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <v-select
            v-model="statusFilter"
            :items="statusFilterOptions"
            label="Filter status"
            variant="outlined"
            density="compact"
            hide-details
          />
        </v-col>
        <v-col cols="12" md="3">
          <v-select
            v-model="sortBy"
            :items="sortOptions"
            label="Urutkan"
            variant="outlined"
            density="compact"
            hide-details
          />
        </v-col>
      </v-row>
    </v-card>

    <v-alert v-if="errorMessage" type="error" variant="tonal" class="mb-4" density="compact">
      {{ errorMessage }}
      <template #append>
        <v-btn size="x-small" variant="text" @click="load">Coba lagi</v-btn>
      </template>
    </v-alert>

    <!-- Tabel -->
    <v-card rounded="lg" border>
      <v-data-table
        :headers="headers"
        :items="filteredUsers"
        :loading="loading"
        :items-per-page="10"
        :items-per-page-options="[10, 25, 50]"
        hover
        no-data-text="Belum ada user yang sesuai."
        loading-text="Memuat daftar user…"
      >
        <template #item.user="{ item }">
          <div class="d-flex align-center py-1">
            <v-avatar size="36" color="primary" variant="tonal" class="mr-3">
              <v-img v-if="item.avatar_url" :src="item.avatar_url" cover />
              <span v-else class="text-body-2">{{ initialsOf(item.full_name) }}</span>
            </v-avatar>
            <div>
              <div class="font-weight-medium">{{ item.full_name }}</div>
              <div class="text-caption text-medium-emphasis">{{ item.email }}</div>
            </div>
          </div>
        </template>

        <template #item.role="{ item }">
          <v-chip :color="item.role === 'super_admin' ? 'deep-purple' : 'default'" size="small" variant="tonal" prepend-icon="mdi-account-key-outline">
            {{ item.role === 'super_admin' ? 'Admin Utama' : 'User' }}
          </v-chip>
        </template>

        <template #item.status="{ item }">
          <user-status-chip :status="item.subscriptionStatus" />
        </template>

        <template #item.remaining="{ item }">
          <span class="text-body-2">{{ remainingLabel(item.subscriptionStatus) }}</span>
        </template>

        <template #item.end="{ item }">
          <span class="text-body-2">{{ formatDateJakarta(item.subscription_end_at) }}</span>
        </template>

        <template #item.lastLogin="{ item }">
          <span class="text-body-2">{{ item.last_login_at ? formatDateTimeJakarta(item.last_login_at) : 'Belum pernah' }}</span>
        </template>

        <template #item.actions="{ item }">
          <div class="d-flex justify-end">
            <v-tooltip text="Lihat & edit" location="top">
              <template #activator="{ props: p }">
                <v-btn v-bind="p" icon size="small" variant="text" :to="{ name: 'admin-user-edit', params: { id: item.id } }">
                  <v-icon icon="mdi-pencil-outline" />
                </v-btn>
              </template>
            </v-tooltip>
            <v-tooltip text="Perpanjang langganan" location="top">
              <template #activator="{ props: p }">
                <v-btn v-bind="p" icon size="small" variant="text" :disabled="item.role === 'super_admin'" @click="openExtend(item)">
                  <v-icon icon="mdi-calendar-plus-outline" />
                </v-btn>
              </template>
            </v-tooltip>
            <v-tooltip text="Reset kata sandi" location="top">
              <template #activator="{ props: p }">
                <v-btn v-bind="p" icon size="small" variant="text" :disabled="item.role === 'super_admin'" @click="confirmResetPassword(item)">
                  <v-icon icon="mdi-lock-reset" />
                </v-btn>
              </template>
            </v-tooltip>
            <v-tooltip :text="item.account_status === 'active' ? 'Nonaktifkan akun' : 'Aktifkan kembali'" location="top">
              <template #activator="{ props: p }">
                <v-btn
                  v-bind="p"
                  icon
                  size="small"
                  variant="text"
                  :color="item.account_status === 'active' ? 'error' : 'success'"
                  :disabled="item.role === 'super_admin'"
                  @click="confirmToggleStatus(item)"
                >
                  <v-icon :icon="item.account_status === 'active' ? 'mdi-account-off-outline' : 'mdi-account-check-outline'" />
                </v-btn>
              </template>
            </v-tooltip>
          </div>
        </template>
      </v-data-table>
    </v-card>

    <!-- Dialog perpanjang -->
    <v-dialog v-model="extendDialog" max-width="440">
      <v-card v-if="extendTarget" rounded="lg">
        <v-card-item>
          <template #prepend>
            <v-avatar color="primary" variant="tonal" size="44">
              <v-icon icon="mdi-calendar-plus-outline" size="24" />
            </v-avatar>
          </template>
          <v-card-title class="text-h6">Perpanjang Langganan</v-card-title>
          <v-card-subtitle>{{ extendTarget.full_name }}</v-card-subtitle>
        </v-card-item>
        <v-card-text>
          <p class="text-body-2 mb-3">
            Berakhir saat ini: <strong>{{ formatDateTimeJakarta(extendTarget.subscription_end_at) }}</strong>
            <template v-if="extendTarget.subscriptionStatus.code === 'expired'">
              — langganan sudah kedaluwarsa, perpanjangan dihitung dari sekarang.
            </template>
          </p>
          <div class="d-flex flex-wrap ga-2">
            <v-btn
              v-for="d in QUICK_DURATIONS"
              :key="d.days"
              size="small"
              variant="tonal"
              :loading="extendingDays === d.days"
              @click="extend(d.days)"
            >
              {{ d.label }}
            </v-btn>
          </div>
          <v-divider class="my-4" />
          <v-text-field
            v-model="extendUntil"
            label="Atau pilih tanggal berakhir manual"
            type="date"
            variant="outlined"
            density="compact"
            :error-messages="extendError"
          />
          <v-btn color="primary" variant="tonal" block :loading="extendingManual" @click="extendManual">
            Terapkan Tanggal Manual
          </v-btn>
        </v-card-text>
        <v-card-actions class="px-4 pb-4">
          <v-spacer />
          <v-btn variant="text" @click="extendDialog = false">Tutup</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Dialog konfirmasi -->
    <v-dialog v-model="confirmDialog" max-width="440">
      <v-card v-if="confirmTarget" rounded="lg">
        <v-card-item>
          <template #prepend>
            <v-avatar :color="confirmTarget.color" variant="tonal" size="44">
              <v-icon :icon="confirmTarget.icon" size="24" />
            </v-avatar>
          </template>
          <v-card-title class="text-h6">{{ confirmTarget.title }}</v-card-title>
        </v-card-item>
        <v-card-text class="text-body-2">{{ confirmTarget.body }}</v-card-text>
        <v-card-actions class="px-4 pb-4">
          <v-spacer />
          <v-btn variant="text" :disabled="confirmLoading" @click="confirmDialog = false">Batal</v-btn>
          <v-btn
            :color="confirmTarget.color"
            variant="flat"
            :loading="confirmLoading"
            @click="confirmTarget.action"
          >
            {{ confirmTarget.buttonLabel }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Kata sandi sementara hasil reset -->
    <temporary-password-dialog
      v-model="passwordDialog"
      :email="passwordDialogEmail"
      :temp-password="passwordDialogValue"
      title="Kata Sandi Baru"
    />
  </div>
</template>

<script>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useStore } from 'vuex'
import UserStatusChip from '@/components/admin/UserStatusChip.vue'
import TemporaryPasswordDialog from '@/components/admin/TemporaryPasswordDialog.vue'
import { listUsers, manageUser, resetUserPassword } from '@/services/adminUserService'
import { remainingLabel, QUICK_DURATIONS } from '@/utils/subscriptionStatus'
import { formatDateJakarta, formatDateTimeJakarta } from '@/utils/dateTime'
import { exportUsers } from '@/utils/exportUsers'

export default {
  name: 'UserListView',
  components: { UserStatusChip, TemporaryPasswordDialog },
  setup () {
    const route = useRoute()
    const store = useStore()

    const users = ref([])
    const loading = ref(true)
    const errorMessage = ref('')
    const search = ref('')
    const statusFilter = ref(typeof route.query.status === 'string' ? route.query.status : 'all')
    const sortBy = ref('created-desc')
    const exporting = ref(false)

    const statusFilterOptions = [
      { title: 'Semua', value: 'all' },
      { title: 'Aktif', value: 'active' },
      { title: 'Segera Berakhir', value: 'expiring_soon' },
      { title: 'Kedaluwarsa', value: 'expired' },
      { title: 'Belum Aktif', value: 'not_started' },
      { title: 'Dinonaktifkan', value: 'suspended' }
    ]
    const sortOptions = [
      { title: 'Terbaru dibuat', value: 'created-desc' },
      { title: 'Paling lama dibuat', value: 'created-asc' },
      { title: 'Nama A–Z', value: 'name-asc' },
      { title: 'Nama Z–A', value: 'name-desc' },
      { title: 'Berakhir paling dekat', value: 'end-asc' },
      { title: 'Berakhir paling lama', value: 'end-desc' }
    ]

    const headers = [
      { title: 'User', key: 'user', sortable: false },
      { title: 'Role', key: 'role', sortable: false },
      { title: 'Status', key: 'status', sortable: false },
      { title: 'Berakhir', key: 'end', sortable: false },
      { title: 'Sisa', key: 'remaining', sortable: false },
      { title: 'Login Terakhir', key: 'lastLogin', sortable: false },
      { title: 'Aksi', key: 'actions', sortable: false, align: 'end' }
    ]

    const filteredUsers = computed(() => {
      let list = users.value
      const q = (search.value || '').trim().toLowerCase()
      if (q) {
        list = list.filter(u =>
          u.full_name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
        )
      }
      if (statusFilter.value !== 'all') {
        list = list.filter(u => u.subscriptionStatus.code === statusFilter.value)
      }
      const sorted = [...list]
      switch (sortBy.value) {
        case 'created-asc': sorted.sort((a, b) => a.created_at.localeCompare(b.created_at)); break
        case 'name-asc': sorted.sort((a, b) => a.full_name.localeCompare(b.full_name, 'id')); break
        case 'name-desc': sorted.sort((a, b) => b.full_name.localeCompare(a.full_name, 'id')); break
        case 'end-asc': sorted.sort((a, b) => a.subscription_end_at.localeCompare(b.subscription_end_at)); break
        case 'end-desc': sorted.sort((a, b) => b.subscription_end_at.localeCompare(a.subscription_end_at)); break
        default: sorted.sort((a, b) => b.created_at.localeCompare(a.created_at))
      }
      return sorted
    })

    async function load () {
      loading.value = true
      errorMessage.value = ''
      try {
        const settings = await store.dispatch('auth/refreshAppSettings')
        users.value = await listUsers('all', settings?.expiry_warning_days ?? 7)
      } catch (e) {
        errorMessage.value = e.message
      } finally {
        loading.value = false
      }
    }

    // ===== Perpanjang =====
    const extendDialog = ref(false)
    const extendTarget = ref(null)
    const extendUntil = ref('')
    const extendError = ref('')
    const extendingDays = ref(null)
    const extendingManual = ref(false)

    function openExtend (user) {
      extendTarget.value = user
      extendUntil.value = ''
      extendError.value = ''
      extendDialog.value = true
    }

    async function extend (days) {
      extendingDays.value = days
      try {
        await manageUser({ userId: extendTarget.value.id, extendDays: days })
        store.dispatch('ui/notify', {
          text: `Langganan ${extendTarget.value.full_name} diperpanjang ${QUICK_DURATIONS.find(d => d.days === days)?.label || days + ' hari'}.`,
          color: 'success'
        })
        extendDialog.value = false
        await load()
      } catch (e) {
        store.dispatch('ui/notify', { text: e.message, color: 'error' })
      } finally {
        extendingDays.value = null
      }
    }

    async function extendManual () {
      extendError.value = ''
      if (!extendUntil.value) { extendError.value = ['Pilih tanggal terlebih dahulu.']; return }
      const now = new Date()
      const startIso = extendTarget.value.subscriptionStatus.code === 'expired'
        ? now.toISOString()
        : extendTarget.value.subscription_start_at
      const endIso = new Date(`${extendUntil.value}T23:59:00+07:00`).toISOString()
      if (new Date(endIso) <= new Date(startIso)) {
        extendError.value = ['Tanggal berakhir harus setelah tanggal mulai.']
        return
      }
      extendingManual.value = true
      try {
        await manageUser({
          userId: extendTarget.value.id,
          subscriptionStartAt: startIso,
          subscriptionEndAt: endIso
        })
        store.dispatch('ui/notify', {
          text: `Tanggal berakhir ${extendTarget.value.full_name} diperbarui.`,
          color: 'success'
        })
        extendDialog.value = false
        await load()
      } catch (e) {
        extendError.value = e.message
      } finally {
        extendingManual.value = false
      }
    }

    // ===== Konfirmasi (nonaktifkan/aktifkan, reset password) =====
    const confirmDialog = ref(false)
    const confirmTarget = ref(null)
    const confirmLoading = ref(false)

    function confirmToggleStatus (user) {
      const suspending = user.account_status === 'active'
      confirmTarget.value = {
        title: suspending ? 'Nonaktifkan Akun' : 'Aktifkan Kembali Akun',
        icon: suspending ? 'mdi-account-off-outline' : 'mdi-account-check-outline',
        color: suspending ? 'error' : 'success',
        body: suspending
          ? `Nonaktifkan akun ${user.full_name}? ${user.full_name.split(' ')[0]} tidak akan dapat masuk ke Layananku sampai akun diaktifkan kembali. Data akun tidak akan dihapus.`
          : `Aktifkan kembali akun ${user.full_name}? User dapat langsung masuk bila masa langganannya masih berlaku.`,
        buttonLabel: suspending ? 'Nonaktifkan' : 'Aktifkan',
        action: () => toggleStatus(user, suspending ? 'suspended' : 'active')
      }
      confirmDialog.value = true
    }

    async function toggleStatus (user, status) {
      confirmLoading.value = true
      try {
        await manageUser({ userId: user.id, accountStatus: status })
        store.dispatch('ui/notify', {
          text: status === 'suspended'
            ? `Akun ${user.full_name} dinonaktifkan.`
            : `Akun ${user.full_name} diaktifkan kembali.`,
          color: 'success'
        })
        confirmDialog.value = false
        await load()
      } catch (e) {
        store.dispatch('ui/notify', { text: e.message, color: 'error' })
      } finally {
        confirmLoading.value = false
      }
    }

    function confirmResetPassword (user) {
      confirmTarget.value = {
        title: 'Reset Kata Sandi',
        icon: 'mdi-lock-reset',
        color: 'warning',
        body: `Buat kata sandi sementara baru untuk ${user.full_name}? Kata sandi saat ini akan langsung tidak berlaku dan user wajib menggantinya saat login berikutnya.`,
        buttonLabel: 'Reset Kata Sandi',
        action: () => doResetPassword(user)
      }
      confirmDialog.value = true
    }

    const passwordDialog = ref(false)
    const passwordDialogEmail = ref('')
    const passwordDialogValue = ref('')

    async function doResetPassword (user) {
      confirmLoading.value = true
      try {
        const result = await resetUserPassword(user.id)
        confirmDialog.value = false
        passwordDialogEmail.value = user.email
        passwordDialogValue.value = result.tempPassword
        passwordDialog.value = true
        await load()
      } catch (e) {
        store.dispatch('ui/notify', { text: e.message, color: 'error' })
      } finally {
        confirmLoading.value = false
      }
    }

    async function exportExcel () {
      exporting.value = true
      try {
        exportUsers(filteredUsers.value)
        store.dispatch('ui/notify', { text: 'Daftar user diekspor ke Excel.', color: 'success' })
      } catch (e) {
        store.dispatch('ui/notify', { text: e.message || 'Gagal mengekspor data.', color: 'error' })
      } finally {
        exporting.value = false
      }
    }

    function initialsOf (name) {
      const parts = String(name || '').trim().split(/\s+/).slice(0, 2)
      return parts.map(p => p[0]?.toUpperCase() || '').join('') || '?'
    }

    onMounted(load)

    return {
      users, loading, errorMessage, search, statusFilter, sortBy,
      statusFilterOptions, sortOptions, headers, filteredUsers,
      exportExcel, exporting, initialsOf,
      remainingLabel, formatDateJakarta, formatDateTimeJakarta, QUICK_DURATIONS,
      extendDialog, extendTarget, extendUntil, extendError, extendingDays, extendingManual,
      openExtend, extend, extendManual,
      confirmDialog, confirmTarget, confirmLoading,
      confirmToggleStatus, confirmResetPassword,
      passwordDialog, passwordDialogEmail, passwordDialogValue
    }
  }
}
</script>
