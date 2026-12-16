<template>
  <v-dialog
    :model-value="!!blocked"
    persistent
    max-width="480"
    role="dialog"
    aria-modal="true"
    :aria-label="title"
  >
    <v-card v-if="blocked" rounded="lg">
      <v-card-item>
        <template #prepend>
          <v-avatar color="warning" variant="tonal" size="44">
            <v-icon :icon="icon" size="26" />
          </v-avatar>
        </template>
        <v-card-title class="text-h6 font-weight-bold">{{ title }}</v-card-title>
      </v-card-item>

      <v-card-text>
        <p class="text-body-1 mb-3">{{ body }}</p>

        <v-list density="compact" class="pa-0" v-if="blocked.profile">
          <v-list-item prepend-icon="mdi-account-outline" :title="blocked.profile.full_name" density="compact" />
          <v-list-item prepend-icon="mdi-email-outline" :title="blocked.profile.email" density="compact" />
          <v-list-item v-if="endDateLabel" prepend-icon="mdi-calendar-range-outline" :title="endDateLabel" density="compact" />
        </v-list>

        <p v-if="support.message" class="text-body-2 text-medium-emphasis mt-3">
          {{ support.message }}
        </p>
      </v-card-text>

      <v-card-actions class="px-4 pb-4">
        <v-spacer />
        <v-btn v-if="contactAvailable" variant="tonal" color="primary" :prepend-icon="whatsappAvailable ? 'mdi-whatsapp' : 'mdi-email-outline'" @click="contact">
          Hubungi Admin Utama
        </v-btn>
        <v-btn color="primary" variant="flat" autofocus @click="dismiss">
          Mengerti
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script>
import { computed } from 'vue'
import { useStore } from 'vuex'
import { formatDateTimeJakarta } from '@/utils/dateTime'

export default {
  name: 'AccountStatusDialog',
  setup () {
    const store = useStore()
    const blocked = computed(() => store.state.auth.accountBlocked)
    const support = computed(() => store.getters['auth/support'])

    const kind = computed(() => blocked.value?.kind)
    const title = computed(() => {
      if (kind.value === 'expired') return 'Masa Langganan Telah Berakhir'
      if (kind.value === 'suspended') return 'Akun Dinonaktifkan'
      if (kind.value === 'not_started') return 'Akun Belum Aktif'
      return 'Status Akun'
    })
    const icon = computed(() => {
      if (kind.value === 'suspended') return 'mdi-account-off-outline'
      return 'mdi-calendar-clock'
    })

    const endDateLabel = computed(() => {
      const p = blocked.value?.profile
      if (!p) return ''
      if (kind.value === 'expired') return `Berakhir: ${formatDateTimeJakarta(p.subscription_end_at)}`
      if (kind.value === 'not_started') return `Mulai aktif: ${formatDateTimeJakarta(p.subscription_start_at)}`
      return ''
    })

    const body = computed(() => {
      const p = blocked.value?.profile
      if (kind.value === 'expired') {
        return `Maaf, masa langganan akun Anda telah berakhir pada ${formatDateTimeJakarta(p?.subscription_end_at)}. Untuk dapat masuk kembali ke Layananku, silakan hubungi Admin Utama untuk melakukan perpanjangan masa langganan.`
      }
      if (kind.value === 'suspended') {
        return 'Akun Anda saat ini dinonaktifkan oleh Admin Utama. Silakan hubungi Admin Utama apabila Anda memerlukan bantuan atau menganggap status ini tidak sesuai.'
      }
      if (kind.value === 'not_started') {
        return `Akun Anda baru dapat digunakan mulai ${formatDateTimeJakarta(p?.subscription_start_at)}. Silakan masuk kembali setelah waktu tersebut atau hubungi Admin Utama untuk bantuan.`
      }
      return ''
    })

    const whatsappAvailable = computed(() => !!support.value.whatsapp)
    const emailAvailable = computed(() => !!support.value.email)
    const contactAvailable = computed(() => whatsappAvailable.value || emailAvailable.value)

    function contact () {
      if (whatsappAvailable.value) {
        const wa = support.value.whatsapp.replace(/[^0-9]/g, '')
        window.open(`https://wa.me/${wa}`, '_blank', 'noopener')
      } else if (emailAvailable.value) {
        window.location.href = `mailto:${support.value.email}`
      }
    }

    function dismiss () {
      store.dispatch('auth/dismissAccountBlocked')
    }

    return {
      blocked, support, title, icon, body, endDateLabel,
      whatsappAvailable, contactAvailable, contact, dismiss
    }
  }
}
</script>
