# 🖥️ Frontend — Layananku

> Folder `frontend/` berisi aplikasi Vue 3 — semua yang berjalan di browser: halaman, komponen, state management, dan service layer untuk berkomunikasi dengan backend Supabase.

[![Vue 3](https://img.shields.io/badge/Vue.js-3-42b883?logo=vuedotjs&logoColor=white)](https://vuejs.org)
[![Vuetify 3](https://img.shields.io/badge/Vuetify-3-1867C0?logo=vuetify&logoColor=white)](https://vuetifyjs.com)
[![Vuex 4](https://img.shields.io/badge/Vuex-4-35495E)](https://vuex.vuejs.org)
[![Supabase](https://img.shields.io/badge/Auth-Supabase-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com)

---

## 📑 Daftar Isi

- [Tech Stack](#-tech-stack)
- [Struktur Folder](#-struktur-folder)
- [Service Layer](#-service-layer)
- [State Management](#-state-management)
- [Routing & Guards](#-routing--guards)
- [Halaman Aplikasi](#-halaman-aplikasi)
- [Auth & Subscription Enforcement](#-auth--subscription-enforcement)
- [Environment Variables](#-environment-variables)
- [Menjalankan & Build](#-menjalankan--build)
- [Deployment](#-deployment)

---

## 🛠️ Tech Stack

| Teknologi | Kegunaan |
|---|---|
| **Vue 3** | Framework UI (Options API) |
| **Vue CLI 5** | Build tooling (webpack) |
| **Vuetify 3** | Material Design components + MDI icons |
| **Vue Router 4** | Routing (hash mode) |
| **Vuex 4** | State management |
| **@supabase/supabase-js** | Client Supabase (auth, database, edge functions) |
| **Axios** | HTTP client (upload Cloudinary) + interceptor token |
| **XLSX (SheetJS)** | Export data ke Excel |
| **Workbox (PWA)** | Service worker, offline support |
| **Sass/SCSS** | Styling |

---

## 📁 Struktur Folder

```
frontend/
│
├── public/                       # Static assets (favicon, icons, index.html)
│
├── src/
│   ├── main.js                   # Entry point aplikasi
│   ├── App.vue                   # Root component + dialog status akun
│   ├── registerServiceWorker.js  # Registrasi PWA
│   │
│   ├── components/               # Komponen reusable
│   │   ├── admin/                #   Khusus admin
│   │   │   ├── UserForm.vue           # Form user (dipakai create & edit)
│   │   │   ├── UserStatusChip.vue     # Chip status akun berwarna
│   │   │   ├── SubscriptionPeriodField.vue  # Field periode langganan
│   │   │   └── TemporaryPasswordDialog.vue   # Dialog tampilkan password sementara
│   │   └── auth/                #   Khusus auth
│   │       ├── AccountStatusDialog.vue        # Popup suspended/expired/belum mulai
│   │       └── SubscriptionExpiryNotice.vue   # Banner warning mendekati expired
│   │
│   ├── layouts/
│   │   └── AppLayout.vue         # Layout utama (sidebar, appbar, menu admin)
│   │
│   ├── plugins/
│   │   └── vuetify.js            # Konfigurasi Vuetify
│   │
│   ├── router/
│   │   └── index.js              # Routes + guards (auth, role, subscription)
│   │
│   ├── services/                 # Service layer — semua komunikasi ke server
│   │   ├── supabaseClient.js         # Inisialisasi client Supabase
│   │   ├── authService.js            # Login, logout, ganti password, session
│   │   ├── profileService.js          # Ambil & update profil user
│   │   ├── adminUserService.js       # CRUD user & audit log (via Edge Functions)
│   │   ├── cloudinaryService.js      # Upload avatar (Axios + signature)
│   │   └── axiosClient.js            # Instance Axios dengan interceptor JWT
│   │
│   ├── store/                    # Vuex
│   │   ├── index.js               # Registrasi semua modul
│   │   └── modules/
│   │       ├── auth.js                # Sesi login, profil, polling revalidasi
│   │       └── ...                    # Modul bisnis (customers, tickets, dll)
│   │
│   ├── utils/                    # Helper functions
│   │   ├── dateTime.js               # Format tanggal & waktu (id-ID)
│   │   ├── validation.js             # Validasi form (email, password kuat)
│   │   ├── subscriptionStatus.js     # Kalkulasi status langganan
│   │   ├── exportUsers.js            # Export daftar user ke Excel
│   │   └── ...                       # Util lama (format, storage, dll)
│   │
│   └── views/                    # Halaman
│       ├── auth/
│       │   ├── LoginView.vue             # Halaman login
│       │   └── ChangePasswordView.vue     # Wajib saat password sementara
│       ├── admin/                        # Halaman admin (super_admin only)
│       │   ├── AdminDashboardView.vue        # Statistik 6 kartu
│       │   ├── UserListView.vue              # Daftar + filter + export
│       │   ├── UserCreateView.vue            # Buat user baru
│       │   ├── UserEditView.vue              # Edit user
│       │   ├── SubscriptionSettingsView.vue   # Pengaturan masa aktif
│       │   └── AuditLogView.vue              # Riwayat aksi admin
│       └── ...                           # Halaman bisnis (14 menu)
│
├── .env.example                  # Template environment variables
├── .env                          # Aktif — JANGAN commit
├── package.json
├── vue.config.js
└── vercel.json                   # Konfigurasi deploy Vercel
```

---

## 🧩 Service Layer

Semua komunikasi ke server lewat service layer — komponen tidak pernah call API langsung.

| Service | File | Fungsi |
|---|---|---|
| Supabase client | `src/services/supabaseClient.js` | Singleton client dengan anon key |
| Auth | `src/services/authService.js` | `login()`, `logout()`, `changePassword()`, `getSession()` |
| Profile | `src/services/profileService.js` | `getProfile()`, `updateProfile()` |
| Admin user | `src/services/adminUserService.js` | `listUsers()`, `createAdminUser()`, `manageUser()`, `resetUserPassword()`, `getAuditLogs()` |
| Cloudinary | `src/services/cloudinaryService.js` | `uploadAvatar()` — pakai Axios |
| Axios client | `src/services/axiosClient.js` | Instance dengan interceptor JWT otomatis |

---

## 🗃️ State Management

Modul Vuex `auth` (`src/store/modules/auth.js`) menangani:

- **Sesi login** — sinkron dengan Supabase Auth
- **Profil user** — nama, role, avatar, status langganan
- **Polling revalidasi** — cek status langganan berkala, logout otomatis jika expired
- **Getters** — `isAuthenticated`, `isAdmin`, `mustChangePassword`, `status`

---

## 🧭 Routing & Guards

Router (`src/router/index.js`) punya 4 lapis guard:

| Guard | Cek | Efek jika gagal |
|---|---|---|
| `requiresAuth` | Session valid | Redirect ke `/login` |
| `roles` | Role user (`super_admin`) | Redirect ke dashboard + warning |
| `requiresActiveSubscription` | Langganan aktif | Logout + popup |
| `mustChangePassword` | Password sementara belum diganti | Paksa ke `/change-password` |

---

## 📄 Halaman Aplikasi

| Route | Halaman | Akses |
|---|---|---|
| `/login` | Login | Publik |
| `/change-password` | Ganti password wajib | Login |
| `/` | Dashboard | Login + langganan aktif |
| `/customers` — `/kanban`, dll | 12 fitur bisnis | Login + langganan aktif |
| `/admin/dashboard` | Dashboard admin | `super_admin` |
| `/admin/users` | Daftar user + filter + export | `super_admin` |
| `/admin/users/create` | Buat user baru | `super_admin` |
| `/admin/users/:id/edit` | Edit user + perpanjang | `super_admin` |
| `/admin/settings/subscription` | Pengaturan masa aktif | `super_admin` |
| `/admin/audit-logs` | Audit log | `super_admin` |

---

## 🔐 Auth & Subscription Enforcement

Alur login lengkap:

```mermaid
flowchart TD
  L[Login form] --> V{"Email & password valid?"}
  V -->|tidak| ERR[Pesan error]
  V -->|ya| S[Sesi dibuat]
  S --> M{must_change_password?}
  M -->|ya| CP[Force ke /change-password]
  M -->|tidak| ST{Status akun}
  ST -->|suspended| D1[Popup: akun dinonaktifkan]
  ST -->|belum mulai| D2[Popup: belum berlaku]
  ST -->|expired| D3[Popup: kedaluwarsa]
  ST -->|aktif| R{Role?}
  R -->|super_admin| AD["Halaman /admin/dashboard"]
  R -->|user| DA["Halaman /dashboard"]
  DA --> W{"Langganan kurang dari 7 hari expired?"}
  W -->|ya| NB[Tampilkan banner warning]
```

---

## 🔑 Environment Variables

Copy `.env.example` ke `.env` dan isi:

| Variable | Fungsi |
|---|---|
| `VUE_APP_SUPABASE_URL` | URL project Supabase |
| `VUE_APP_SUPABASE_ANON_KEY` | Anon key (publik, aman di frontend) |
| `VUE_APP_CLOUDINARY_CLOUD_NAME` | Cloud name Cloudinary |
| `SUPABASE_ACCESS_TOKEN` | Token deploy CLI (untuk `npm run deploy:functions`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key — untuk script migrate/seed |
| `DATABASE_URL` | Connection string PostgreSQL |
| `SEED_ADMIN_*` | Data seeder admin — hapus setelah seed |

> **🔑 Butuh credentials?** Hubungi **Arief Permana** (Tech Lead).

---

## ▶️ Menjalankan & Build

```bash
cd frontend
npm install

# Development — hot reload
npm run serve        # http://localhost:8080

# Production build
npm run build        # → dist/
```

Atau dari root project: `npm run dev` dan `npm run build`.

---

## 🚀 Deployment

Frontend di-deploy ke **Vercel** — otomatis dari push ke `main`:

1. Buka [Vercel Dashboard](https://vercel.com)
2. Import repo `itsmebroarif/layananku`
3. Set **Root Directory** ke `frontend`
4. Tambahkan environment variables (lihat tabel di atas)
5. Deploy — `vercel.json` sudah mengatur build command & output

---

← Kembali ke [README utama](../README.md)
