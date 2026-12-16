-- Layananku — skema autentikasi, profil, langganan, dan audit
-- Jalankan di Supabase SQL Editor atau lewat `supabase db push`.

-- ============================================================
-- 1. Tabel profiles
-- ============================================================
create table if not exists public.profiles (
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

create index if not exists profiles_role_idx on public.profiles(role);
create index if not exists profiles_account_status_idx on public.profiles(account_status);
create index if not exists profiles_subscription_end_idx on public.profiles(subscription_end_at);
create index if not exists profiles_full_name_idx on public.profiles(lower(full_name));
create index if not exists profiles_email_lower_idx on public.profiles(lower(email));

-- updated_at otomatis
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ============================================================
-- 2. Tabel app_settings (satu baris)
-- ============================================================
create table if not exists public.app_settings (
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

drop trigger if exists app_settings_set_updated_at on public.app_settings;
create trigger app_settings_set_updated_at
  before update on public.app_settings
  for each row execute function public.set_updated_at();

insert into public.app_settings (id) values (1) on conflict (id) do nothing;

-- ============================================================
-- 3. Tabel audit_logs
-- ============================================================
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  target_user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_created_at_idx on public.audit_logs(created_at desc);
create index if not exists audit_logs_action_idx on public.audit_logs(action);
create index if not exists audit_logs_actor_idx on public.audit_logs(actor_id);

-- ============================================================
-- 4. Fungsi pembantu (security definer, search_path aman)
-- ============================================================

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

-- Dapat mengakses fitur SaaS: Admin Utama aktif ATAU user berlangganan aktif.
create or replace function public.can_use_app()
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
      and (
        role = 'super_admin'
        or (subscription_start_at <= now() and subscription_end_at > now())
      )
  );
$$;

-- Catat login terakhir (dipanggil setelah autentikasi berhasil).
create or replace function public.update_last_login()
returns void
language sql
security definer
set search_path = public
as $$
  update public.profiles
  set last_login_at = now()
  where id = auth.uid();
$$;

-- Tandai kata sandi telah diganti sendiri oleh user.
create or replace function public.complete_password_change()
returns void
language sql
security definer
set search_path = public
as $$
  update public.profiles
  set must_change_password = false
  where id = auth.uid();
$$;

-- ============================================================
-- 5. Row Level Security
-- ============================================================

alter table public.profiles enable row level security;
alter table public.app_settings enable row level security;
alter table public.audit_logs enable row level security;

-- profiles: baca profil sendiri ATAU semua profil oleh Admin Utama
drop policy if exists profiles_select_self on public.profiles;
create policy profiles_select_self
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_super_admin());

-- profiles: user hanya boleh mengubah kolom aman miliknya sendiri.
-- Kolom terlarang dilindungi lewat trigger di bawah.
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Tidak ada policy insert/delete untuk user biasa:
-- pembuatan dan penghapusan user hanya lewat Edge Function (service role).

-- Trigger perlindungan kolom: tolak perubahan kolom sensitif oleh user sendiri
-- (service role mem-bypass RLS dan trigger ini tetap berjalan; kolom _changed divalidasi).
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_is_admin boolean;
begin
  -- Lewati pemeriksaan bila dipanggil oleh service role (tidak ada auth.uid)
  if auth.uid() is null then
    return new;
  end if;

  select public.is_super_admin() into actor_is_admin;

  if not actor_is_admin then
    if new.role is distinct from old.role
      or new.account_status is distinct from old.account_status
      or new.subscription_start_at is distinct from old.subscription_start_at
      or new.subscription_end_at is distinct from old.subscription_end_at
      or new.must_change_password is distinct from old.must_change_password
      or new.email is distinct from old.email
      or new.created_by is distinct from old.created_by
      or new.internal_notes is distinct from old.internal_notes
      or new.id is distinct from old.id then
      raise exception 'Kolom ini tidak dapat diubah oleh user.'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_protect_columns on public.profiles;
create trigger profiles_protect_columns
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- app_settings: baca oleh semua user terautentikasi (untuk popup & durasi default),
-- ubah hanya oleh Admin Utama.
drop policy if exists app_settings_select on public.app_settings;
create policy app_settings_select
  on public.app_settings for select
  to authenticated
  using (true);

drop policy if exists app_settings_admin_update on public.app_settings;
create policy app_settings_admin_update
  on public.app_settings for update
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- audit_logs: baca hanya Admin Utama; insert via service role.
drop policy if exists audit_logs_admin_select on public.audit_logs;
create policy audit_logs_admin_select
  on public.audit_logs for select
  to authenticated
  using (public.is_super_admin());

-- ============================================================
-- 6. RPC waktu server (acuan kedaluwarsa, tidak percaya jam perangkat)
-- ============================================================
create or replace function public.now_iso()
returns timestamptz
language sql
stable
security definer
set search_path = public
as $$
  select now();
$$;

grant execute on function public.now_iso() to authenticated;
