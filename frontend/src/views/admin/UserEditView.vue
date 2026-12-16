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

    <div class="d-flex flex-wrap align-center mb-1">
      <h1 class="text-h5 font-weight-bold">
        Edit User<span v-if="user"> — {{ user.full_name }}</span>
      </h1>
      <v-spacer />
      <user-status-chip v-if="user" :status="user.subscriptionStatus" />
    </div>
    <p class="text-body-2 text-medium-emphasis mb-6">
      Ubah data akun, masa langganan, dan status user.
    </p>

    <v-alert v-if="loading" type="info" variant="tonal" density="compact" class="mb-4">
      Memuat data user…
    </v-alert>
    <v-alert v-else-if="errorMessage && !user" type="error" variant="tonal" density="compact" class="mb-4">
      {{ errorMessage }}
    </v-alert>

    <template v-if="user">
      <v-card rounded="lg" border max-width="860" class="mb-4">
        <v-card-text class="pa-6">
          <user-form
            mode="edit"
            :submitting="submitting"
            :error-message="errorMessage"
            :initial="formInitial"
            :target-user-id="user.id"
            @submit="submit"
            @cancel="cancel"
          />
        </v-card-text>
      </v-card>

      <v-card rounded="lg" border max-width="860" class="mb-4">
        <v-card-item>
          <v-card-title class="text-subtitle-1 font-weight-bold">Tindakan Cepat</v-card-title>
          <v-card-subtitle>Aksi administratif untuk user ini</v-card-subtitle>
        </v-card-item>
        <v-card-text class="d-flex flex-wrap ga-3">
          <v-btn
            v-for="d in QUICK_DURATIONS"
            :key="d.days"
            variant="tonal"
            size="small"
            :loading="extending === d.days"
            :disabled="isSelf || user.role === 'super_admin'"
            @click="extend(d.days)"
          >
            Perpanjang {{ d.label }}
          </v-btn>
          <v-btn
            variant="tonal"
            color="warning"
            size="small"
            prepend-icon="mdi-lock-reset"
            :disabled="isSelf || user.role === 'super_admin'"
            @click="resetPassword"
          >
            Reset Kata Sandi
          </v-btn>
          <v-btn
            :color="user.account_status === 'active' ? 'error' : 'success'"
            variant="tonal"
            size="small"
            :prepend-icon="user.account_status === 'active' ? 'mdi-account-off-outline' : 'mdi-account-check-outline'"
            :disabled="isSelf || user.role === 'super_admin'"
            @click="toggleStatus"
          >
            {{ user.account_status === 'active' ? 'Nonaktifkan Akun' : 'Aktifkan Kembali' }}
          </v-btn>
        </v-card-text>
      </v-card>

      <v-alert v-if="isSelf" type="info" variant="tonal" density="compact" max-width="860">
        Ini adalah akun Anda sendiri. Untuk keamanan sistem, akun Admin Utama tidak dapat
        dinonaktifkan, direset kata sandinya, atau diakhiri melalui halaman ini.
      </v-alert>
    </template>

    <temporary-password-dialog
      v-model="passwordDialog"
      :email="user?.email || ''"
      :temp-password="tempPasswordValue"
      title="Kata Sandi Baru"
    />

    <v-dialog v-model="confirmDialog" max-width="440">
      <v-card v-if="confirmPayload" rounded="lg">
        <v-card-item>
          <template #prepend>
            <v-avatar :color="confirmPayload.color" variant="tonal" size="44">
              <v-icon :icon="confirmPayload.icon" size="24" />
            </v-avatar>
          </template>
          <v-card-title class="text-h6">{{ confirmPayload.title }}</v-card-title>
        </v-card-item>
        <v-card-text class="text-body-2">{{ confirmPayload.body }}</v-card-text>
        <v-card-actions class="px-4 pb-4">
          <v-spacer />
          <v-btn variant="text" :disabled="confirmBusy" @click="confirmDialog = false">Batal</v-btn>
          <v-btn
            :color="confirmPayload.color"
            variant="flat"
            :loading="confirmBusy"
            @click="confirmPayload.action"
          >
            {{ confirmPayload.buttonLabel }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useStore } from 'vuex'
import UserForm from '@/components/admin/UserForm.vue'
import UserStatusChip from '@/components/admin/UserStatusChip.vue'
import TemporaryPasswordDialog from '@/components/admin/TemporaryPasswordDialog.vue'
import { listUsers, manageUser, resetUserPassword } from '@/services/adminUserService'
import { evaluateSubscription, QUICK_DURATIONS } from '@/utils/subscriptionStatus'
import { toDateTimeInputValue, jakartaInputToUtcISO } from '@/utils/dateTime'

export default {
  name: 'UserEditView',
  components: { UserForm, UserStatusChip, TemporaryPasswordDialog },
  setup () {
    const route = useRoute()
    const router = useRouter()
    const store = useStore()

    const user = ref(null)
    const loading = ref(true)
    const errorMessage = ref('')
    const submitting = ref(false)
    const extending = ref(null)
    const passwordDialog = ref(false)
    const tempPasswordValue = ref('')

    const isSelf = computed(() => user.value?.id === store.getters['auth/profile']?.id)
    const formInitial = computed(() => user.value
      ? {
          fullName: user.value.full_name,
          email: user.value.email,
          phone: user.value.phone || '',
          startInput: toDateTimeInputValue(user.value.subscription_start_at).slice(0, 10),
          endInput: toDateTimeInputValue(user.value.subscription_end_at).slice(0, 10),
          internalNotes: user.value.internal_notes || '',
          avatarUrl: user.value.avatar_url || '',
          avatarPublicId: user.value.avatar_public_id || ''
        }
      : {})

    async function load () {
      loading.value = true
      errorMessage.value = ''
      try {
        const settings = await store.dispatch('auth/refreshAppSettings')
        const all = await listUsers('all', settings?.expiry_warning_days ?? 7)
        const found = all.find(u => u.id === route.params.id)
        if (!found) {
          errorMessage.value = 'User tidak ditemukan.'
          return
        }
        user.value = found
      } catch (e) {
        errorMessage.value = e.message
      } finally {
        loading.value = false
      }
    }

    async function submit (payload) {
      submitting.value = true
      errorMessage.value = ''
      try {
        const result = await manageUser({
          userId: user.value.id,
          fullName: payload.fullName,
          phone: payload.phone,
          subscriptionStartAt: jakartaInputToUtcISO(`${payload.startInput}T00:00`),
          subscriptionEndAt: jakartaInputToUtcISO(`${payload.endInput}T23:59`),
          internalNotes: payload.internalNotes,
          avatarUrl: payload.avatarUrl,
          avatarPublicId: payload.avatarPublicId
        })
        user.value = {
          ...result.profile,
          subscriptionStatus: evaluateSubscription(result.profile, new Date(), store.getters['auth/appSettings']?.expiry_warning_days ?? 7)
        }
        if (isSelf.value) {
          store.commit('auth/SET_PROFILE', result.profile)
        }
        store.dispatch('ui/notify', {
          text: `Perubahan akun ${user.value.full_name} berhasil disimpan.`,
          color: 'success'
        })
      } catch (e) {
        errorMessage.value = e.message
      } finally {
        submitting.value = false
      }
    }

    async function extend (days) {
      extending.value = days
      try {
        const result = await manageUser({ userId: user.value.id, extendDays: days })
        user.value = {
          ...result.profile,
          subscriptionStatus: evaluateSubscription(result.profile, new Date(), 7)
        }
        store.dispatch('ui/notify', {
          text: `Langganan ${user.value.full_name} diperpanjang.`,
          color: 'success'
        })
      } catch (e) {
        store.dispatch('ui/notify', { text: e.message, color: 'error' })
      } finally {
        extending.value = null
      }
    }

    async function resetPassword () {
      try {
        const result = await resetUserPassword(user.value.id)
        tempPasswordValue.value = result.tempPassword
        passwordDialog.value = true
      } catch (e) {
        store.dispatch('ui/notify', { text: e.message, color: 'error' })
      }
    }

    async function toggleStatus () {
      const suspending = user.value.account_status === 'active'
      const first = user.value.full_name.split(' ')[0]
      confirmPayload.value = {
        title: suspending ? 'Nonaktifkan Akun' : 'Aktifkan Kembali Akun',
        icon: suspending ? 'mdi-account-off-outline' : 'mdi-account-check-outline',
        color: suspending ? 'error' : 'success',
        body: suspending
          ? `Nonaktifkan akun ${first}? ${first} tidak akan dapat masuk ke Layananku sampai akun diaktifkan kembali. Data akun tidak akan dihapus.`
          : `Aktifkan kembali akun ${user.value.full_name}? User dapat langsung masuk bila masa langganannya masih berlaku.`,
        buttonLabel: suspending ? 'Nonaktifkan' : 'Aktifkan',
        action: () => doToggleStatus(suspending)
      }
      confirmDialog.value = true
    }

    const confirmDialog = ref(false)
    const confirmPayload = ref(null)
    const confirmBusy = ref(false)

    async function doToggleStatus (suspending) {
      confirmBusy.value = true
      try {
        const result = await manageUser({
          userId: user.value.id,
          accountStatus: suspending ? 'suspended' : 'active'
        })
        user.value = { ...result.profile, subscriptionStatus: evaluateSubscription(result.profile, new Date(), 7) }
        store.dispatch('ui/notify', {
          text: suspending
            ? `Akun ${user.value.full_name.split(' ')[0]} dinonaktifkan.`
            : `Akun ${user.value.full_name} diaktifkan kembali.`,
          color: 'success'
        })
        confirmDialog.value = false
      } catch (e) {
        store.dispatch('ui/notify', { text: e.message, color: 'error' })
      } finally {
        confirmBusy.value = false
      }
    }

    function cancel () {
      router.push({ name: 'admin-users' })
    }

    onMounted(load)

    return {
      user, loading, errorMessage, submitting, formInitial, isSelf,
      QUICK_DURATIONS, submit, extend, resetPassword, toggleStatus, cancel,
      passwordDialog, tempPasswordValue
    }
  }
}
</script>
