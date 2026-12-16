<template>
  <div>
    <v-btn
      variant="text"
      size="small"
      class="mb-2 px-0"
      prepend-icon="mdi-arrow-left"
      :to="{ name: 'admin-users' }"
    >
      Kembali ke daftar user
    </v-btn>

    <h1 class="text-h5 font-weight-bold mb-1">Tambah User</h1>
    <p class="text-body-2 text-medium-emphasis mb-6">
      Buat akun baru untuk user. Tidak ada registrasi publik — hanya Admin Utama yang dapat membuat akun.
    </p>

    <v-card rounded="lg" border max-width="860">
      <v-card-text class="pa-6">
        <user-form
          mode="create"
          :submitting="submitting"
          :error-message="errorMessage"
          :initial="initial"
          @submit="submit"
          @cancel="cancel"
        />
      </v-card-text>
    </v-card>

    <temporary-password-dialog
      v-model="passwordDialog"
      :email="createdEmail"
      :temp-password="createdTempPassword"
    />
  </div>
</template>

<script>
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from 'vuex'
import UserForm from '@/components/admin/UserForm.vue'
import TemporaryPasswordDialog from '@/components/admin/TemporaryPasswordDialog.vue'
import { createAdminUser } from '@/services/adminUserService'
import { jakartaInputToUtcISO } from '@/utils/dateTime'

export default {
  name: 'UserCreateView',
  components: { UserForm, TemporaryPasswordDialog },
  setup () {
    const router = useRouter()
    const store = useStore()

    const submitting = ref(false)
    const errorMessage = ref('')
    const initial = ref({})

    const passwordDialog = ref(false)
    const createdEmail = ref('')
    const createdTempPassword = ref('')

    onMounted(async () => {
      const settings = await store.dispatch('auth/refreshAppSettings').catch(() => null)
      const days = settings?.default_subscription_days || 30
      const start = new Date()
      const end = new Date(start.getTime() + days * 86400000)
      const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      initial.value = {
        startInput: iso(start),
        endInput: iso(end),
        accountStatus: 'active'
      }
    })

    async function submit (payload) {
      submitting.value = true
      errorMessage.value = ''
      try {
        const result = await createAdminUser({
          fullName: payload.fullName,
          email: payload.email,
          phone: payload.phone,
          tempPassword: payload.tempPassword,
          generatePassword: payload.generatePassword,
          subscriptionStartAt: jakartaInputToUtcISO(`${payload.startInput}T00:00`),
          subscriptionEndAt: jakartaInputToUtcISO(`${payload.endInput}T23:59`),
          internalNotes: payload.internalNotes,
          avatarUrl: payload.avatarUrl,
          avatarPublicId: payload.avatarPublicId
        })
        createdEmail.value = result.email
        createdTempPassword.value = result.tempPassword
        store.dispatch('ui/notify', {
          text: `Akun ${result.email} berhasil dibuat.`,
          color: 'success'
        })
        // Tampilkan dialog password dulu; setelah ditutup, kembali ke daftar.
        passwordDialog.value = true
        const stop = watch(passwordDialog, v => {
          if (!v) {
            stop()
            router.push({ name: 'admin-users' })
          }
        })
      } catch (e) {
        errorMessage.value = e.message
      } finally {
        submitting.value = false
      }
    }

    function cancel () {
      router.push({ name: 'admin-users' })
    }

    return {
      submitting, errorMessage, initial, submit, cancel,
      passwordDialog, createdEmail, createdTempPassword
    }
  }
}
</script>
