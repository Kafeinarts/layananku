<template>
  <div>
    <h1 class="text-h5 font-weight-bold mb-1">Audit Log</h1>
    <p class="text-body-2 text-medium-emphasis mb-6">
      Riwayat aktivitas Admin Utama dan kejadian keamanan penting. Data tidak mengandung
      kata sandi atau token.
    </p>

    <v-card rounded="lg" border>
      <v-card-text class="pa-4">
        <v-text-field
          v-model="search"
          label="Cari aksi atau pengguna"
          prepend-inner-icon="mdi-magnify"
          variant="outlined"
          density="compact"
          clearable
          hide-details
          class="mb-4"
        />
      </v-card-text>

      <v-alert v-if="errorMessage" type="error" variant="tonal" density="compact" class="mx-4 mb-4">
        {{ errorMessage }}
        <template #append>
          <v-btn size="x-small" variant="text" @click="load">Coba lagi</v-btn>
        </template>
      </v-alert>

      <v-data-table
        :headers="headers"
        :items="filteredLogs"
        :loading="loading"
        :items-per-page="25"
        :items-per-page-options="[25, 50, 100]"
        loading-text="Memuat audit log…"
        no-data-text="Belum ada aktivitas yang tercatat."
        hover
      >
        <template #item.created_at="{ item }">
          <span class="text-body-2">{{ formatDateTimeJakarta(item.created_at) }}</span>
        </template>

        <template #item.action="{ item }">
          <v-chip :color="actionColor(item.action)" size="small" variant="tonal">
            {{ item.action }}
          </v-chip>
        </template>

        <template #item.actor="{ item }">
          <span class="text-body-2">
            {{ item.actor?.full_name || '(sistem)' }}
          </span>
        </template>

        <template #item.target="{ item }">
          <span class="text-body-2">
            {{ item.target_user?.full_name || '—' }}
          </span>
        </template>

        <template #item.metadata="{ item }">
          <v-btn
            icon="mdi-information-outline"
            size="x-small"
            variant="text"
            :title="JSON.stringify(item.metadata, null, 2)"
            @click="showDetail(item)"
          />
        </template>
      </v-data-table>
    </v-card>

    <!-- Detail metadata -->
    <v-dialog v-model="detailDialog" max-width="520">
      <v-card v-if="detailItem" rounded="lg">
        <v-card-item>
          <v-card-title class="text-subtitle-1 font-weight-bold">Detail Aktivitas</v-card-title>
          <v-card-subtitle>{{ detailItem.action }} — {{ formatDateTimeJakarta(detailItem.created_at) }}</v-card-subtitle>
        </v-card-item>
        <v-card-text>
          <pre class="text-body-2" style="white-space:pre-wrap;word-break:break-all;">{{ JSON.stringify(detailItem.metadata, null, 2) }}</pre>
        </v-card-text>
        <v-card-actions class="px-4 pb-4">
          <v-spacer />
          <v-btn variant="flat" color="primary" @click="detailDialog = false">Tutup</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import { computed, onMounted, ref } from 'vue'
import { getAuditLogs } from '@/services/adminUserService'
import { formatDateTimeJakarta } from '@/utils/dateTime'

const ACTION_COLORS = {
  user_created: 'success',
  user_updated: 'primary',
  subscription_extended: 'info',
  subscription_changed: 'info',
  user_suspended: 'error',
  user_reactivated: 'success',
  password_reset: 'warning',
  avatar_updated: 'default',
  settings_updated: 'default',
  login_denied_expired: 'error',
  login_denied_suspended: 'error'
}

export default {
  name: 'AuditLogView',
  setup () {
    const logs = ref([])
    const loading = ref(true)
    const errorMessage = ref('')
    const search = ref('')
    const detailDialog = ref(false)
    const detailItem = ref(null)

    const headers = [
      { title: 'Waktu', key: 'created_at', sortable: false, minWidth: '180' },
      { title: 'Aksi', key: 'action', sortable: false },
      { title: 'Oleh', key: 'actor', sortable: false },
      { title: 'Target', key: 'target', sortable: false },
      { title: 'Detail', key: 'metadata', sortable: false, align: 'center' }
    ]

    const filteredLogs = computed(() => {
      const q = (search.value || '').trim().toLowerCase()
      if (!q) return logs.value
      return logs.value.filter(l =>
        l.action.toLowerCase().includes(q) ||
        (l.actor?.full_name || '').toLowerCase().includes(q) ||
        (l.target_user?.full_name || '').toLowerCase().includes(q) ||
        (l.actor?.email || '').toLowerCase().includes(q)
      )
    })

    async function load () {
      loading.value = true
      errorMessage.value = ''
      try {
        logs.value = await getAuditLogs(200)
      } catch (e) {
        errorMessage.value = e.message
      } finally {
        loading.value = false
      }
    }

    function actionColor (action) {
      return ACTION_COLORS[action] || 'default'
    }

    function showDetail (item) {
      detailItem.value = item
      detailDialog.value = true
    }

    onMounted(load)

    return {
      logs, loading, errorMessage, search, headers, filteredLogs,
      detailDialog, detailItem, load, actionColor, showDetail, formatDateTimeJakarta
    }
  }
}
</script>
