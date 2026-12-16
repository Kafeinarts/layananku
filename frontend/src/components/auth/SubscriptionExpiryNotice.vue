<template>
  <v-snackbar
    v-model="visible"
    :timeout="-1"
    color="warning"
    location="top"
    multi-line
  >
    <div class="d-flex align-start">
      <v-icon icon="mdi-calendar-clock" class="mr-3 mt-1" />
      <div class="flex-grow-1">
        <div class="font-weight-bold mb-1">Masa langganan segera berakhir</div>
        <div class="text-body-2">
          Masa langganan Anda akan berakhir pada
          <strong>{{ endDate }}</strong>
          ({{ remaining }}). Hubungi Admin Utama untuk memperpanjang masa langganan
          agar akses Anda tidak terputus.
        </div>
      </div>
    </div>
    <template #actions>
      <v-btn variant="text" size="small" @click="close">Mengerti</v-btn>
    </template>
  </v-snackbar>
</template>

<script>
import { computed, ref, watch } from 'vue'
import { useStore } from 'vuex'
import { STATUS } from '@/utils/subscriptionStatus'
import { formatDateTimeJakarta } from '@/utils/dateTime'

export default {
  name: 'SubscriptionExpiryNotice',
  setup () {
    const store = useStore()
    const visible = ref(false)

    const status = computed(() => store.getters['auth/status'])
    const isAuthed = computed(() => store.getters['auth/isAuthenticated'])

    const shouldShow = computed(() =>
      isAuthed.value &&
      status.value?.code === STATUS.EXPIRING_SOON &&
      !store.state.auth.expiryNoticeShown
    )

    watch(shouldShow, v => { visible.value = v }, { immediate: true })

    const endDate = computed(() => formatDateTimeJakarta(store.getters['auth/profile']?.subscription_end_at))
    const remaining = computed(() => {
      const d = status.value?.daysRemaining ?? 0
      return d <= 0 ? 'berakhir hari ini' : `${d} hari lagi`
    })

    function close () {
      visible.value = false
      store.dispatch('auth/markExpiryNoticeShown')
    }

    return { visible, endDate, remaining, close }
  }
}
</script>
