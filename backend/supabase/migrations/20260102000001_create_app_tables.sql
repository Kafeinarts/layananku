-- Layananku — tabel aplikasi utama: customers, tickets, catalog, transactions,
--             events, staff, mitras, projects, prospects, kanban_boards, kanban_tasks
-- Jalankan di Supabase SQL Editor atau lewat `supabase db push`.
-- Pastikan migration 20260101000001 sudah diterapkan terlebih dahulu
-- (fungsi public.set_updated_at() dan public.is_super_admin() harus sudah ada).

-- ============================================================
-- 1. Tabel customers
-- ============================================================
create table if not exists public.customers (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users(id) on delete cascade,
  name        text        not null,
  company     text,
  type        text        not null default 'personal'
                check (type in ('personal', 'business')),
  category    text        not null default 'Umum',
  email       text,
  phone       text,
  address     text,
  notes       text,
  status      text        not null default 'active'
                check (status in ('prospect', 'active', 'inactive')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists customers_user_id_idx on public.customers(user_id);

drop trigger if exists customers_set_updated_at on public.customers;
create trigger customers_set_updated_at
  before update on public.customers
  for each row execute function public.set_updated_at();

alter table public.customers enable row level security;

drop policy if exists customers_select on public.customers;
create policy customers_select on public.customers for select to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

drop policy if exists customers_insert on public.customers;
create policy customers_insert on public.customers for insert to authenticated
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists customers_update on public.customers;
create policy customers_update on public.customers for update to authenticated
  using (user_id = auth.uid() or public.is_super_admin())
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists customers_delete on public.customers;
create policy customers_delete on public.customers for delete to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

-- ============================================================
-- 2. Tabel tickets
-- ============================================================
create table if not exists public.tickets (
  id           uuid        primary key default gen_random_uuid(),
  user_id      uuid        not null references auth.users(id) on delete cascade,
  code         text        not null,
  customer_id  uuid        references public.customers(id) on delete set null,
  subject      text        not null,
  description  text,
  channel      text        not null default 'portal'
                 check (channel in ('portal', 'email', 'phone', 'whatsapp', 'walk_in', 'social')),
  priority     text        not null default 'medium'
                 check (priority in ('low', 'medium', 'high', 'urgent')),
  status       text        not null default 'open'
                 check (status in ('open', 'in_progress', 'waiting', 'resolved', 'closed')),
  assignee     text,
  due_date     date,
  resolution   text,
  notes        jsonb       not null default '[]'::jsonb,
  resolved_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists tickets_user_id_idx    on public.tickets(user_id);
create index if not exists tickets_customer_id_idx on public.tickets(customer_id);
create index if not exists tickets_status_idx      on public.tickets(status);

drop trigger if exists tickets_set_updated_at on public.tickets;
create trigger tickets_set_updated_at
  before update on public.tickets
  for each row execute function public.set_updated_at();

alter table public.tickets enable row level security;

drop policy if exists tickets_select on public.tickets;
create policy tickets_select on public.tickets for select to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

drop policy if exists tickets_insert on public.tickets;
create policy tickets_insert on public.tickets for insert to authenticated
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists tickets_update on public.tickets;
create policy tickets_update on public.tickets for update to authenticated
  using (user_id = auth.uid() or public.is_super_admin())
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists tickets_delete on public.tickets;
create policy tickets_delete on public.tickets for delete to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

-- ============================================================
-- 3. Tabel catalog
-- ============================================================
create table if not exists public.catalog (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users(id) on delete cascade,
  name        text        not null,
  type        text        not null default 'product'
                check (type in ('product', 'service')),
  sku         text,
  category    text        not null default 'Umum',
  unit        text        not null default 'pcs',
  price       numeric     not null default 0 check (price >= 0),
  cost        numeric     not null default 0 check (cost >= 0),
  stock       integer     not null default 0 check (stock >= 0),
  active      boolean     not null default true,
  description text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists catalog_user_id_idx on public.catalog(user_id);
create index if not exists catalog_type_idx    on public.catalog(type);
create index if not exists catalog_active_idx  on public.catalog(active);

drop trigger if exists catalog_set_updated_at on public.catalog;
create trigger catalog_set_updated_at
  before update on public.catalog
  for each row execute function public.set_updated_at();

alter table public.catalog enable row level security;

drop policy if exists catalog_select on public.catalog;
create policy catalog_select on public.catalog for select to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

drop policy if exists catalog_insert on public.catalog;
create policy catalog_insert on public.catalog for insert to authenticated
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists catalog_update on public.catalog;
create policy catalog_update on public.catalog for update to authenticated
  using (user_id = auth.uid() or public.is_super_admin())
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists catalog_delete on public.catalog;
create policy catalog_delete on public.catalog for delete to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

-- ============================================================
-- 4. Tabel transactions
-- ============================================================
-- Tidak ada updated_at — transaksi tidak diedit setelah dibuat.
create table if not exists public.transactions (
  id             uuid        primary key default gen_random_uuid(),
  user_id        uuid        not null references auth.users(id) on delete cascade,
  invoice        text        not null,
  customer_id    uuid        references public.customers(id) on delete set null,
  items          jsonb       not null default '[]'::jsonb,
  subtotal       numeric     not null default 0,
  discount       numeric     not null default 0,
  tax            numeric     not null default 0,
  total          numeric     not null default 0,
  payment_method text        not null default 'cash'
                   check (payment_method in ('cash', 'qris', 'debit', 'transfer', 'ewallet')),
  paid_amount    numeric     not null default 0,
  change_amount  numeric     not null default 0,
  notes          text,
  cashier        text,
  created_at     timestamptz not null default now()
);

create index if not exists transactions_user_id_idx on public.transactions(user_id);

alter table public.transactions enable row level security;

drop policy if exists transactions_select on public.transactions;
create policy transactions_select on public.transactions for select to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

drop policy if exists transactions_insert on public.transactions;
create policy transactions_insert on public.transactions for insert to authenticated
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists transactions_update on public.transactions;
create policy transactions_update on public.transactions for update to authenticated
  using (user_id = auth.uid() or public.is_super_admin())
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists transactions_delete on public.transactions;
create policy transactions_delete on public.transactions for delete to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

-- ============================================================
-- 5. Tabel events
-- ============================================================
create table if not exists public.events (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users(id) on delete cascade,
  title       text        not null,
  date        date        not null,
  start_time  text,
  end_time    text,
  all_day     boolean     not null default false,
  category    text        not null default 'other'
                check (category in ('meeting', 'deadline', 'maintenance', 'support', 'sales', 'other')),
  description text,
  location    text,
  color       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists events_user_id_idx on public.events(user_id);
create index if not exists events_date_idx    on public.events(date);

drop trigger if exists events_set_updated_at on public.events;
create trigger events_set_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

alter table public.events enable row level security;

drop policy if exists events_select on public.events;
create policy events_select on public.events for select to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

drop policy if exists events_insert on public.events;
create policy events_insert on public.events for insert to authenticated
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists events_update on public.events;
create policy events_update on public.events for update to authenticated
  using (user_id = auth.uid() or public.is_super_admin())
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists events_delete on public.events;
create policy events_delete on public.events for delete to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

-- ============================================================
-- 6. Tabel staff
-- ============================================================
create table if not exists public.staff (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users(id) on delete cascade,
  name        text        not null,
  division    text,
  position    text,
  phone       text,
  email       text,
  address     text,
  join_date   date,
  status      text        not null default 'active'
                check (status in ('active', 'inactive', 'resigned')),
  photo_url   text,
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists staff_user_id_idx on public.staff(user_id);

drop trigger if exists staff_set_updated_at on public.staff;
create trigger staff_set_updated_at
  before update on public.staff
  for each row execute function public.set_updated_at();

alter table public.staff enable row level security;

drop policy if exists staff_select on public.staff;
create policy staff_select on public.staff for select to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

drop policy if exists staff_insert on public.staff;
create policy staff_insert on public.staff for insert to authenticated
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists staff_update on public.staff;
create policy staff_update on public.staff for update to authenticated
  using (user_id = auth.uid() or public.is_super_admin())
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists staff_delete on public.staff;
create policy staff_delete on public.staff for delete to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

-- ============================================================
-- 7. Tabel mitras
-- ============================================================
create table if not exists public.mitras (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users(id) on delete cascade,
  name        text        not null,
  type        text        not null default 'business'
                check (type in ('personal', 'business')),
  company     text,
  jenis       text,
  usaha       text,
  phone       text,
  email       text,
  address     text,
  status      text        not null default 'prospect'
                check (status in ('prospect', 'active', 'inactive')),
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists mitras_user_id_idx on public.mitras(user_id);

drop trigger if exists mitras_set_updated_at on public.mitras;
create trigger mitras_set_updated_at
  before update on public.mitras
  for each row execute function public.set_updated_at();

alter table public.mitras enable row level security;

drop policy if exists mitras_select on public.mitras;
create policy mitras_select on public.mitras for select to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

drop policy if exists mitras_insert on public.mitras;
create policy mitras_insert on public.mitras for insert to authenticated
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists mitras_update on public.mitras;
create policy mitras_update on public.mitras for update to authenticated
  using (user_id = auth.uid() or public.is_super_admin())
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists mitras_delete on public.mitras;
create policy mitras_delete on public.mitras for delete to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

-- ============================================================
-- 8. Tabel projects
-- ============================================================
create table if not exists public.projects (
  id           uuid        primary key default gen_random_uuid(),
  user_id      uuid        not null references auth.users(id) on delete cascade,
  code         text        not null,
  name         text        not null,
  mitra_id     uuid        references public.mitras(id) on delete set null,
  staff_id     uuid        references public.staff(id) on delete set null,
  type         text,
  status       text        not null default 'proposal'
                 check (status in ('proposal', 'ongoing', 'revision', 'done', 'cancelled', 'on_hold')),
  start_date   date,
  end_date     date,
  description  text,
  features     jsonb       not null default '[]'::jsonb,
  payments     jsonb       not null default '[]'::jsonb,
  discount     numeric     not null default 0,
  tax_percent  numeric     not null default 0,
  hosted_by    text        not null default 'mitra'
                 check (hosted_by in ('mitra', 'kita')),
  hosting      jsonb,
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists projects_user_id_idx  on public.projects(user_id);
create index if not exists projects_mitra_id_idx on public.projects(mitra_id);
create index if not exists projects_staff_id_idx on public.projects(staff_id);
create index if not exists projects_status_idx   on public.projects(status);

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

alter table public.projects enable row level security;

drop policy if exists projects_select on public.projects;
create policy projects_select on public.projects for select to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

drop policy if exists projects_insert on public.projects;
create policy projects_insert on public.projects for insert to authenticated
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists projects_update on public.projects;
create policy projects_update on public.projects for update to authenticated
  using (user_id = auth.uid() or public.is_super_admin())
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists projects_delete on public.projects;
create policy projects_delete on public.projects for delete to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

-- ============================================================
-- 9. Tabel prospects
-- ============================================================
create table if not exists public.prospects (
  id             uuid        primary key default gen_random_uuid(),
  user_id        uuid        not null references auth.users(id) on delete cascade,
  name           text        not null,
  company        text,
  phone          text,
  email          text,
  interest       text,
  status         text        not null default 'new'
                   check (status in ('new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost')),
  source         text,
  notes          text,
  follow_up_date date,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists prospects_user_id_idx on public.prospects(user_id);
create index if not exists prospects_status_idx  on public.prospects(status);

drop trigger if exists prospects_set_updated_at on public.prospects;
create trigger prospects_set_updated_at
  before update on public.prospects
  for each row execute function public.set_updated_at();

alter table public.prospects enable row level security;

drop policy if exists prospects_select on public.prospects;
create policy prospects_select on public.prospects for select to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

drop policy if exists prospects_insert on public.prospects;
create policy prospects_insert on public.prospects for insert to authenticated
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists prospects_update on public.prospects;
create policy prospects_update on public.prospects for update to authenticated
  using (user_id = auth.uid() or public.is_super_admin())
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists prospects_delete on public.prospects;
create policy prospects_delete on public.prospects for delete to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

-- ============================================================
-- 10. Tabel kanban_boards
-- ============================================================
create table if not exists public.kanban_boards (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users(id) on delete cascade,
  name        text        not null,
  color       text        not null default 'primary',
  sort_order  integer     not null default 0,
  columns     jsonb       not null default '[]'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists kanban_boards_user_id_idx on public.kanban_boards(user_id);

drop trigger if exists kanban_boards_set_updated_at on public.kanban_boards;
create trigger kanban_boards_set_updated_at
  before update on public.kanban_boards
  for each row execute function public.set_updated_at();

alter table public.kanban_boards enable row level security;

drop policy if exists kanban_boards_select on public.kanban_boards;
create policy kanban_boards_select on public.kanban_boards for select to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

drop policy if exists kanban_boards_insert on public.kanban_boards;
create policy kanban_boards_insert on public.kanban_boards for insert to authenticated
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists kanban_boards_update on public.kanban_boards;
create policy kanban_boards_update on public.kanban_boards for update to authenticated
  using (user_id = auth.uid() or public.is_super_admin())
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists kanban_boards_delete on public.kanban_boards;
create policy kanban_boards_delete on public.kanban_boards for delete to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

-- ============================================================
-- 11. Tabel kanban_tasks
-- ============================================================
create table if not exists public.kanban_tasks (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users(id) on delete cascade,
  board_id    uuid        not null references public.kanban_boards(id) on delete cascade,
  column_id   text        not null,
  title       text        not null,
  description text,
  deadline    date,
  todos       jsonb       not null default '[]'::jsonb,
  sort_order  integer     not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists kanban_tasks_user_id_idx  on public.kanban_tasks(user_id);
create index if not exists kanban_tasks_board_id_idx on public.kanban_tasks(board_id);

drop trigger if exists kanban_tasks_set_updated_at on public.kanban_tasks;
create trigger kanban_tasks_set_updated_at
  before update on public.kanban_tasks
  for each row execute function public.set_updated_at();

alter table public.kanban_tasks enable row level security;

drop policy if exists kanban_tasks_select on public.kanban_tasks;
create policy kanban_tasks_select on public.kanban_tasks for select to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

drop policy if exists kanban_tasks_insert on public.kanban_tasks;
create policy kanban_tasks_insert on public.kanban_tasks for insert to authenticated
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists kanban_tasks_update on public.kanban_tasks;
create policy kanban_tasks_update on public.kanban_tasks for update to authenticated
  using (user_id = auth.uid() or public.is_super_admin())
  with check (user_id = auth.uid() or public.is_super_admin());

drop policy if exists kanban_tasks_delete on public.kanban_tasks;
create policy kanban_tasks_delete on public.kanban_tasks for delete to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

-- ============================================================
-- 12. Fungsi RPC — generator kode berurutan per user
-- ============================================================
-- Mengambil nomor urut berikutnya untuk tickets (TK-XXXX),
-- projects (PRJ-XXXX), dan transactions (INV-XXXX).
-- Memanfaatkan regex '\d+$' untuk mengekstrak angka di akhir kode.
create or replace function public.next_code(p_user_id uuid, p_table text, p_prefix text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  max_num integer := 0;
begin
  if p_table = 'tickets' then
    select coalesce(max(cast(substring(code from '\d+$') as integer)), 0)
    into max_num from public.tickets where user_id = p_user_id;
  elsif p_table = 'projects' then
    select coalesce(max(cast(substring(code from '\d+$') as integer)), 0)
    into max_num from public.projects where user_id = p_user_id;
  elsif p_table = 'transactions' then
    select coalesce(max(cast(substring(invoice from '\d+$') as integer)), 0)
    into max_num from public.transactions where user_id = p_user_id;
  end if;
  return p_prefix || '-' || lpad(cast(max_num + 1 as text), 4, '0');
end;
$$;

grant execute on function public.next_code(uuid, text, text) to authenticated;
