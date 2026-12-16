-- Seed Layananku
-- Pastikan migrasi utama sudah dijalankan terlebih dahulu.

insert into public.app_settings (id) values (1) on conflict (id) do nothing;

-- ============================================================
-- PEMBUATAN ADMIN UTAMA PERTAMA (dilakukan manual, sekali saja)
-- ============================================================
-- 1. Buat user baru lewat Supabase Dashboard → Authentication → Add user
--    (isi email + password kuat, auto-confirm = ON).
-- 2. Salin UUID user tersebut (Authentication → Users → kolom User ID).
-- 3. Jalankan SQL berikut, ganti nilai di dalam tanda kurung:
--
-- insert into public.profiles (
--   id, full_name, email, role, account_status,
--   subscription_start_at, subscription_end_at, must_change_password
-- ) values (
--   '<uuid-user-admin>', '<Nama Admin Utama>', '<email-admin>',
--   'super_admin', 'active',
--   now(), now() + interval '100 years', false
-- );
--
-- 4. Jangan pernah menyimpan password di SQL ini. Ganti password lewat
--    Supabase Dashboard atau alur reset resmi.
