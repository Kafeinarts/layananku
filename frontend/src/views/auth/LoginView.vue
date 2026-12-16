<template>
  <v-container fluid class="fill-height login-bg pa-0">
    <v-row class="fill-height ma-0">
      <!-- Panel brand (desktop) -->
      <v-col cols="12" md="6" lg="7" class="d-none d-md-flex align-center justify-center brand-panel">
        <div class="brand-content text-center">
          <v-avatar color="white" size="88" class="mb-6 elevation-4">
            <v-icon icon="mdi-handshake-outline" size="46" color="primary" />
          </v-avatar>
          <h1 class="text-h3 font-weight-bold text-white mb-3">Layananku</h1>
          <p class="text-body-1 text-white" style="opacity:.85; max-width: 420px;">
            Aplikasi layanan pelanggan all-in-one: tiket support, POS, katalog produk &amp; jasa,
            kalender event, dan laporan — dalam satu tempat.
          </p>
        </div>
      </v-col>

      <!-- Panel formulir -->
      <v-col cols="12" md="6" lg="5" class="d-flex align-center justify-center">
        <v-card width="100%" max-width="440" class="mx-4 mx-sm-0" rounded="xl" elevation="6">
          <v-card-text class="px-6 py-8 px-sm-10">
            <div class="text-center mb-8">
              <v-avatar color="primary" size="56" class="mb-4 d-md-none">
                <v-icon icon="mdi-handshake-outline" size="30" />
              </v-avatar>
              <h2 class="text-h5 font-weight-bold mb-2">Selamat datang di Layananku</h2>
              <p class="text-body-2 text-medium-emphasis">
                Masuk menggunakan akun yang telah dibuat oleh Admin Utama.
              </p>
            </div>

            <v-form ref="formRef" @submit.prevent="submit" novalidate>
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

              <v-text-field
                v-model="email"
                label="Email"
                type="email"
                inputmode="email"
                autocomplete="username"
                :rules="[rules.required('Email'), rules.email]"
                :error-messages="fieldErrors.email"
                prepend-inner-icon="mdi-email-outline"
                variant="outlined"
                density="comfortable"
                class="mb-2"
                required
              />

              <v-text-field
                v-model="password"
                label="Kata Sandi"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                :rules="[rules.required('Kata sandi')]"
                :error-messages="fieldErrors.password"
                :append-inner-icon="showPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                prepend-inner-icon="mdi-lock-outline"
                variant="outlined"
                density="comfortable"
                class="mb-2"
                @click:append-inner="showPassword = !showPassword"
                @update:focused="onPasswordBlur"
                required
              />

              <div class="d-flex align-center justify-space-between mb-4">
                <v-checkbox
                  v-model="remember"
                  label="Ingat saya"
                  density="compact"
                  hide-details
                />
              </div>

              <v-btn
                type="submit"
                block
                size="large"
                color="primary"
                :loading="loading"
                :disabled="loading"
              >
                Masuk
              </v-btn>
            </v-form>

            <v-divider class="my-6" />

            <div class="text-center text-body-2 text-medium-emphasis">
              Belum memiliki akun? Hubungi Admin Utama untuk dibuatkan akun.
            </div>
            <div class="text-center text-caption text-medium-emphasis mt-1">
              Lupa kata sandi? Silakan hubungi Admin Utama untuk melakukan reset.
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script>
import { reactive, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useStore } from 'vuex'
import { isEmail } from '@/utils/validation'
import { translateAuthError } from '@/utils/validation'

export default {
  name: 'LoginView',
  setup () {
    const router = useRouter()
    const route = useRoute()
    const store = useStore()

    const email = ref('')
    const password = ref('')
    const showPassword = ref(false)
    const remember = ref(false)
    const loading = ref(false)
    const formRef = ref(null)
    const errorMessage = ref('')
    const fieldErrors = reactive({ email: [], password: [] })

    const rules = {
      required: name => v => !!String(v || '').trim() || `${name} wajib diisi.`,
      email: v => isEmail(v) || 'Format email tidak valid.'
    }

    function onPasswordBlur (focused) {
      if (!focused && password.value && !fieldErrors.password.length) {
        if (!password.value) fieldErrors.password = ['Kata sandi wajib diisi.']
      }
    }

    async function submit () {
      errorMessage.value = ''
      fieldErrors.email = []
      fieldErrors.password = []

      const emailValue = email.value.trim().toLowerCase()
      if (!emailValue) { fieldErrors.email = ['Email wajib diisi.']; return }
      if (!isEmail(emailValue)) { fieldErrors.email = ['Format email tidak valid.']; return }
      if (!password.value) { fieldErrors.password = ['Kata sandi wajib diisi.']; return }

      loading.value = true
      try {
        const result = await store.dispatch('auth/performLogin', {
          email: emailValue,
          password: password.value
        })

        if (!result.ok) {
          if (result.kind === 'no_profile') {
            errorMessage.value = result.message
          } else if (result.kind === 'invalid_credentials') {
            errorMessage.value = result.message
          } else {
            // suspended / not_started / expired → dialog ditampilkan
            // otomatis oleh AccountStatusDialog; beri pesan ringkas juga.
            errorMessage.value = 'Anda tidak dapat masuk saat ini. Perhatikan informasi yang ditampilkan.'
          }
          return
        }

        const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : null
        if (result.profile.must_change_password) {
          router.push({ name: 'change-password' })
        } else if (redirect && redirect.startsWith('/') && !redirect.startsWith('//')) {
          router.push(redirect)
        } else if (result.profile.role === 'super_admin') {
          router.push({ name: 'admin-dashboard' })
        } else {
          router.push({ name: 'dashboard' })
        }
      } catch (e) {
        errorMessage.value = translateAuthError(e)
      } finally {
        loading.value = false
      }
    }

    return {
      email, password, showPassword, remember, loading, formRef,
      errorMessage, fieldErrors, rules, submit, onPasswordBlur
    }
  }
}
</script>

<style scoped>
.login-bg {
  background: #f5f5f5;
}
.brand-panel {
  background: linear-gradient(135deg, #1565C0 0%, #0D47A1 100%);
  min-height: 100%;
}
.brand-content {
  padding: 32px;
}
</style>
