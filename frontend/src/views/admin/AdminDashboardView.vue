<template>
  <div>
    <div class="d-flex flex-wrap align-center mb-4">
      <div>
        <h1 class="text-h5 font-weight-bold mb-1">Dashboard Admin</h1>
        <p class="text-body-2 text-medium-emphasis mb-0">
          Ringkasan akun dan masa langganan seluruh user Layananku.
        </p>
      </div>
      <v-spacer />
      <v-btn color="primary" variant="tonal" prepend-icon="mdi-account-plus-outline" class="mr-2" :to="{ name: 'admin-user-create' }">
        Tambah User
      </v-btn>
      <v-btn variant="tonal" prepend-icon="mdi-account-key-outline" :to="{ name: 'admin-users' }">
        Kelola User
      </v-btn>
    </div>

    <v-alert
      v-if="errorMessage"
      type="error"
      variant="tonal"
      class="mb-4"
      density="compact"
    >
      {{ errorMessage }}
    </v-alert>

    <v-row v-if="loading">
      <v-col v-for="i in 6" :key="i" cols="12" sm="6" md="4">
        <v-skeleton-loader type="card" boilerplate />
      </v-col>
    </v-row>

    <v-row v-else>
      <v-col
        v-for="card in cards"
        :key="card.label"
        cols="12"
        sm="6"
        md="4"
      >
        <v-card
          rounded="lg"
          border
          :ripple="card.filter !== undefined"
          :class="{ 'cursor-pointer': card.filter !== undefined }"
          @click="card.filter !== undefined ? goList(card.filter) : null"
        >
          <v-card-item>
            <template #prepend>
              <v-avatar :color="card.color" variant="tonal" size="44">
                <v-icon :icon="card.icon" size="24" />
              </v-avatar>
            </template>
            <v-card-title class="text-h4 font-weight-bold">{{ card.value }}</v-card-title>
            <v-card-subtitle>{{ card.label }}</v-card-subtitle>
          </v-card-item>
          <v-card-text class="pt-0 text-body-2 text-medium-emphasis">
            {{ card.hint }}
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-card rounded="lg" border class="mt-4">
      <v-card-item>
        <v-card-title class="text-subtitle-1 font-weight-bold">User Terbaru</v-card-title>
      </v-card-item>
      <v-list lines="two" density="compact">
        <template v-if="recent.length">
          <v-list-item
            v-for="u in recent"
            :key="u.id"
            :to="{ name: 'admin-user-edit', params: { id: u.id } }"
          >
            <template #prepend>
              <v-avatar color="primary" variant="tonal" size="36">
                <v-img v-if="u.avatar_url" :src="u.avatar_url" cover />
                <span v-else class="text-body-2">{{ initialsOf(u.full_name) }}</span>
              </v-avatar>
            </template>
            <v-list-item-title>{{ u.full_name }}</v-list-item-title>
            <v-list-item-subtitle>{{ u.email }}</v-list-item-subtitle>
            <template #append>
              <user-status-chip :status="u.subscriptionStatus" />
            </template>
          </v-list-item>
        </template>
        <v-list-item v-else>
          <v-list-item-title>Belum ada user selain Anda.</v-list-item-title>
          <v-list-item-subtitle>Buat user pertama melalui menu Tambah User.</v-list-item-subtitle>
        </v-list-item>
      </v-list>
    </v-card>
  </div>
</template>

<script>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import UserStatusChip from '@/components/admin/UserStatusChip.vue'
import { listUsers, summarizeUsers } from '@/services/adminUserService'

export default {
  name: 'AdminDashboardView',
  components: { UserStatusChip },
  setup () {
    const router = useRouter()
    const users = ref([])
    const loading = ref(true)
    const errorMessage = ref('')

    const summary = computed(() => summarizeUsers(users.value))
    const recent = computed(() => users.value.slice(0, 5))

    const cards = computed(() => [
      { label: 'Total User', value: summary.value.total, icon: 'mdi-account-group-outline', color: 'primary', hint: 'Seluruh akun yang terdaftar.', filter: undefined },
      { label: 'User Aktif', value: summary.value.active, icon: 'mdi-check-circle-outline', color: 'success', hint: 'Langganan berjalan normal.', filter: 'active' },
      { label: 'Segera Berakhir', value: summary.value.expiringSoon, icon: 'mdi-calendar-clock', color: 'warning', hint: 'Butuh perpanjangan segera.', filter: 'expiring_soon' },
      { label: 'Kedaluwarsa', value: summary.value.expired, icon: 'mdi-calendar-remove-outline', color: 'error', hint: 'Tidak dapat masuk sampai diperpanjang.', filter: 'expired' },
      { label: 'Belum Aktif', value: summary.value.notStarted, icon: 'mdi-clock-outline', color: 'info', hint: 'Menunggu tanggal mulai.', filter: 'not_started' },
      { label: 'Dinonaktifkan', value: summary.value.suspended, icon: 'mdi-account-off-outline', color: 'grey', hint: 'Ditangguhkan oleh Admin Utama.', filter: 'suspended' }
    ])

    async function load () {
      loading.value = true
      errorMessage.value = ''
      try {
        users.value = await listUsers('all')
      } catch (e) {
        errorMessage.value = e.message
      } finally {
        loading.value = false
      }
    }

    function goList (filter) {
      router.push({ name: 'admin-users', query: { status: filter } })
    }

    function initialsOf (name) {
      const parts = String(name || '').trim().split(/\s+/).slice(0, 2)
      return parts.map(p => p[0]?.toUpperCase() || '').join('') || '?'
    }

    onMounted(load)

    return { users, loading, errorMessage, summary, recent, cards, goList, initialsOf }
  }
}
</script>

<style scoped>
.cursor-pointer { cursor: pointer; }
</style>
