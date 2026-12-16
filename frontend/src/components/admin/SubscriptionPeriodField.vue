<template>
  <div>
    <v-row dense>
      <v-col cols="12" sm="6">
        <v-text-field
          :model-value="startInput"
          label="Tanggal mulai langganan"
          type="date"
          variant="outlined"
          density="comfortable"
          :error-messages="errors.start"
          prepend-inner-icon="mdi-calendar-start-outline"
          hint="Tanggal pertama akun dapat digunakan"
          persistent-hint
          @update:model-value="v => emit('update:startInput', v)"
        />
      </v-col>
      <v-col cols="12" sm="6">
        <v-text-field
          :model-value="endInput"
          label="Tanggal berakhir langganan"
          type="date"
          variant="outlined"
          density="comfortable"
          :error-messages="errors.end"
          prepend-inner-icon="mdi-calendar-end-outline"
          hint="Akun tidak dapat masuk setelah tanggal ini"
          persistent-hint
          @update:model-value="v => emit('update:endInput', v)"
        />
      </v-col>
    </v-row>

    <div class="text-caption text-medium-emphasis mb-2">Pilih durasi cepat untuk mengisi tanggal berakhir:</div>
    <v-chip-group
      :model-value="null"
      selected-class="text-primary"
      mandatory
      @update:model-value="applyQuick"
    >
      <v-chip
        v-for="d in QUICK_DURATIONS"
        :key="d.days"
        :value="d.days"
        filter
        size="small"
      >
        {{ d.label }}
      </v-chip>
    </v-chip-group>

    <v-alert
      v-if="summary"
      type="info"
      variant="tonal"
      density="compact"
      class="mt-3"
      icon="mdi-calendar-check-outline"
    >
      {{ summary }}
    </v-alert>
  </div>
</template>

<script>
import { computed } from 'vue'
import { QUICK_DURATIONS } from '@/utils/subscriptionStatus'
import { formatDateJakarta } from '@/utils/dateTime'

export default {
  name: 'SubscriptionPeriodField',
  props: {
    startInput: { type: String, default: '' },
    endInput: { type: String, default: '' },
    errors: { type: Object, default: () => ({ start: [], end: [] }) }
  },
  emits: ['update:startInput', 'update:endInput', 'quick-duration'],
  setup (props, { emit }) {
    const summary = computed(() => {
      if (!props.startInput || !props.endInput) return null
      const start = new Date(`${props.startInput}T00:00:00+07:00`)
      const end = new Date(`${props.endInput}T23:59:00+07:00`)
      if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) return null
      return `Akun aktif mulai ${formatDateJakarta(start)} sampai ${formatDateJakarta(end)}, pukul 23.59 WIB.`
    })

    function applyQuick (days) {
      if (days == null) return
      const base = props.endInput
        ? new Date(`${props.endInput}T00:00:00`)
        : new Date()
      const today = new Date()
      const stillFuture = props.endInput && base >= new Date(today.toDateString())
      const from = stillFuture ? base : today
      const end = new Date(from.getTime() + days * 86400000)
      const iso = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`
      emit('quick-duration', { days })
      emit('update:endInput', iso)
    }

    return { QUICK_DURATIONS, summary, applyQuick }
  }
}
</script>
