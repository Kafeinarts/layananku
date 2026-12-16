# 🔧 Backend — Layananku

> Folder `backend/` berisi semua yang berhubungan dengan **server-side**: skema database PostgreSQL, Edge Functions Supabase, dan script otomasi (migration, seeder, deploy).

[![Database](https://img.shields.io/badge/Database-PostgreSQL-336791?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Platform](https://img.shields.io/badge/Platform-Supabase-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![Runtime](https://img.shields.io/badge/Edge_Functions-Deno%20·%20TypeScript-black)](https://deno.com)

---

## 📑 Daftar Isi

- [Struktur Folder](#-struktur-folder)
- [Database](#-database)
- [Edge Functions](#-edge-functions)
- [Script Otomasi](#-script-otomasi)
- [Environment Variables](#-environment-variables)
- [Menjalankan](#-menjalankan)
- [Deploy](#-deploy)
- [Keamanan](#-keamanan)

---

## 📁 Struktur Folder

```
backend/
│
├── package.json                  # Dependencies & scripts backend
│
├── scripts/                       # Script otomasi Node.js
│   ├── migrate.js                   # Runner database migration
│   └── seed-admin.js                # Seeder Admin Utama
│
└── supabase/
    ├── config.toml                # Konfigurasi Supabase CLI
    │
    ├── migrations/                # SQL schema migrations
    │   └── 20260101000001_create_auth_profiles_and_subscription.sql
    │
    ├── seed.sql                   # Data awal (referensi)
    │
    └── functions/                 # Edge Functions (Deno/TypeScript)
        ├── admin-create-user/
        │   └── index.ts             # Buat user baru (admin only)
        ├── admin-manage-user/
        │   └── index.ts             # Edit profil, suspend, perpanjang langganan
        ├── admin-reset-password/
        │   └── index.ts             # Reset password user
        ├── cloudinary-signature/
        │   └── index.ts             # Signature upload avatar
        └── _shared/
            └── utils.ts             # Utilitas bersama (versi modular)
```

---

## 🗄️ Database

### Tabel Utama

| Tabel | Fungsi | Kolom Kunci |
|---|---|---|
| `profiles` | Profil lengkap tiap user | `id` (FK auth.users), `full_name`, `email`, `phone`, `role`, `account_status`, `subscription_start_at`, `subscription_end_at`, `must_change_password`, `internal_notes`, `created_by` |
| `app_settings` | Konfigurasi aplikasi global | `default_subscription_days`, `expiry_warning_days`, `support_name`, `support_email`, `support_whatsapp`, `support_message` |
| `audit_logs` | Jejak semua aksi admin | `actor_id`, `target_user_id`, `action`, `metadata`, `created_at` |

### Roles

| Role | Hak Akses |
|---|---|
| `super_admin` | Semua fitur + admin dashboard + manajemen user |
| `user` | Fitur aplikasi selama langganan aktif |

### Status Akun & Langganan

| Status | Arti | Efek |
|---|---|---|
| `active` | Aktif | Bisa login dan pakai semua fitur |
| `suspended` | Dinonaktifkan admin | Tidak bisa login, popup penjelasan |

| Kondisi Langganan | Efek |
|---|---|
| `subscription_end_at` > sekarang | Akses penuh |
| `subscription_end_at` ≤ 7 hari ke depan | Banner warning |
| `subscription_end_at` < sekarang | Tidak bisa login, popup kedaluwarsa |
| `subscription_start_at` > sekarang | Tidak bisa login, popup belum mulai |

### Row Level Security (RLS)

- User hanya bisa membaca profil **miliknya sendiri**
- `super_admin` bisa membaca semua profiles
- Audit log hanya bisa dibaca `super_admin`
- Penulisan audit hanya via service role (Edge Function)

### Migration

Migration dijalankan otomatis lewat `pg` client (bukan manual SQL Editor):

```bash
# Dari root project
npm run migrate

# Atau dari folder backend
cd backend
npm run migrate
```

File migration baru ditambahkan di `backend/supabase/migrations/` dengan penamaan:
```
{yyyymmddhhmmss}_{deskripsi}.sql
```

---

## ⚡ Edge Functions

Semua fungsi berjalan di runtime **Deno** dengan **TypeScript**, di-hosting di Supabase.

### 1. `admin-create-user`

Membuat user baru. Hanya dipanggil oleh `super_admin`.

**Request:**
```json
POST /functions/v1/admin-create-user
Authorization: Bearer <user-jwt>

{
  "fullName": "Budi Santoso",
  "email": "budi@contoh.com",
  "phone": "+62812xxxx",
  "subscriptionStartAt": "2026-12-08T00:00:00Z",
  "subscriptionEndAt": "2027-12-08T00:00:00Z",
  "internalNotes": "Catatan internal",
  "generatePassword": true
}
```

**Response:**
```json
{
  "id": "uuid-user-baru",
  "email": "budi@contoh.com",
  "fullName": "Budi Santoso",
  "tempPassword": "Awb3kZ!9pq2"
}
```

**Validasi:** nama min 2 karakter, format email, nomor telepon, tanggal berakhir > mulai, password kuat (10+ karakter, huruf besar/kecil, angka).

**Rollback:** jika gagal buat profile, auth user yang sudah dibuat akan dihapus otomatis.

### 2. `admin-manage-user`

Update profil, suspend/aktifkan akun, perpanjang langganan.

**Kemampuan:**
- Ubah `full_name`, `phone`, `internal_notes`, avatar
- Suspend / activate akun
- Ubah tanggal langganan manual
- Perpanjang langganan (`extendDays`)

**Proteksi:** admin tidak bisa suspend akunnya sendiri.

### 3. `admin-reset-password`

Reset password user ke password sementara acak.

**Proses:**
1. Generate password kuat (10 karakter, campuran)
2. Update via Auth Admin API
3. Set `must_change_password = true`
4. Tulis audit log
5. Password baru dikembalikan **satu kali** ke admin

### 4. `cloudinary-signature`

Generate signature untuk upload avatar ke Cloudinary. API secret tidak pernah dikirim ke frontend.

**Proteksi:**
- Wajib login
- User biasa hanya bisa upload jika langganan aktif
- Format: JPG, PNG, WebP
- Ukuran maks: 2 MB
- Folder upload terisolasi per user

---

## 🛠️ Script Otomasi

### `migrate.js` — Database Migration Runner

Membaca `DATABASE_URL` dari `frontend/.env`, menjalankan semua file SQL di `supabase/migrations/` secara berurutan.

### `seed-admin.js` — Seeder Admin Utama

Membuat Auth user + profile `super_admin` pertama kali via Supabase Admin API. Idempotent — aman dijalankan berulang.

### `deploy-functions.js` — Deploy Otomatis (di `scripts/` root)

Baca `SUPABASE_ACCESS_TOKEN` dari `frontend/.env`, auto-install Supabase CLI, deploy semua Edge Functions sekaligus.

---

## 🔑 Environment Variables

Script backend membaca dari `frontend/.env`:

| Variable | Dipakai oleh | Keterangan |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | seed, Edge Functions | Key rahasia, bypass RLS |
| `DATABASE_URL` | migrate | Connection string PostgreSQL |
| `SUPABASE_ACCESS_TOKEN` | deploy:functions | Token Supabase CLI |
| `CLOUDINARY_API_KEY` | cloudinary-signature | Untuk signature upload |
| `CLOUDINARY_API_SECRET` | cloudinary-signature | Secret, hanya di server |
| `SEED_ADMIN_EMAIL` | seed | Email Admin Utama awal |
| `SEED_ADMIN_PASSWORD` | seed | Password Admin Utama awal |
| `SEED_ADMIN_NAME` | seed | Nama Admin Utama |

> Template: [frontend/.env.example](../frontend/.env.example)

---

## ▶️ Menjalankan

```bash
# Install dependencies backend
cd backend
npm install

# Migration
npm run migrate

# Seeder
npm run seed
```

---

## 🚀 Deploy

```bash
# Dari root project
npm run deploy:functions
```

Script otomatis:
1. Cek Supabase CLI — install jika belum ada
2. Baca token dari `frontend/.env`
3. Deploy semua fungsi di `backend/supabase/functions/`

Setelah deploy, semua fungsi live di:
```
https://dohwodtzbjsullozmfdx.supabase.co/functions/v1/{nama-fungsi}
```

---

## 🛡️ Keamanan

- **`SUPABASE_SERVICE_ROLE_KEY`** tidak pernah masuk frontend — hanya dipakai Edge Functions di server
- **`CLOUDINARY_API_SECRET`** hanya hidup di server (Edge Function), tidak dikirim ke browser
- Semua aksi admin diverifikasi JWT + role `super_admin` + status `active`
- Setiap aksi admin tercatat di `audit_logs`
- RLS memastikan user tidak bisa baca data user lain

---

← Kembali ke [README utama](../README.md)
