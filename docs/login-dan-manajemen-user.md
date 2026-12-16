# Layananku — Login, Manajemen User, dan Masa Langganan

## 1. Tujuan

Bangun sistem login dan manajemen user yang profesional untuk website SaaS **Layananku** dengan ketentuan utama berikut:

1. Tidak ada registrasi publik.
2. Akun user hanya dapat dibuat oleh **Admin Utama**.
3. Admin Utama mengelola user melalui menu **Manajemen User**.
4. Admin Utama mengatur masa aktif langganan setiap user.
5. User yang masa langganannya telah berakhir tidak dapat masuk ke aplikasi.
6. Saat user kedaluwarsa mencoba login, tampilkan popup profesional yang menjelaskan bahwa masa langganannya telah berakhir dan ia perlu menghubungi Admin Utama untuk perpanjangan.
7. Seluruh antarmuka harus **super profesional**, **self-explanation design**, dan **user friendly**.
8. Gunakan **Supabase** sebagai backend, autentikasi, dan cloud database.
9. Gunakan **Cloudinary** untuk menyimpan dan mengoptimalkan gambar, terutama foto profil user dan aset gambar yang diunggah melalui aplikasi.

Dokumen ini adalah spesifikasi implementasi. Agent wajib memeriksa struktur proyek yang sudah ada sebelum menulis kode dan tidak boleh mengganti tech stack tanpa izin pengguna.

---

## 2. Struktur dan Tech Stack yang Sudah Ada

Proyek memiliki dua folder utama:

```text
layananku/
├── frontend/
├── backend/
└── docs/
    └── agent-rules.md
```

### 2.1 Frontend

Folder `frontend` sudah terisi dan menggunakan:

- Vue 3
- Vue CLI 5
- Vuetify 3
- Vue Router 4
- Vuex 4
- MDI Icons
- Workbox PWA
- Sass/SCSS
- SheetJS (`xlsx`)
- Puppeteer-core
- Babel
- JavaScript

Ketentuan frontend:

1. Gunakan JavaScript sesuai proyek yang ada. Jangan mengubah proyek menjadi TypeScript.
2. Gunakan Vuex 4 untuk state autentikasi dan profil. Jangan menggantinya dengan Pinia.
3. Gunakan Vue Router 4 untuk route dan route guard.
4. Gunakan komponen Vuetify 3 dan MDI Icons secara konsisten.
5. Gunakan Sass/SCSS dan design token yang konsisten.
6. Jangan mengganti Vue CLI 5 dengan Vite.
7. Periksa `package.json`, konfigurasi Vue CLI, struktur `src`, router, store, plugin Vuetify, dan konfigurasi PWA sebelum mengubah apa pun.
8. Puppeteer-core tidak boleh diimpor ke bundle browser untuk fitur login. Bila dependency tersebut memang sudah ada, biarkan saja kecuali terbukti menyebabkan masalah; jangan menghapusnya tanpa izin.
9. SheetJS hanya digunakan untuk ekspor data yang memang diperlukan, misalnya ekspor daftar user oleh Admin Utama. Jangan mengekspor kata sandi, token, atau data sensitif.

### 2.2 Backend

Folder `backend` saat ini masih kosong. Gunakan Supabase sebagai backend dengan struktur yang disarankan:

```text
backend/
└── supabase/
    ├── config.toml
    ├── migrations/
    │   └── <timestamp>_create_auth_profiles_and_subscription.sql
    ├── functions/
    │   ├── admin-create-user/
    │   │   └── index.ts
    │   ├── admin-manage-user/
    │   │   └── index.ts
    │   ├── admin-reset-password/
    │   │   └── index.ts
    │   └── cloudinary-signature/
    │       └── index.ts
    └── seed.sql
```

Supabase Edge Functions boleh menggunakan TypeScript karena runtime Supabase memang berbasis Deno/TypeScript. Ketentuan JavaScript pada frontend tidak mengharuskan Edge Functions ditulis dengan JavaScript.

Tidak perlu membuat server Express/NestJS terpisah kecuali ditemukan kebutuhan yang tidak dapat dipenuhi Supabase Auth, PostgreSQL, Row Level Security, dan Edge Functions.

---

## 3. Peran Pengguna

Gunakan dua peran pada tahap awal:

| Role | Nama tampilan | Hak akses |
|---|---|---|
| `super_admin` | Admin Utama | Akses penuh, membuat user, mengubah user, mengatur masa langganan, menonaktifkan user, reset kata sandi, melihat audit log, dan mengatur pengaturan sistem |
| `user` | User | Mengakses fitur SaaS selama akun aktif dan masa langganan belum berakhir |

Ketentuan peran:

1. Hanya `super_admin` yang dapat membuka menu Manajemen User.
2. User biasa tidak boleh melihat daftar user lain.
3. User biasa tidak boleh mengubah role, status akun, tanggal mulai langganan, tanggal berakhir langganan, atau data keamanan miliknya.
4. Admin Utama tidak boleh menghapus, menonaktifkan, menurunkan role, atau mengakhiri masa aktif akunnya sendiri melalui UI.
5. Sistem harus mencegah tidak adanya Admin Utama aktif.
6. Jangan menyediakan tombol registrasi, tautan daftar, atau endpoint registrasi publik.
7. Pembuatan Admin Utama pertama dilakukan secara aman melalui Supabase Dashboard dan SQL seed/manual yang terdokumentasi. Jangan hardcode email atau kata sandi Admin Utama di repository.

---

## 4. Konsep Masa Langganan dan Timeout

Istilah “timeout” dalam kebutuhan ini berarti **masa aktif langganan user**, bukan sekadar session timeout.

Setiap user memiliki:

- `subscription_start_at`: tanggal dan waktu langganan mulai berlaku.
- `subscription_end_at`: tanggal dan waktu langganan berakhir.
- `account_status`: `active` atau `suspended`.

Status langganan diturunkan dari data, bukan diubah manual menjadi “expired”:

| Kondisi | Status tampilan |
|---|---|
| Akun `suspended` | Dinonaktifkan |
| Waktu sekarang lebih kecil dari `subscription_start_at` | Belum Aktif |
| Waktu sekarang berada di antara mulai dan berakhir, dan sisa waktu lebih dari ambang peringatan | Aktif |
| Masa langganan masih berlaku tetapi sisa waktu berada dalam ambang peringatan, misalnya 7 hari | Segera Berakhir |
| Waktu sekarang sama dengan atau melewati `subscription_end_at` | Kedaluwarsa |

Ketentuan waktu:

1. Simpan waktu di database sebagai `timestamptz` dalam UTC.
2. Tampilkan waktu kepada pengguna dalam zona waktu `Asia/Jakarta` dan format bahasa Indonesia yang jelas, misalnya `8 Desember 2026, 23.59 WIB`.
3. Gunakan waktu server/database sebagai acuan keputusan kedaluwarsa. Jangan hanya percaya jam perangkat user.
4. `subscription_end_at` harus lebih besar dari `subscription_start_at`.
5. Admin Utama dapat memilih tanggal berakhir secara manual atau menggunakan durasi cepat, misalnya 7 hari, 30 hari, 90 hari, 6 bulan, dan 1 tahun.
6. Perpanjangan langganan harus dihitung dari tanggal berakhir saat ini bila langganan masih aktif. Bila sudah kedaluwarsa, perpanjangan dihitung dari waktu perpanjangan dilakukan, kecuali Admin Utama menentukan tanggal lain.
7. Jangan menghapus akun hanya karena langganan berakhir. Data user harus tetap tersimpan agar dapat diperpanjang dan diaudit.
8. Bila masa langganan berakhir saat user sedang login, sistem harus mengakhiri sesi pada pemeriksaan berikutnya dan menampilkan popup masa langganan berakhir.
9. Pemeriksaan masa aktif dilakukan saat login, saat route berubah, saat token diperbarui, dan secara berkala selama aplikasi terbuka dengan interval yang wajar.
10. Route guard frontend hanya untuk pengalaman pengguna. Perlindungan data yang sebenarnya wajib diterapkan melalui Supabase Row Level Security dan pemeriksaan server.

### Pengaturan oleh Admin Utama

Sediakan menu atau bagian **Pengaturan Masa Aktif** khusus Admin Utama untuk mengatur:

- Durasi langganan default untuk user baru, misalnya 30 hari.
- Ambang peringatan sebelum kedaluwarsa, misalnya 7 hari.
- Nama kontak bantuan yang ditampilkan pada popup.
- Email bantuan yang ditampilkan pada popup.
- Nomor WhatsApp bantuan yang ditampilkan pada popup, bila diisi.
- Pesan bantuan tambahan, bila diperlukan.

Jangan mengarang nomor telepon, email, atau kontak bantuan. Gunakan nilai dari pengaturan Admin Utama atau environment variable. Bila kontak belum diatur, popup tetap tampil tanpa tombol kontak palsu.

---

## 5. Skema Database Supabase

Gunakan Supabase Auth untuk kredensial login. Jangan membuat tabel kata sandi sendiri dan jangan pernah menyimpan kata sandi dalam bentuk teks biasa.

### 5.1 Tabel `profiles`

```sql
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text,
  avatar_url text,
  avatar_public_id text,
  role text not null default 'user'
    check (role in ('super_admin', 'user')),
  account_status text not null default 'active'
    check (account_status in ('active', 'suspended')),
  subscription_start_at timestamptz not null default now(),
  subscription_end_at timestamptz not null,
  must_change_password boolean not null default true,
  internal_notes text,
  last_login_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_subscription_period_valid
    check (subscription_end_at > subscription_start_at)
);
```

Tambahkan index yang relevan, minimal:

- `profiles(role)`
- `profiles(account_status)`
- `profiles(subscription_end_at)`
- index pencarian nama/email sesuai kebutuhan dan kemampuan PostgreSQL yang digunakan

Buat trigger untuk memperbarui `updated_at` secara otomatis.

### 5.2 Tabel `app_settings`

Gunakan satu baris pengaturan sistem:

```sql
create table public.app_settings (
  id integer primary key default 1 check (id = 1),
  default_subscription_days integer not null default 30
    check (default_subscription_days > 0),
  expiry_warning_days integer not null default 7
    check (expiry_warning_days >= 0),
  support_name text,
  support_email text,
  support_whatsapp text,
  support_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### 5.3 Tabel `audit_logs`

Catat aktivitas penting Admin Utama dan kejadian keamanan:

```sql
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  target_user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
```

Contoh `action`:

- `user_created`
- `user_updated`
- `subscription_extended`
- `subscription_changed`
- `user_suspended`
- `user_reactivated`
- `password_reset`
- `avatar_updated`
- `settings_updated`
- `login_denied_expired`
- `login_denied_suspended`

Metadata tidak boleh berisi kata sandi, token, secret, atau data sensitif lain.

---

## 6. Keamanan dan Row Level Security

Row Level Security wajib aktif pada seluruh tabel publik yang berisi data aplikasi.

### 6.1 Fungsi pembantu

Buat fungsi database yang aman untuk memeriksa:

- Apakah pengguna saat ini adalah Admin Utama.
- Apakah akun pengguna saat ini aktif.
- Apakah masa langganan pengguna saat ini masih berlaku.
- Apakah pengguna boleh mengakses fitur SaaS.

Fungsi `security definer` harus menggunakan `search_path` yang aman dan hanya melakukan pemeriksaan yang diperlukan.

Contoh konsep:

```sql
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'super_admin'
      and account_status = 'active'
  );
$$;

create or replace function public.has_active_subscription()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and account_status = 'active'
      and subscription_start_at <= now()
      and subscription_end_at > now()
  );
$$;
```

Admin Utama tidak boleh terkunci oleh masa langganan user biasa. Kebijakan akses fitur harus mengizinkan Admin Utama aktif atau user dengan langganan aktif.

### 6.2 Kebijakan `profiles`

Minimal kebijakan berikut:

1. User terautentikasi dapat membaca profilnya sendiri, termasuk saat kedaluwarsa, agar aplikasi dapat menjelaskan status akunnya.
2. Admin Utama dapat membaca seluruh profil.
3. User tidak dapat membuat profil sendiri dari frontend.
4. User hanya dapat mengubah data profil yang aman, misalnya nama, nomor telepon, dan avatar.
5. User tidak dapat mengubah role, status akun, masa langganan, email login, `must_change_password`, atau `created_by`.
6. Pembuatan user, perubahan role, perubahan status, perubahan masa langganan, dan reset kata sandi hanya dilakukan melalui Edge Function yang telah memverifikasi Admin Utama.
7. Penghapusan user, bila disediakan, hanya oleh Admin Utama dan harus melalui Edge Function. Utamakan nonaktifkan akun daripada menghapus permanen.

Karena Row Level Security bekerja pada level baris, gunakan RPC/Edge Function atau trigger perlindungan kolom agar user tidak dapat mengubah kolom terlarang melalui request langsung ke Supabase.

### 6.3 Kebijakan tabel fitur SaaS

Untuk setiap tabel fitur SaaS di masa depan:

1. User hanya dapat mengakses datanya sendiri atau data organisasinya sesuai desain produk.
2. User kedaluwarsa atau dinonaktifkan tidak boleh membaca/menulis data fitur, walaupun ia berhasil memanipulasi frontend.
3. Admin Utama hanya diberi akses lintas user bila memang dibutuhkan oleh fungsi administrasi.
4. Jangan membuat policy `using (true)` untuk data privat.

### 6.4 Secret dan environment variable

Frontend hanya boleh menggunakan:

```env
VUE_APP_SUPABASE_URL=
VUE_APP_SUPABASE_ANON_KEY=
VUE_APP_CLOUDINARY_CLOUD_NAME=
```

Secret berikut hanya boleh berada di Supabase Edge Functions/backend:

```env
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Ketentuan:

1. `SUPABASE_SERVICE_ROLE_KEY` tidak boleh masuk frontend, repository, log, atau dokumentasi berisi nilai asli.
2. `CLOUDINARY_API_SECRET` tidak boleh masuk frontend atau repository.
3. Sediakan `.env.example` tanpa nilai secret.
4. Pastikan file `.env` asli masuk `.gitignore`.
5. Jangan menampilkan token, secret, atau kata sandi sementara di console/log produksi.

---

## 7. Edge Functions

### 7.1 `admin-create-user`

Tugas:

1. Verifikasi JWT pemanggil.
2. Periksa profil pemanggil di database dan pastikan role-nya `super_admin` serta akunnya aktif.
3. Validasi nama, email, nomor telepon opsional, tanggal mulai, dan tanggal berakhir.
4. Buat user melalui Supabase Auth Admin API menggunakan service role.
5. Buat baris `profiles` yang terhubung dengan `auth.users.id`.
6. Atur `must_change_password = true` bila menggunakan kata sandi sementara.
7. Catat audit log `user_created`.
8. Bila pembuatan profil gagal setelah Auth user terbentuk, lakukan rollback/pembersihan agar tidak ada akun yatim.
9. Kembalikan data user yang aman tanpa secret.

Kata sandi awal:

- Pilihan utama: Admin Utama mengisi kata sandi sementara yang memenuhi kebijakan kata sandi, atau sistem membuat kata sandi sementara yang kuat.
- Kata sandi sementara hanya ditampilkan satu kali setelah user dibuat agar dapat disalin Admin Utama.
- User wajib mengganti kata sandi pada login pertama.
- Jangan mengirim atau menyimpan kata sandi sementara di database aplikasi, audit log, local storage, atau catatan internal.

### 7.2 `admin-manage-user`

Tugas:

1. Verifikasi pemanggil adalah Admin Utama aktif.
2. Ubah nama, telepon, status akun, tanggal mulai, tanggal berakhir, catatan internal, dan data aman lain.
3. Perpanjang langganan dengan durasi cepat atau tanggal manual.
4. Nonaktifkan dan aktifkan kembali user.
5. Cegah Admin Utama menonaktifkan atau mengakhiri akunnya sendiri.
6. Catat setiap perubahan penting ke audit log.
7. Kembalikan profil terbaru.

### 7.3 `admin-reset-password`

Tugas:

1. Verifikasi pemanggil adalah Admin Utama aktif.
2. Atur kata sandi sementara baru melalui Supabase Auth Admin API.
3. Atur `must_change_password = true`.
4. Catat audit log `password_reset` tanpa menyimpan kata sandi.
5. Tampilkan kata sandi sementara hanya satu kali kepada Admin Utama.

### 7.4 `cloudinary-signature`

Tugas:

1. Verifikasi user telah login dan berhak mengunggah gambar.
2. Batasi folder tujuan, misalnya:
   - `layananku/avatars/<user-id>`
   - `layananku/users/<user-id>/avatars` untuk unggahan oleh Admin Utama
3. Buat signature Cloudinary di server menggunakan API secret.
4. Kembalikan hanya parameter yang diperlukan frontend untuk signed upload.
5. Jangan pernah mengembalikan API secret.

Validasi unggahan:

- Hanya format gambar yang diizinkan, misalnya JPG, PNG, dan WebP.
- Batas ukuran yang jelas, misalnya maksimal 2 MB untuk avatar.
- Gunakan transformasi Cloudinary untuk crop persegi, resize, kualitas otomatis, dan format otomatis.
- Simpan `avatar_url` dan `avatar_public_id` di `profiles`.
- Bila avatar diganti, hapus gambar lama dari Cloudinary melalui proses server yang aman.
- Bila user tidak memiliki avatar, tampilkan inisial nama.

---

## 8. Alur Login

### 8.1 Halaman login

Route yang disarankan:

```text
/login
```

Halaman login harus profesional dan self-explanatory. Minimal berisi:

- Logo/nama **Layananku**.
- Judul yang jelas, misalnya **Selamat datang di Layananku**.
- Penjelasan singkat, misalnya: “Masuk menggunakan akun yang telah dibuat oleh Admin Utama.”
- Field **Email** dengan label yang selalu terlihat.
- Field **Kata Sandi** dengan label yang selalu terlihat.
- Tombol tampil/sembunyi kata sandi.
- Pesan bantuan di bawah field bila diperlukan.
- Checkbox **Ingat saya** hanya bila perilakunya benar-benar diterapkan dengan aman.
- Tombol utama **Masuk**.
- Status loading pada tombol dan pencegahan klik ganda.
- Pesan error yang jelas dan tidak membocorkan apakah email terdaftar.
- Keterangan: “Belum memiliki akun? Hubungi Admin Utama untuk dibuatkan akun.”
- Tidak ada tombol atau tautan registrasi publik.
- Tautan lupa kata sandi hanya bila alur reset email benar-benar diaktifkan. Bila tidak, tampilkan arahan menghubungi Admin Utama.

Desain halaman login:

1. Gunakan layout responsif. Pada desktop boleh menggunakan dua kolom: panel brand/manfaat produk dan panel formulir. Pada mobile, formulir menjadi fokus utama.
2. Hierarki visual harus jelas: brand, judul, penjelasan, formulir, tombol utama, lalu bantuan.
3. Gunakan whitespace yang cukup, tipografi terbaca, kontras yang memenuhi WCAG, dan status fokus yang terlihat.
4. Jangan menggunakan animasi berlebihan yang mengganggu atau memperlambat login.
5. Seluruh teks menggunakan bahasa Indonesia yang profesional dan konsisten.
6. Formulir harus dapat digunakan sepenuhnya dengan keyboard.
7. Error validasi muncul dekat field dan ringkasan error dapat diumumkan ke teknologi asistif.

### 8.2 Proses autentikasi

Alur login:

1. Validasi format email dan keberadaan kata sandi di frontend.
2. Panggil Supabase Auth `signInWithPassword`.
3. Bila kredensial salah, tampilkan pesan umum: “Email atau kata sandi tidak sesuai. Periksa kembali data Anda.”
4. Bila kredensial benar, ambil profil user dari `profiles`.
5. Bila profil tidak ditemukan, segera `signOut` dan tampilkan pesan bahwa akun belum terdaftar di sistem Layananku. Minta user menghubungi Admin Utama.
6. Bila `account_status = suspended`, segera `signOut` dan tampilkan popup akun dinonaktifkan.
7. Bila langganan belum mulai, segera `signOut` dan tampilkan popup akun belum aktif beserta tanggal mulai.
8. Bila langganan telah berakhir, segera `signOut` dan tampilkan popup masa langganan berakhir.
9. Bila `must_change_password = true`, arahkan ke halaman ganti kata sandi dan jangan izinkan masuk ke fitur utama sebelum kata sandi diganti.
10. Bila akun aktif dan langganan berlaku, simpan sesi/profil ke Vuex, catat `last_login_at` melalui mekanisme server/RPC yang aman, lalu arahkan ke dashboard sesuai role.
11. Admin Utama diarahkan ke dashboard admin. User biasa diarahkan ke dashboard user.
12. Setelah logout, bersihkan state Vuex dan data sensitif dari memori aplikasi.

Penting: pemeriksaan frontend tidak menggantikan Row Level Security. User kedaluwarsa tetap harus ditolak oleh kebijakan database untuk data fitur SaaS.

### 8.3 Popup masa langganan berakhir

Popup harus profesional, tenang, dan menjelaskan tindakan berikutnya. Gunakan dialog Vuetify yang aksesibel.

Isi popup yang disarankan:

**Judul**

> Masa Langganan Telah Berakhir

**Isi**

> Maaf, masa langganan akun Anda telah berakhir pada **8 Desember 2026, 23.59 WIB**. Untuk dapat masuk kembali ke Layananku, silakan hubungi Admin Utama untuk melakukan perpanjangan masa langganan.

**Informasi tambahan bila tersedia**

- Nama akun
- Email akun
- Tanggal berakhir
- Kontak bantuan Admin Utama

**Tombol**

- **Mengerti** sebagai tombol utama untuk menutup popup.
- **Hubungi Admin Utama** hanya bila email/WhatsApp bantuan telah diatur.

Ketentuan popup:

1. Gunakan ikon yang sesuai, misalnya `mdi-calendar-clock` atau `mdi-alert-circle-outline`, tanpa membuat tampilan terkesan menghukum user.
2. Jangan menampilkan kata sandi, token, data internal, atau catatan Admin Utama.
3. Popup harus dapat ditutup dengan keyboard dan tombol yang jelas.
4. Fokus keyboard diarahkan ke dialog saat terbuka dan dikembalikan ke elemen sebelumnya saat ditutup.
5. Setelah popup ditutup, user tetap berada di halaman login.
6. Jangan mengarahkan user kedaluwarsa ke dashboard walaupun hanya sesaat.

### 8.4 Popup akun dinonaktifkan

Judul:

> Akun Dinonaktifkan

Isi:

> Akun Anda saat ini dinonaktifkan oleh Admin Utama. Silakan hubungi Admin Utama apabila Anda memerlukan bantuan atau menganggap status ini tidak sesuai.

### 8.5 Popup akun belum aktif

Judul:

> Akun Belum Aktif

Isi:

> Akun Anda baru dapat digunakan mulai **<tanggal mulai>**. Silakan masuk kembali setelah waktu tersebut atau hubungi Admin Utama untuk bantuan.

### 8.6 Peringatan langganan segera berakhir

Bila user masih dapat login tetapi masa langganan akan berakhir dalam ambang peringatan:

1. Izinkan user masuk.
2. Tampilkan banner atau dialog informasi yang tidak menghalangi pekerjaan secara berlebihan.
3. Jelaskan tanggal berakhir dan sisa hari.
4. Sarankan user menghubungi Admin Utama untuk perpanjangan.
5. Jangan menampilkan peringatan berulang setiap berpindah halaman. Tampilkan maksimal sekali per sesi login, kecuali status berubah.

Contoh pesan:

> Masa langganan Anda akan berakhir pada **15 Desember 2026, 23.59 WIB** (7 hari lagi). Hubungi Admin Utama untuk memperpanjang masa langganan agar akses Anda tidak terputus.

---

## 9. Menu Manajemen User

Route yang disarankan:

```text
/admin/users
/admin/users/create
/admin/users/:id/edit
/admin/settings/subscription
/admin/audit-logs
```

Menu hanya tampil untuk Admin Utama dan route tetap dilindungi guard serta pemeriksaan server.

### 9.1 Dashboard ringkasan Admin Utama

Tampilkan ringkasan yang membantu Admin Utama memahami keadaan sistem:

- Total user
- User aktif
- User segera berakhir
- User kedaluwarsa
- User dinonaktifkan
- User yang baru dibuat

Kartu ringkasan harus memiliki label, angka, ikon, dan penjelasan singkat. Klik kartu dapat memfilter daftar user bila memungkinkan.

### 9.2 Daftar user

Gunakan tabel responsif Vuetify dengan fitur:

- Pencarian berdasarkan nama atau email.
- Filter status: Semua, Aktif, Segera Berakhir, Kedaluwarsa, Belum Aktif, Dinonaktifkan.
- Pengurutan berdasarkan nama, tanggal dibuat, dan tanggal berakhir.
- Pagination sisi server bila jumlah user berpotensi besar.
- Avatar atau inisial nama.
- Nama dan email.
- Role.
- Status akun/langganan dengan chip berwarna dan teks yang jelas.
- Tanggal mulai langganan.
- Tanggal berakhir langganan.
- Sisa masa aktif, misalnya “23 hari lagi” atau “Berakhir 3 hari lalu”.
- Login terakhir.
- Aksi: lihat/edit, perpanjang, reset kata sandi, nonaktifkan/aktifkan.
- Keadaan kosong yang menjelaskan bahwa belum ada user dan menyediakan tombol **Tambah User**.
- Keadaan loading dengan skeleton/progress yang tidak menggeser layout secara berlebihan.
- Keadaan error dengan tombol coba lagi.

Warna status tidak boleh menjadi satu-satunya penanda. Chip wajib memiliki teks status.

### 9.3 Tambah user

Formulir **Tambah User** minimal berisi:

- Foto profil opsional melalui Cloudinary.
- Nama lengkap.
- Email login.
- Nomor telepon opsional.
- Kata sandi sementara atau tombol buat kata sandi sementara.
- Tanggal mulai langganan.
- Pilihan durasi cepat.
- Tanggal berakhir langganan.
- Status awal akun.
- Catatan internal opsional yang hanya terlihat Admin Utama.

Perilaku formulir:

1. Setiap field memiliki label dan teks bantuan yang menjelaskan kegunaannya.
2. Durasi default diambil dari `app_settings.default_subscription_days`.
3. Saat durasi cepat dipilih, tanggal berakhir diperbarui dan tetap dapat diubah manual.
4. Tampilkan ringkasan sebelum menyimpan, misalnya: “Akun aktif mulai 8 Desember 2026 sampai 7 Januari 2027.”
5. Validasi email, kata sandi, dan rentang tanggal sebelum dikirim.
6. Cegah klik ganda saat proses penyimpanan.
7. Bila email sudah digunakan, tampilkan pesan yang jelas kepada Admin Utama.
8. Setelah berhasil, tampilkan dialog sukses berisi email dan kata sandi sementara satu kali, dengan tombol salin.
9. Jelaskan bahwa user wajib mengganti kata sandi saat login pertama.
10. Jangan menyimpan kata sandi sementara di catatan internal atau audit log.

### 9.4 Edit dan perpanjang user

Admin Utama dapat:

- Mengubah nama, telepon, avatar, dan catatan internal.
- Mengubah tanggal mulai dan berakhir.
- Memperpanjang 7 hari, 30 hari, 90 hari, 6 bulan, atau 1 tahun.
- Menentukan tanggal berakhir manual.
- Menonaktifkan akun.
- Mengaktifkan kembali akun.
- Mereset kata sandi sementara.
- Melihat riwayat perubahan penting dari audit log.

Sebelum tindakan penting, tampilkan dialog konfirmasi yang menjelaskan dampaknya. Contoh:

> Nonaktifkan akun Budi? Budi tidak akan dapat masuk ke Layananku sampai akun diaktifkan kembali. Data akun tidak akan dihapus.

### 9.5 Ekspor user

Bila ekspor Excel diaktifkan menggunakan SheetJS:

1. Hanya Admin Utama yang dapat mengekspor.
2. Ekspor hanya kolom yang diperlukan: nama, email, telepon, role, status, tanggal mulai, tanggal berakhir, dan login terakhir.
3. Jangan ekspor kata sandi, token, catatan internal, atau secret.
4. Cegah formula injection pada sel yang diawali karakter berbahaya.
5. Catat aktivitas ekspor ke audit log bila memungkinkan.

---

## 10. Halaman Ganti Kata Sandi Pertama

Route yang disarankan:

```text
/change-password
```

Ketentuan:

1. User dengan `must_change_password = true` wajib diarahkan ke halaman ini setelah login.
2. Formulir berisi kata sandi baru dan konfirmasi kata sandi baru.
3. Tampilkan aturan kata sandi sebelum user mengetik, bukan hanya setelah error.
4. Sediakan tombol tampil/sembunyi kata sandi.
5. Kata sandi baru tidak boleh sama dengan kata sandi sementara.
6. Setelah berhasil, perbarui `must_change_password` menjadi `false` melalui RPC/Edge Function yang aman.
7. Arahkan user ke dashboard sesuai role.
8. Sediakan tombol keluar bila user tidak ingin melanjutkan.

---

## 11. Struktur Frontend yang Disarankan

Sesuaikan dengan struktur proyek yang sudah ada. Jangan membuat struktur baru yang bertabrakan dengan pola lama.

```text
frontend/src/
├── components/
│   ├── auth/
│   │   ├── AccountStatusDialog.vue
│   │   ├── LoginForm.vue
│   │   └── SubscriptionExpiryNotice.vue
│   └── admin/
│       ├── UserForm.vue
│       ├── UserStatusChip.vue
│       ├── SubscriptionPeriodField.vue
│       └── TemporaryPasswordDialog.vue
├── services/
│   ├── supabaseClient.js
│   ├── authService.js
│   ├── profileService.js
│   ├── adminUserService.js
│   └── cloudinaryService.js
├── store/
│   └── modules/
│       └── auth.js
├── router/
│   └── index.js
├── utils/
│   ├── dateTime.js
│   ├── subscriptionStatus.js
│   └── validation.js
└── views/
    ├── auth/
    │   ├── LoginView.vue
    │   └── ChangePasswordView.vue
    └── admin/
        ├── AdminDashboardView.vue
        ├── UserListView.vue
        ├── UserCreateView.vue
        ├── UserEditView.vue
        ├── SubscriptionSettingsView.vue
        └── AuditLogView.vue
```

Ketentuan kode frontend:

1. Komponen tampilan tidak boleh berisi seluruh logika Supabase secara berantakan. Pisahkan service, utilitas status langganan, dan state autentikasi.
2. Fungsi penentuan status langganan harus murni dan mudah diuji.
3. Format tanggal dipusatkan dalam satu utilitas.
4. Pesan error dari Supabase diterjemahkan menjadi pesan bahasa Indonesia yang aman dan mudah dipahami.
5. Jangan menampilkan pesan error mentah database kepada user biasa.
6. Route meta harus menandai kebutuhan autentikasi, role, dan masa langganan aktif.
7. Route guard harus menunggu pemulihan sesi selesai sebelum memutuskan redirect agar user yang sudah login tidak terlempar ke login saat refresh.
8. Hindari redirect loop antara login, ganti kata sandi, dan dashboard.

Contoh meta route:

```js
{
  path: '/admin/users',
  component: UserListView,
  meta: {
    requiresAuth: true,
    requiresActiveSubscription: true,
    roles: ['super_admin']
  }
}
```

---

## 12. PWA dan Keamanan Cache

Workbox PWA harus dikonfigurasi dengan hati-hati:

1. Jangan meng-cache response autentikasi, profil privat, daftar user, audit log, atau data SaaS sensitif.
2. Aset statis aplikasi boleh di-cache sesuai strategi PWA proyek.
3. Sediakan halaman offline yang menjelaskan bahwa koneksi diperlukan untuk login dan memuat data terbaru.
4. Saat versi aplikasi baru tersedia, tampilkan pemberitahuan pembaruan yang jelas.
5. User tidak boleh dapat membuka data privat dari cache setelah logout.
6. Setelah logout, bersihkan state aplikasi dan cache data privat yang berada dalam kendali aplikasi.

---

## 13. Standar UI/UX Profesional

Seluruh halaman wajib memenuhi standar berikut:

1. **Self-explanation design:** Judul, label, teks bantuan, status, dan tombol menjelaskan fungsi tanpa perlu pelatihan khusus.
2. **User friendly:** Alur pendek, bahasa sederhana, umpan balik jelas, dan pemulihan error mudah.
3. Konsisten dalam warna, tipografi, spacing, ikon, radius, elevasi, dan perilaku komponen.
4. Responsif untuk mobile, tablet, dan desktop.
5. Aksesibel sesuai WCAG 2.2 AA sebagai target minimum.
6. Semua tombol ikon memiliki label aksesibel dan tooltip bila maknanya tidak langsung jelas.
7. Status loading, kosong, error, dan sukses selalu ditangani.
8. Dialog konfirmasi menjelaskan objek yang terdampak dan akibat tindakan.
9. Notifikasi sukses/error menggunakan bahasa yang spesifik, bukan hanya “Berhasil” atau “Terjadi kesalahan”.
10. Hindari istilah teknis seperti token, RLS, service role, atau Edge Function pada antarmuka user biasa.
11. Gunakan format tanggal, angka, dan bahasa Indonesia secara konsisten.
12. Jangan menggunakan placeholder sebagai pengganti label.
13. Pastikan fokus keyboard terlihat dan urutan tab logis.
14. Pastikan kontras teks dan chip status memenuhi standar aksesibilitas.

---

## 14. Pengujian dan Kriteria Penerimaan

Implementasi dianggap selesai hanya bila seluruh skenario berikut terbukti bekerja:

### Autentikasi

- [ ] Tidak ada registrasi publik di UI maupun alur aplikasi.
- [ ] Admin Utama dapat login dan masuk ke dashboard admin.
- [ ] User aktif dapat login dan masuk ke dashboard user.
- [ ] Email/kata sandi salah menampilkan pesan umum yang aman.
- [ ] User kedaluwarsa tidak dapat masuk dan melihat popup masa langganan berakhir.
- [ ] User dinonaktifkan tidak dapat masuk dan melihat popup akun dinonaktifkan.
- [ ] User yang belum mulai masa aktifnya tidak dapat masuk dan melihat tanggal mulai.
- [ ] User yang segera kedaluwarsa tetap dapat login dan menerima peringatan yang jelas.
- [ ] User dengan kata sandi sementara wajib mengganti kata sandi sebelum masuk fitur utama.
- [ ] Refresh halaman tidak menyebabkan user aktif terlempar ke login secara keliru.
- [ ] Logout membersihkan sesi dan state privat.
- [ ] Bila masa langganan berakhir saat user sedang login, sesi diakhiri dan popup ditampilkan.

### Manajemen user

- [ ] Hanya Admin Utama yang dapat membuka menu Manajemen User.
- [ ] Admin Utama dapat membuat user baru.
- [ ] Email duplikat ditolak dengan pesan yang jelas.
- [ ] Admin Utama dapat mengatur tanggal mulai, durasi, dan tanggal berakhir.
- [ ] Admin Utama dapat memperpanjang user aktif dan user kedaluwarsa.
- [ ] Admin Utama dapat menonaktifkan dan mengaktifkan kembali user.
- [ ] Admin Utama dapat mereset kata sandi sementara.
- [ ] Admin Utama tidak dapat menonaktifkan atau mengakhiri akunnya sendiri.
- [ ] Daftar user dapat dicari, difilter, diurutkan, dan dipaginasi.
- [ ] Status dan sisa masa langganan tampil benar dalam zona waktu Asia/Jakarta.
- [ ] Aktivitas penting tercatat di audit log.

### Keamanan

- [ ] Row Level Security aktif pada tabel aplikasi.
- [ ] User biasa tidak dapat membaca profil user lain.
- [ ] User biasa tidak dapat mengubah role, status, atau masa langganannya melalui request langsung.
- [ ] User kedaluwarsa tidak dapat membaca/menulis data fitur SaaS melalui request langsung.
- [ ] Pembuatan user dan reset kata sandi hanya berhasil melalui Edge Function untuk Admin Utama.
- [ ] Service role key dan Cloudinary API secret tidak ada di frontend atau repository.
- [ ] Kata sandi tidak disimpan dalam tabel aplikasi, log, atau catatan internal.
- [ ] Cache PWA tidak menyimpan data privat setelah logout.

### Cloudinary

- [ ] Admin Utama/user yang berhak dapat mengunggah avatar yang valid.
- [ ] File bukan gambar dan file terlalu besar ditolak dengan pesan jelas.
- [ ] Avatar ditampilkan dalam ukuran teroptimasi.
- [ ] Avatar lama dibersihkan saat diganti.
- [ ] User tanpa avatar melihat inisial nama.
- [ ] Signed upload dibuat oleh server dan API secret tidak terekspos.

### Kualitas

- [ ] Tampilan login dan manajemen user responsif di mobile, tablet, dan desktop.
- [ ] Alur utama dapat digunakan dengan keyboard.
- [ ] Label, fokus, kontras, dan pesan error memenuhi target aksesibilitas.
- [ ] Lint dan build frontend lulus.
- [ ] Migrasi Supabase dapat dijalankan dari keadaan bersih.
- [ ] Edge Functions ter-deploy dan terverifikasi.
- [ ] Dokumentasi setup, environment variable, pembuatan Admin Utama pertama, dan deployment diperbarui.

Agent wajib menjalankan verifikasi yang relevan dan melaporkan hasil sebenarnya. Jangan mengklaim pengujian berhasil bila pengujian tersebut tidak dijalankan.

---

## 15. Urutan Implementasi yang Disarankan

1. Periksa struktur frontend, package, router, store, Vuetify, PWA, dan konfigurasi yang sudah ada.
2. Buat migrasi Supabase untuk `profiles`, `app_settings`, `audit_logs`, index, trigger, fungsi pembantu, dan Row Level Security.
3. Dokumentasikan pembuatan Admin Utama pertama secara aman.
4. Buat Edge Functions untuk pembuatan user, pengelolaan user, reset kata sandi, dan signature Cloudinary.
5. Buat Supabase client, auth service, profile service, dan Vuex auth module di frontend.
6. Buat halaman login, popup status akun, dan halaman ganti kata sandi pertama.
7. Buat route guard berdasarkan sesi, role, status akun, dan masa langganan.
8. Buat dashboard Admin Utama dan menu Manajemen User.
9. Buat formulir tambah/edit/perpanjang user.
10. Integrasikan unggahan avatar Cloudinary.
11. Buat pengaturan masa aktif dan audit log.
12. Periksa konfigurasi Workbox agar data privat tidak ter-cache.
13. Uji seluruh skenario pada bagian kriteria penerimaan.
14. Jalankan lint/build dan perbaiki seluruh error yang relevan.
15. Perbarui dokumentasi setup dan deployment.

---

## 16. Batasan yang Tidak Boleh Dilanggar

1. Jangan membuat registrasi publik.
2. Jangan membuat tabel kata sandi sendiri.
3. Jangan menaruh service role key atau Cloudinary API secret di frontend.
4. Jangan mengandalkan route guard frontend sebagai satu-satunya keamanan.
5. Jangan menonaktifkan Row Level Security agar implementasi terasa lebih mudah.
6. Jangan menghapus akun user hanya karena masa langganannya berakhir.
7. Jangan mengganti Vue, Vuetify, Vue Router, Vuex, Vue CLI, atau JavaScript frontend tanpa izin pengguna.
8. Jangan mengarang kontak bantuan, kredensial Admin Utama, URL Supabase, atau kredensial Cloudinary.
9. Jangan mengklaim selesai sebelum alur login aktif, kedaluwarsa, dinonaktifkan, dan manajemen user terverifikasi.
10. Jangan mengubah file yang tidak relevan dengan tugas ini.

---

## 17. Kewajiban Agent

Agent yang mengerjakan spesifikasi ini wajib membaca, memahami, dan menaati seluruh aturan dalam file `layananku\docs\agent-rules.md` sebelum mulai bekerja, selama implementasi, dan sebelum menyatakan pekerjaan selesai. Bila terdapat perbedaan antara kebiasaan umum agent dan aturan dalam file tersebut, agent harus mengikuti `layananku\docs\agent-rules.md` selama tidak bertentangan dengan instruksi eksplisit pengguna pada tugas ini.
