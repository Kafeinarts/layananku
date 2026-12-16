# Setup Layananku — Panduan Lengkap

## 1. Prasyarat

- Node.js (v18+), npm
- Akun [Supabase](https://supabase.com) — project sudah dibuat
- Akun [Cloudinary](https://cloudinary.com) — cloud sudah dibuat
- (Opsional) [Supabase CLI](https://supabase.com/docs/guides/cli) untuk migrasi lokal

---

## 2. Konfigurasi Frontend

```bash
cd frontend
cp .env.example .env
```

Isi `.env` dengan nilai dari project Anda:

```env
VUE_APP_SUPABASE_URL=https://your-project-id.supabase.co
VUE_APP_SUPABASE_ANON_KEY=your-anon-key
VUE_APP_CLOUDINARY_CLOUD_NAME=your-cloud-name
```

> **Jangan commit file `.env` ke repository.** File ini sudah masuk `.gitignore`.

---

## 3. Migrasi Database Supabase

1. Buka [Supabase Dashboard](https://app.supabase.com) → pilih project Anda.
2. Buka **SQL Editor**.
3. Salin seluruh isi file berikut dan jalankan:
   ```
   backend/supabase/migrations/20260101000001_create_auth_profiles_and_subscription.sql
   ```
4. Pastikan tidak ada error merah. Warning tentang policy yang belum ada adalah normal bila dijalankan pertama kali.

---

## 4. Pembuatan Admin Utama Pertama

Harus dilakukan **satu kali** setelah migrasi selesai. Jangan hardcode kredensial di repository.

**Langkah:**

1. Supabase Dashboard → **Authentication** → **Add user** (kanan atas).
2. Isi email dan password yang kuat. Centang **Auto Confirm User**.
3. Klik **Create User**.
4. Kembali ke daftar user, klik user yang baru dibuat, salin **User UID** (UUID panjang).
5. Buka **SQL Editor**, jalankan query berikut (ganti placeholder):

```sql
insert into public.profiles (
  id,
  full_name,
  email,
  role,
  account_status,
  subscription_start_at,
  subscription_end_at,
  must_change_password
) values (
  'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',  -- ganti dengan UUID user
  'Nama Admin Utama',                       -- ganti dengan nama asli
  'admin@domain.com',                       -- ganti dengan email asli
  'super_admin',
  'active',
  now(),
  now() + interval '100 years',
  false
);
```

6. Coba login ke aplikasi dengan email dan password Admin Utama. Anda akan diarahkan ke Dashboard Admin.

---

## 5. Deploy Edge Functions Supabase

> Edge Functions memerlukan [Supabase CLI](https://supabase.com/docs/guides/cli).

```bash
supabase login
supabase link --project-ref your-project-id

# Set environment variables (hanya di server, bukan di repo)
supabase secrets set SUPABASE_URL=https://your-project-id.supabase.co
supabase secrets set SUPABASE_ANON_KEY=your-anon-key
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
supabase secrets set CLOUDINARY_CLOUD_NAME=your-cloud-name
supabase secrets set CLOUDINARY_API_KEY=your-api-key
supabase secrets set CLOUDINARY_API_SECRET=your-api-secret

# Deploy semua fungsi
supabase functions deploy admin-create-user --project-ref your-project-id
supabase functions deploy admin-manage-user --project-ref your-project-id
supabase functions deploy admin-reset-password --project-ref your-project-id
supabase functions deploy cloudinary-signature --project-ref your-project-id
```

> `SUPABASE_SERVICE_ROLE_KEY` dan `CLOUDINARY_API_SECRET` **tidak boleh** masuk ke frontend, repository, atau log.

---

## 6. Deploy Frontend

Proyek sudah dilengkapi `vercel.json`. Untuk deploy ke Vercel:

1. Import repository di [Vercel Dashboard](https://vercel.com).
2. Set **Root Directory** ke `frontend`.
3. Tambahkan environment variables yang sama dengan `.env` di atas.
4. Deploy.

---

## 7. Pengaturan Cloudinary (opsional tapi disarankan)

Di Cloudinary Dashboard → **Settings** → **Upload**:

- Aktifkan **Strict transformations** agar hanya transformasi yang disetujui yang berjalan.
- Buat **Upload Preset** `layananku_avatars` (tidak wajib, karena upload menggunakan signed params dari Edge Function).

---

## 8. Verifikasi Setelah Setup

- [ ] Admin Utama dapat login dan diarahkan ke `/admin/dashboard`.
- [ ] Admin Utama dapat membuat user baru dari `/admin/users/create`.
- [ ] User baru dapat login dan wajib ganti kata sandi.
- [ ] User dengan langganan kedaluwarsa melihat popup dan tidak dapat masuk.
- [ ] User yang dinonaktifkan melihat popup dan tidak dapat masuk.
- [ ] Row Level Security aktif: jalankan query berikut dari akun user biasa dan pastikan hasilnya kosong atau hanya profil sendiri:
  ```sql
  select * from public.profiles;
  ```
