<template>
  <v-dialog
    :model-value="modelValue"
    persistent
    max-width="460"
    role="dialog"
    aria-modal="true"
    aria-label="Kata sandi sementara"
    @update:model-value="v => !v && close()"
  >
    <v-card v-if="modelValue" rounded="lg">
      <v-card-item>
        <template #prepend>
          <v-avatar color="success" variant="tonal" size="44">
            <v-icon icon="mdi-account-check-outline" size="26" />
          </v-avatar>
        </template>
        <v-card-title class="text-h6 font-weight-bold">{{ title }}</v-card-title>
        <v-card-subtitle>Selesaikan pembuatan akun</v-card-subtitle>
      </v-card-item>

      <v-card-text>
        <p class="text-body-2 mb-3">
          Akun <strong>{{ email }}</strong> berhasil dibuat. Kata sandi sementara berikut hanya
          ditampilkan <strong>satu kali</strong>. Salin dan kirimkan kepada user melalui jalur yang aman.
        </p>

        <v-sheet color="surface-variant" rounded="lg" class="pa-4 mb-3" border>
          <div class="d-flex align-center justify-space-between">
            <code class="text-body-1 font-weight-bold" style="word-break: break-all;">{{ tempPassword }}</code>
            <v-btn
              icon="mdi-content-copy"
              size="small"
              variant="text"
              :title="copied ? 'Tersalin' : 'Salin kata sandi'"
              @click="copy"
            >
              <v-icon :icon="copied ? 'mdi-check' : 'mdi-content-copy'" :color="copied ? 'success' : undefined" />
            </v-btn>
          </div>
        </v-sheet>

        <v-alert type="info" variant="tonal" density="compact">
          User wajib mengganti kata sandi ini saat login pertama. Kata sandi tidak disimpan
          di catatan internal maupun log sistem.
        </v-alert>
      </v-card-text>

      <v-card-actions class="px-4 pb-4">
        <v-spacer />
        <v-btn color="primary" variant="flat" autofocus @click="close">
          Saya Sudah Menyalin
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script>
import { ref } from 'vue'
export default {
  name: 'TemporaryPasswordDialog',
  props: {
    modelValue: { type: Boolean, default: false },
    email: { type: String, default: '' },
    tempPassword: { type: String, default: '' },
    title: { type: String, default: 'User Berhasil Dibuat' }
  },
  emits: ['update:modelValue'],
  setup (props, { emit }) {
    const copied = ref(false)

    async function copy () {
      try {
        await navigator.clipboard.writeText(props.tempPassword)
        copied.value = true
        setTimeout(() => { copied.value = false }, 2000)
      } catch (e) {
        // Clipboard tidak tersedia: user dapat menyalin manual.
      }
    }

    function close () {
      emit('update:modelValue', false)
    }

    return { copied, copy, close }
  }
}
</script>
