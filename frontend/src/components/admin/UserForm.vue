<template>
  <v-form @submit.prevent="submit" novalidate>
    <v-alert v-if="errorMessage" type="error" variant="tonal" density="compact" class="mb-4" role="alert">
      {{ errorMessage }}
    </v-alert>

    <v-row dense>
      <!-- Avatar -->
      <v-col cols="12" class="d-flex align-center mb-4">
        <v-avatar size="72" color="primary" variant="tonal" class="mr-4">
          <v-img v-if="avatarPreview" :src="avatarPreview" cover :alt="`Foto profil ${fullName || 'user'}`" />
          <span v-else class="text-h6">{{ initials }}</span>
        </v-avatar>
        <div>
          <v-btn
            variant="tonal"
            color="primary"
            size="small"
            prepend-icon="mdi-camera-outline"
            :loading="uploading"
            :disabled="submitting || uploading"
            @click="pickAvatar"
          >
            {{ avatarUrl ? 'Ganti Foto' : 'Unggah Foto' }}
          </v-btn>
          <div class="text-caption text-medium-emphasis mt-1">
            JPG, PNG, atau WebP. Maksimal 2 MB. Opsional.
          </div>
          <div v-if="avatarError" class="text-caption text-error mt-1" role="alert">
            {{ avatarError }}
          </div>
          <v-btn
            v-if="avatarUrl"
            variant="text"
            size="x-small"
            class="mt-1"
            :disabled="submitting || uploading"
            @click="removeAvatar"
          >
            Hapus foto
          </v-btn>
        </div>
        <input
          ref="fileInput"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          class="d-none"
          @change="onAvatarPicked"
        >
      </v-col>

      <v-col cols="12" sm="6">
        <v-text-field
          v-model="fullName"
          label="Nama lengkap"
          :error-messages="errors.fullName"
          :rules="[v => !!String(v||'').trim() || 'Nama lengkap wajib diisi.']"
          prepend-inner-icon="mdi-account-outline"
          variant="outlined"
          density="comfortable"
          required
        />
      </v-col>

      <v-col cols="12" sm="6">
        <v-text-field
          v-model="email"
          label="Email login"
          type="email"
          :error-messages="errors.email"
          :disabled="mode === 'edit'"
          :hint="mode === 'edit' ? 'Email login tidak dapat diubah.' : 'Digunakan untuk masuk ke aplikasi.'"
          persistent-hint
          prepend-inner-icon="mdi-email-outline"
          variant="outlined"
          density="comfortable"
          required
        />
      </v-col>

      <v-col cols="12" sm="6">
        <v-text-field
          v-model="phone"
          label="Nomor telepon (opsional)"
          :error-messages="errors.phone"
          :rules="[v => !v || /^\\+?[0-9\\s-]{6,20}$/.test(v) || 'Format nomor telepon tidak valid.']"
          prepend-inner-icon="mdi-phone-outline"
          variant="outlined"
          density="comfortable"
        />
      </v-col>

      <v-col v-if="mode === 'create'" cols="12" sm="6">
        <v-text-field
          v-model="tempPassword"
          label="Kata sandi sementara"
          :type="showPassword ? 'text' : 'password'"
          :error-messages="errors.tempPassword"
          :append-inner-icon="showPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
          :hint="tempPassword ? passwordRulesText() : 'Kosongkan agar sistem membuat kata sandi sementara otomatis.'"
          persistent-hint
          prepend-inner-icon="mdi-lock-outline"
          variant="outlined"
          density="comfortable"
          @click:append-inner="showPassword = !showPassword"
        />
        <v-btn
          variant="text"
          size="x-small"
          prepend-icon="mdi-dice-5-outline"
          class="mt-1"
          @click="generate"
        >
          Buat kata sandi kuat otomatis
        </v-btn>
      </v-col>

      <v-col cols="12">
        <subscription-period-field
          :start-input="startInput"
          :end-input="endInput"
          :errors="{ start: errors.start, end: errors.end }"
          @update:start-input="v => (startInput = v)"
          @update:end-input="v => (endInput = v)"
        />
      </v-col>

      <v-col cols="12" v-if="mode === 'create'">
        <v-select
          v-model="accountStatus"
          :items="statusOptions"
          label="Status awal akun"
          hint="Pilih Aktif agar user dapat langsung masuk setelah mengganti kata sandi."
          persistent-hint
          prepend-inner-icon="mdi-account-check-outline"
          variant="outlined"
          density="comfortable"
        />
      </v-col>

      <v-col cols="12">
        <v-textarea
          v-model="internalNotes"
          label="Catatan internal (opsional)"
          hint="Hanya terlihat oleh Admin Utama. Jangan menuliskan kata sandi di sini."
          :rows="2"
          auto-grow
          prepend-inner-icon="mdi-notebook-outline"
          variant="outlined"
          density="comfortable"
        />
      </v-col>
    </v-row>

    <div class="d-flex flex-column flex-sm-row ga-3 mt-2">
      <v-btn
        type="submit"
        color="primary"
        size="large"
        :loading="submitting"
        :disabled="submitting || uploading"
        :prepend-icon="mode === 'create' ? 'mdi-account-plus-outline' : 'mdi-content-save-outline'"
      >
        {{ mode === 'create' ? 'Buat User' : 'Simpan Perubahan' }}
      </v-btn>
      <v-btn variant="text" size="large" :disabled="submitting" @click="emit('cancel')">
        Batal
      </v-btn>
    </div>
  </v-form>
</template>

<script>
import { ref, reactive, computed, watch } from 'vue'
import SubscriptionPeriodField from './SubscriptionPeriodField.vue'
import { isEmail, isPhone, isStrongPassword, passwordRulesText } from '@/utils/validation'
import { uploadAvatar } from '@/services/cloudinaryService'
import store from '@/store'

const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const LOWER = 'abcdefghijkmnopqrstuvwxyz'
const DIGIT = '23456789'
const SYMBOL = '!@#$%&*'

function randomPassword () {
  const pick = (set, n) => Array.from({ length: n }, () => set[Math.floor(Math.random() * set.length)]).join('')
  const all = [pick(UPPER, 3), pick(LOWER, 4), pick(DIGIT, 3), pick(SYMBOL, 1)].join('').split('')
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  return all.join('')
}

export default {
  name: 'UserForm',
  components: { SubscriptionPeriodField },
  props: {
    mode: { type: String, default: 'create' },
    initial: { type: Object, default: () => ({}) },
    submitting: { type: Boolean, default: false },
    errorMessage: { type: String, default: '' },
    /** User yang sedang diedit — untuk unggah avatar ke folder user itu. */
    targetUserId: { type: String, default: '' }
  },
  emits: ['submit', 'cancel'],
  setup (props, { emit }) {
    const fullName = ref(props.initial.fullName || '')
    const email = ref(props.initial.email || '')
    const phone = ref(props.initial.phone || '')
    const tempPassword = ref('')
    const showPassword = ref(false)
    const startInput = ref(props.initial.startInput || '')
    const endInput = ref(props.initial.endInput || '')
    const accountStatus = ref(props.initial.accountStatus || 'active')
    const internalNotes = ref(props.initial.internalNotes || '')
    const avatarUrl = ref(props.initial.avatarUrl || '')
    const avatarPreview = ref(props.initial.avatarUrl || '')
    const avatarPublicId = ref(props.initial.avatarPublicId || '')
    const uploading = ref(false)
    const avatarError = ref('')
    const fileInput = ref(null)

    const errors = reactive({
      fullName: [], email: [], phone: [], tempPassword: [], start: [], end: []
    })

    const statusOptions = [
      { title: 'Aktif — dapat langsung masuk', value: 'active' },
      { title: 'Dinonaktifkan — tidak dapat masuk', value: 'suspended' }
    ]

    const initials = computed(() => {
      const parts = fullName.value.trim().split(/\s+/).slice(0, 2)
      return parts.map(p => p[0]?.toUpperCase() || '').join('') || '?'
    })

    function pickAvatar () { fileInput.value?.click() }

    async function onAvatarPicked (e) {
      const file = e.target.files?.[0]
      if (!file) return
      avatarError.value = ''
      const objectUrl = URL.createObjectURL(file)
      // Pratinjau lokal dulu
      avatarPreview.value = objectUrl
      // Unggah signed langsung
      uploading.value = true
      try {
        const result = await uploadAvatar(file, { adminTargetUserId: props.targetUserId || undefined })
        avatarUrl.value = result.url
        avatarPublicId.value = result.publicId
        avatarPreview.value = result.url
      } catch (err) {
        avatarPreview.value = avatarUrl.value
        avatarError.value = err.message
        store.dispatch('ui/notify', { text: err.message, color: 'error' })
      } finally {
        URL.revokeObjectURL(objectUrl)
        uploading.value = false
        e.target.value = ''
      }
    }

    function removeAvatar () {
      avatarError.value = ''
      avatarUrl.value = ''
      avatarPreview.value = ''
      avatarPublicId.value = ''
    }

    function generate () {
      tempPassword.value = randomPassword()
      showPassword.value = true
    }

    function validate () {
      errors.fullName = []
      errors.email = []
      errors.phone = []
      errors.tempPassword = []
      errors.start = []
      errors.end = []
      let ok = true

      if (!fullName.value.trim() || fullName.value.trim().length < 2) {
        errors.fullName = ['Nama lengkap minimal 2 karakter.']
        ok = false
      }
      if (props.mode === 'create') {
        if (!isEmail(email.value)) { errors.email = ['Format email tidak valid.']; ok = false }
        if (tempPassword.value && !isStrongPassword(tempPassword.value)) {
          errors.tempPassword = [passwordRulesText()]
          ok = false
        }
      }
      if (!isPhone(phone.value)) { errors.phone = ['Format nomor telepon tidak valid.']; ok = false }
      if (!startInput.value) { errors.start = ['Tanggal mulai wajib diisi.']; ok = false }
      if (!endInput.value) { errors.end = ['Tanggal berakhir wajib diisi.']; ok = false }
      if (startInput.value && endInput.value && endInput.value <= startInput.value) {
        errors.end = ['Tanggal berakhir harus setelah tanggal mulai.']
        ok = false
      }
      return ok
    }

    function submit () {
      if (!validate()) return
      emit('submit', {
        fullName: fullName.value.trim(),
        email: email.value.trim().toLowerCase(),
        phone: phone.value.trim() || null,
        tempPassword: tempPassword.value || null,
        generatePassword: !tempPassword.value,
        startInput: startInput.value,
        endInput: endInput.value,
        accountStatus: accountStatus.value,
        internalNotes: internalNotes.value.trim() || null,
        avatarUrl: avatarUrl.value || null,
        avatarPublicId: avatarPublicId.value || null
      })
    }

    // Terapkan nilai awal saat berubah (edit)
    watch(() => props.initial, v => {
      if (!v) return
      if (v.fullName !== undefined) fullName.value = v.fullName
      if (v.email !== undefined) email.value = v.email
      if (v.phone !== undefined) phone.value = v.phone || ''
      if (v.startInput) startInput.value = v.startInput
      if (v.endInput) endInput.value = v.endInput
      if (v.internalNotes !== undefined) internalNotes.value = v.internalNotes || ''
      if (v.avatarUrl !== undefined) { avatarUrl.value = v.avatarUrl || ''; avatarPreview.value = v.avatarUrl || '' }
      if (v.avatarPublicId !== undefined) avatarPublicId.value = v.avatarPublicId || ''
    }, { immediate: false })

    return {
      fullName, email, phone, tempPassword, showPassword, startInput, endInput,
      accountStatus, internalNotes, avatarUrl, avatarPreview, avatarPublicId,
      uploading, avatarError, fileInput, errors, statusOptions, initials,
      pickAvatar, onAvatarPicked, removeAvatar, generate, submit, passwordRulesText, emit
    }
  }
}
</script>
