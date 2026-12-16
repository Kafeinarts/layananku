<template>
  <div>
    <h1 class="text-h5 font-weight-bold mb-1">Pengaturan Masa Aktif</h1>
    <p class="text-body-2 text-medium-emphasis mb-6">
      Atur durasi default, ambang peringatan, dan kontak bantuan yang ditampilkan pada popup
      masa langganan berakhir.
    </p>

    <v-alert v-if="loadError" type="error" variant="tonal" class="mb-4" density="compact">
      {{ loadError }}
      <template #append>
        <v-btn size="x-small" variant="text" @click="load">Coba lagi</v-btn>
      </template>
    </v-alert>

    <v-card rounded="lg" border max-width="680" :loading="loading">
      <v-card-text class="pa-6">
        <v-alert v-if="errorMessage" type="error" variant="tonal" density="compact" class="mb-4" role="alert">
          {{ errorMessage }}
        </v-alert>
        <v-alert v-if="saved" type="success" variant="tonal" density="compact" class="mb-4">
          Pengaturan berhasil disimpan.
        </v-alert>

        <v-form @submit.prevent="submit" novalidate>
          <div class="text-subtitle-2 font-weight-bold mb-3">Durasi & Peringatan</div>

          <v-row dense>
            <v-col cols="12" sm="6">
              <v-text-field
                v-model.number="form.default_subscription_days"
                label="Durasi default (hari)"
                type="number"
                min="1"
                :rules="[v => v > 0 || 'Harus lebih dari 0.']"
                :error-messages="errors.defaultDays"
                hint="Durasi otomatis saat membuat user baru."
                persistent-hint
                prepend-inner-icon="mdi-calendar-clock"
                variant="outlined"
                density="comfortable"
              />
            </v-col>
            <v-col cols="12" sm="6">
              <v-text-field
                v-model.number="form.expiry_warning_days"
                label="Ambang peringatan (hari)"
                type="number"
                min="0"
                :rules="[v => v >= 0 || 'Harus 0 atau lebih.']"
                :error-messages="errors.warningDays"
                hint="Tampilkan peringatan X hari sebelum kedaluwarsa."
                persistent-hint
                prepend-inner-icon="mdi-bell-alert-outline"
                variant="outlined"
                density="comfortable"
              />
            </v-col>
          </v-row>

          <v-divider class="my-4" />
          <div class="text-subtitle-2 font-weight-bold mb-3">Kontak Bantuan Admin Utama</div>
          <p class="text-body-2 text-medium-emphasis mb-3">
            Informasi ini ditampilkan pada popup masa langganan berakhir, dinonaktifkan, dan belum aktif.
            Kosongkan bila tidak ingin menampilkan tombol kontak.
          </p>

          <v-row dense>
            <v-col cols="12" sm="6">
              <v-text-field
                v-model="form.support_name"
                label="Nama kontak bantuan"
                hint="Contoh: Tim Layananku atau nama Admin."
                persistent-hint
                prepend-inner-icon="mdi-account-outline"
                variant="outlined"
                density="comfortable"
              />
            </v-col>
            <v-col cols="12" sm="6">
              <v-text-field
                v-model="form.support_email"
                label="Email bantuan"
                type="email"
                :error-messages="errors.email"
                hint="Akan membuka klien email user saat diklik."
                persistent-hint
                prepend-inner-icon="mdi-email-outline"
                variant="outlined"
                density="comfortable"
              />
            </v-col>
            <v-col cols="12" sm="6">
              <v-text-field
                v-model="form.support_whatsapp"
                label="Nomor WhatsApp bantuan"
                hint="Format internasional. Contoh: 6281234567890"
                persistent-hint
                prepend-inner-icon="mdi-whatsapp"
                variant="outlined"
                density="comfortable"
              />
            </v-col>
            <v-col cols="12">
              <v-textarea
                v-model="form.support_message"
                label="Pesan bantuan tambahan (opsional)"
                hint="Ditampilkan di bawah informasi akun pada popup status."
                persistent-hint
                :rows="2"
                auto-grow
                prepend-inner-icon="mdi-message-text-outline"
                variant="outlined"
                density="comfortable"
              />
            </v-col>
          </v-row>

          <div class="d-flex flex-column flex-sm-row ga-3 mt-4">
            <v-btn
              type="submit"
              color="primary"
              size="large"
              :loading="submitting"
              :disabled="submitting || loading"
              prepend-icon="mdi-content-save-outline"
            >
              Simpan Pengaturan
            </v-btn>
          </div>
        </v-form>
      </v-card-text>
    </v-card>
  </div>
</template>

<script>
import { onMounted, reactive, ref } from 'vue'
import { useStore } from 'vuex'
import { getAppSettings, updateAppSettings } from '@/services/adminUserService'
import { isEmail } from '@/utils/validation'

export default {
  name: 'SubscriptionSettingsView',
  setup () {
    const store = useStore()
    const loading = ref(true)
    const loadError = ref('')
    const submitting = ref(false)
    const errorMessage = ref('')
    const saved = ref(false)
    const errors = reactive({ defaultDays: [], warningDays: [], email: [] })

    const form = reactive({
      default_subscription_days: 30,
      expiry_warning_days: 7,
      support_name: '',
      support_email: '',
      support_whatsapp: '',
      support_message: ''
    })

    async function load () {
      loading.value = true
      loadError.value = ''
      try {
        const data = await getAppSettings()
        if (data) {
          form.default_subscription_days = data.default_subscription_days ?? 30
          form.expiry_warning_days = data.expiry_warning_days ?? 7
          form.support_name = data.support_name ?? ''
          form.support_email = data.support_email ?? ''
          form.support_whatsapp = data.support_whatsapp ?? ''
          form.support_message = data.support_message ?? ''
        }
      } catch (e) {
        loadError.value = e.message
      } finally {
        loading.value = false
      }
    }

    function validate () {
      errors.defaultDays = []
      errors.warningDays = []
      errors.email = []
      let ok = true
      if (!Number.isInteger(form.default_subscription_days) || form.default_subscription_days < 1) {
        errors.defaultDays = ['Harus bilangan bulat lebih dari 0.']
        ok = false
      }
      if (!Number.isInteger(form.expiry_warning_days) || form.expiry_warning_days < 0) {
        errors.warningDays = ['Harus 0 atau lebih.']
        ok = false
      }
      if (form.support_email && !isEmail(form.support_email)) {
        errors.email = ['Format email tidak valid.']
        ok = false
      }
      return ok
    }

    async function submit () {
      if (!validate()) return
      submitting.value = true
      errorMessage.value = ''
      saved.value = false
      try {
        await updateAppSettings({
          default_subscription_days: form.default_subscription_days,
          expiry_warning_days: form.expiry_warning_days,
          support_name: form.support_name.trim() || null,
          support_email: form.support_email.trim() || null,
          support_whatsapp: form.support_whatsapp.trim() || null,
          support_message: form.support_message.trim() || null
        })
        await store.dispatch('auth/refreshAppSettings')
        saved.value = true
        store.dispatch('ui/notify', { text: 'Pengaturan masa aktif berhasil disimpan.', color: 'success' })
      } catch (e) {
        errorMessage.value = e.message
      } finally {
        submitting.value = false
      }
    }

    onMounted(load)

    return { loading, loadError, submitting, errorMessage, saved, errors, form, load, submit }
  }
}
</script>
