<template>
  <v-container fluid class="fill-height d-flex align-center justify-center bg-surface">
    <v-card width="100%" max-width="480" class="mx-4" rounded="xl" elevation="4">
      <v-card-item>
        <template #prepend>
          <v-avatar color="primary" variant="tonal" size="44">
            <v-icon icon="mdi-form-textbox-password" size="24" />
          </v-avatar>
        </template>
        <v-card-title class="text-h6 font-weight-bold">Ganti Kata Sandi</v-card-title>
        <v-card-subtitle>
          Anda masuk dengan kata sandi sementara. Buat kata sandi baru untuk mengamankan akun Anda.
        </v-card-subtitle>
      </v-card-item>

      <v-card-text>
        <v-alert
          v-if="errorMessage"
          type="error"
          variant="tonal"
          density="compact"
          class="mb-4"
          role="alert"
        >
          {{ errorMessage }}
        </v-alert>

        <p class="text-body-2 text-medium-emphasis mb-4">{{ passwordRulesText() }}</p>

        <v-form @submit.prevent="submit" novalidate>
          <v-text-field
            v-model="newPassword"
            label="Kata sandi baru"
            :type="showNew ? 'text' : 'password'"
            :append-inner-icon="showNew ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
            :error-messages="errors.new"
            :error="!!errors.new.length"
            prepend-inner-icon="mdi-lock-outline"
            variant="outlined"
            density="comfortable"
            class="mb-2"
            autocomplete="new-password"
            @click:append-inner="showNew = !showNew"
            required
          />

          <v-text-field
            v-model="confirmPassword"
            label="Ulangi kata sandi baru"
            :type="showConfirm ? 'text' : 'password'"
            :append-inner-icon="showConfirm ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
            :error-messages="errors.confirm"
            :error="!!errors.confirm.length"
            prepend-inner-icon="mdi-lock-check-outline"
            variant="outlined"
            density="comfortable"
            class="mb-4"
            autocomplete="new-password"
            @click:append-inner="showConfirm = !showConfirm"
            required
          />

          <v-btn
            type="submit"
            block
            size="large"
            color="primary"
            :loading="loading"
            :disabled="loading"
          >
            Simpan Kata Sandi Baru
          </v-btn>
        </v-form>
      </v-card-text>

      <v-card-actions class="px-4 pb-4">
        <v-btn variant="text" color="medium-emphasis" prepend-icon="mdi-logout" @click="logout">
          Keluar saja
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-container>
</template>

<script>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from 'vuex'
import { isStrongPassword, passwordRulesText, translateAuthError } from '@/utils/validation'

export default {
  name: 'ChangePasswordView',
  setup () {
    const router = useRouter()
    const store = useStore()

    const newPassword = ref('')
    const confirmPassword = ref('')
    const showNew = ref(false)
    const showConfirm = ref(false)
    const loading = ref(false)
    const errorMessage = ref('')
    const errors = reactive({ new: [], confirm: [] })

    async function submit () {
      errors.new = []
      errors.confirm = []
      errorMessage.value = ''

      if (!newPassword.value) { errors.new = ['Kata sandi baru wajib diisi.']; return }
      if (!isStrongPassword(newPassword.value)) {
        errors.new = [passwordRulesText()]
        return
      }
      if (newPassword.value !== confirmPassword.value) {
        errors.confirm = ['Kata sandi tidak sama. Ulangi pengetikan Anda.']
        return
      }

      loading.value = true
      try {
        await store.dispatch('auth/changePassword', { newPassword: newPassword.value })
        store.dispatch('ui/notify', {
          text: 'Kata sandi berhasil diganti. Selamat menggunakan Layananku.',
          color: 'success'
        })
        const profile = store.getters['auth/profile']
        router.push(profile?.role === 'super_admin' ? { name: 'admin-dashboard' } : { name: 'dashboard' })
      } catch (e) {
        errorMessage.value = translateAuthError(e)
      } finally {
        loading.value = false
      }
    }

    async function logout () {
      await store.dispatch('auth/logout')
      router.push({ name: 'login' })
    }

    return {
      newPassword, confirmPassword, showNew, showConfirm, loading,
      errorMessage, errors, submit, logout, passwordRulesText
    }
  }
}
</script>
