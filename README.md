# 🚀 Layananku

> **Monorepo Layananku** — Platform SaaS manajemen layanan berbasis web: pelanggan, tiket dukungan, project, mitra, staff, POS, dan manajemen user dengan enforcement subscription.

[![Frontend](https://img.shields.io/badge/Frontend-Vue%203%20·%20Vuetify%203-42b883?logo=vuedotjs)](./frontend)
[![Backend](https://img.shields.io/badge/Backend-Supabase%20·%20PostgreSQL-3ECF8E?logo=supabase)](./backend)
[![Deploy](https://img.shields.io/badge/Deploy-Vercel-black?logo=vercel)](https://vercel.com)

---

## 📑 Daftar Isi

- [Arsitektur Project](#-arsitektur-project)
- [Tim](#-tim)
- [Struktur Repository](#-struktur-repository)
- [Cara Berkontribusi](#-cara-berkontribusi)
- [Daftar Perintah](#-daftar-perintah)
- [Alur Deployment](#-alur-deployment)
- [Dokumentasi](#-dokumentasi)
- [Kontak](#-kontak)

---

## 🏗️ Arsitektur Project

```
                    ┌──────────────────────┐
                    │      Pengguna        │
                    └──────────┬───────────┘
                               │
                    ┌──────────▼───────────┐
                    │  Frontend (Vercel)   │
                    │  Vue 3 + Vuetify 3   │
                    │  ── dipisah folder ──│
                    └──────────┬───────────┘
                               │ HTTPS (anon key)
              ┌────────────────┼─────────────────┐
              │                │                  │
   ┌──────────▼─────────┐ ┌───▼────────┐ ┌───────▼─────────┐
   │  Supabase Auth     │ │ PostgreSQL │ │  Edge Functions │
   │  (login/session)   │ │ (data+RLS) │ │  (aksi admin)   │
   └────────────────────┘ └────────────┘ └─────────────────┘
                                                   │
                                        ┌──────────▼─────────┐
                                        │ Cloudinary         │
                                        │ (storage avatar)   │
                                        └────────────────────┘
```

| Komponen | Teknologi | Fungsi |
|---|---|---|
| Frontend | [Vue 3](https://vuejs.org) + [Vuetify 3](https://vuetifyjs.com) + [Vuex 4](https://vuex.vuejs.org) | UI aplikasi, deploy ke Vercel → [README frontend](./frontend/README.md) |
| Database | [Supabase PostgreSQL](https://supabase.com) + RLS | Data user, profiles, audit log, settings → [README backend](./backend/README.md) |
| Auth | Supabase Auth | Login, session, JWT, ganti password → [README backend](./backend/README.md) |
| Aksi Admin | Edge Functions (Deno/TypeScript) | Buat user, manage user, reset password, signature Cloudinary → [README backend](./backend/README.md) |
| Avatar | [Cloudinary](https://cloudinary.com) | Upload dan transformasi foto profil |
| Deployment | [Vercel](https://vercel.com) (frontend) + [Supabase](https://supabase.com) (backend) | CI/CD otomatis |

---

## 👥 Tim

| Nama | Peran | Tanggung Jawab |
|---|---|---|
| **Arief Permana** | Tech Lead | Review PR, arsitektur, keputusan teknis, manajemen repository |
| **Alfarobby** | Anggota Team | Development fitur, implementasi, dokumentasi |

---

## 📁 Struktur Repository

```
layananku/
│
├── 📁 frontend/               # Aplikasi Vue.js — lihat frontend/README.md
├── 📁 backend/                # Database & Edge Functions — lihat backend/README.md
│
├── 📁 scripts/               # Script otomasi root
│   └── deploy-functions.js     # Deploy semua Edge Functions ke Supabase
│
├── 📁 docs/                   # Dokumentasi internal
│   ├── agent-rules.md          # Aturan development untuk AI agent
│   ├── login-dan-manajemen-user.md  # Spesifikasi fitur auth & admin
│   ├── setup.md                # Panduan setup infrastruktur
│   └── changelog-alfarobby.md  # Log pekerjaan anggota tim
│
├── package.json               # Scripts root (dev, build, migrate, seed, deploy)
├── .gitignore
└── README.md                  # Anda di sini
```

---

## 🤝 Cara Berkontribusi

Panduan lengkap untuk anggota tim yang ingin berkontribusi.

### 1. Prasyarat

- **Node.js v18+** — [download](https://nodejs.org/)
- **Git** — [download](https://git-scm.com/)
- Akses credentials — minta ke [Tech Lead](#-kontak)

### 2. Clone & Setup Awal

```bash
# Clone repository
git clone https://github.com/itsmebroarif/layananku.git
cd layananku

# Install semua dependencies (frontend + backend + root)
npm run install:all
```

### 3. Setup Environment Variables

```bash
# Copy template
cp frontend/.env.example frontend/.env
```

Buka `frontend/.env`, isi semua value. Keterangan tiap variable ada di dalam file.

> **🔑 Butuh credentials?** Hubungi **Arief Permana** (Tech Lead).

### 4. Mulai Development

```bash
# Jalankan aplikasi
npm run dev

# Buka browser
# → http://localhost:8080
```

### 5. Alur Kerja (Workflow)

**Buat branch baru** — penamaan: `{nama}/{yyyymmdd}-{deskripsi-kebab-case}`

```bash
# Pastikan branch terbaru
git checkout main
git pull origin main

# Buat branch baru
git checkout -b robby/20261208-tambah-fitur-laporan

# Kerjakan fitur...

# Commit — gunakan conventional commits
git add .
git commit -m "feat(laporan): tambah grafik omzet bulanan"

# Push dan buat PR
git push origin robby/20261208-tambah-fitur-laporan
```

**Buat Pull Request:**
1. Buka link PR yang muncul setelah push
2. Isi template PR (lihat [contoh PR](#))
3. Tunggu review dari **Arief Permana** (Tech Lead)
4. Setelah approved, merge

### 6. Aturan Commit Message

Format: `{type}({scope}): {deskripsi}`

| Type | Kapan dipakai |
|---|---|
| `feat` | Fitur baru |
| `fix` | Perbaikan bug |
| `docs` | Dokumentasi |
| `refactor` | Perubahan kode tanpa ubah perilaku |
| `style` | Format, whitespace, penamaan |
| `test` | Tambah/perbaiki test |
| `chore` | Maintenance, dependencies |

**Contoh:**
```bash
git commit -m "feat(admin): tambah filter status langganan di user list"
git commit -m "fix(auth): perbaiki redirect setelah login gagal"
git commit -m "docs(readme): update alur kontribusi"
```

---

## ⌨️ Daftar Perintah

Semua perintah dijalankan dari **root project**:

| Command | Fungsi | Keterangan |
|---|---|---|
| `npm run install:all` | Install semua dependencies | Frontend + backend + root |
| `npm run dev` | Jalankan dev server | Frontend di `localhost:8080` |
| `npm run build` | Build frontend production | Output ke `frontend/dist/` |
| `npm run migrate` | Jalankan database migration | Hanya sekali per perubahan skema |
| `npm run seed` | Seed Admin Utama | Hanya sekali di awal |
| `npm run deploy:functions` | Deploy Edge Functions | Jalankan saat ada perubahan fungsi |

---

## 🚀 Alur Deployment

### Frontend → Vercel

```mermaid
flowchart LR
  DEV[developer push] --> GH[GitHub main]
  GH --> VC[Vercel auto-build]
  VC --> BUILD[npm run build]
  BUILD --> CDN[CDN global HTTPS]
  CDN --> USER[Aplikasi live]
```

1. Push ke branch `main`
2. Vercel otomatis build dan deploy
3. Environment variables di-set di Vercel Dashboard

### Backend → Supabase

```bash
npm run deploy:functions
```

Satu perintah, semua Edge Functions ter-deploy. Lihat detail di [README backend](./backend/README.md#deploy).

---

## 📚 Dokumentasi

| Dokumen | Isi |
|---|---|
| [frontend/README.md](./frontend/README.md) | Detail aplikasi frontend, struktur, menjalankan |
| [backend/README.md](./backend/README.md) | Database, Edge Functions, migration, deployment |
| [docs/agent-rules.md](./docs/agent-rules.md) | Aturan development untuk AI agent |
| [docs/login-dan-manajemen-user.md](./docs/login-dan-manajemen-user.md) | Spesifikasi fitur auth & admin |
| [docs/setup.md](./docs/setup.md) | Panduan setup infrastruktur Supabase |
| [docs/changelog-alfarobby.md](./docs/changelog-alfarobby.md) | Log pekerjaan Alfarobby |

---

## 📞 Kontak

| Keperluan | Hubungi |
|---|---|
| Credentials (`.env`, Supabase, Cloudinary) | **Arief Permana** — Tech Lead |
| Pertanyaan teknis / code review | **Arief Permana** — Tech Lead |
| Fitur & implementasi | **Alfarobby** — Anggota Team |

---

## 📄 License

Private & Proprietary — Hak Cipta © 2026 Layananku.
