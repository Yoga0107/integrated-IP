-- ============================================================================
-- IPIS - Industrial Performance Integrated System (PostgreSQL 13+)
-- Dijalankan lewat: npm run db:setup   (idempotent; juga meng-upgrade skema v3)
--
-- Arsitektur data (schema Postgres = lapisan):
--   core.*  MASTER INTI + sistem. Dipakai bersama semua modul. Satu sumber kebenaran.
--           modules, users (= PIC), user_module_access, sessions
--   ipm.*   KHUSUS modul IP Masterplan (prefix schema = id modul).
--           sheets               -> master sheet (IP / DP / dst.)
--           activities           -> master modul (hierarki aktivitas, punya sheet_id)
--           schedule_entries     -> TRANSAKSI (Plan/Actual per aktivitas per bulan)
--           schedule_entry_pics  -> relasi transaksi <-> master user (PIC)
--   itm.*   KHUSUS modul IP Task Management.
--           sheets               -> master sheet (IP / DP / dst.)
--           statuses             -> master/lookup status tugas
--           tasks                -> master modul (hierarki tugas)
--           task_checklist_items -> detail tugas (checklist)
--           task_pics            -> relasi tugas <-> master user (PIC)
--           task_segments        -> TRANSAKSI (jam kerja harian per tugas)
--   inb.*   KHUSUS modul Integrated Notebook (catatan + tombol link Meet/Drive/dst.).
--           notes                -> catatan bersama
--           note_links           -> link (tombol) per catatan
-- Aturan: modul baru membuat schema sendiri; data orang/PIC SELALU merujuk core.users.
-- ============================================================================

create schema if not exists core;
create schema if not exists ipm;
comment on schema core is 'Master data inti & sistem, dipakai lintas modul';
comment on schema ipm  is 'Modul IP Masterplan: master + transaksi spesifik modul';

-- ---------- Upgrade dari skema v3: pindahkan tabel lama dari public ke core ----------
do $$
begin
  if to_regclass('public.users') is not null and to_regclass('core.users') is null then
    alter table public.users set schema core;
  end if;
  if to_regclass('public.sessions') is not null and to_regclass('core.sessions') is null then
    alter table public.sessions set schema core;
  end if;
end $$;

create or replace function core.set_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end; $$ language plpgsql;

-- ============================ CORE: MASTER ==================================

-- Registri modul. Modul baru: tambahkan satu baris di bawah (id = id di lib/modules.js).
--   admin_only = true -> hanya admin; tidak bisa diberikan ke user biasa (dijaga trigger di bawah).
--   everyone   = true -> semua user yang login boleh membuka (mis. Profile); tidak masuk pengaturan akses per user.
create table if not exists core.modules (
  id         text    primary key check (id ~ '^[a-z0-9-]+$'),
  name       text    not null,
  is_active  boolean not null default true,
  admin_only boolean not null default false,
  everyone   boolean not null default false
);
alter table core.modules add column if not exists admin_only boolean not null default false;
alter table core.modules add column if not exists everyone   boolean not null default false;
insert into core.modules (id, name, admin_only, everyone) values
  ('ip-masterplan',      'Masterplan',      false, false),
  ('ip-task-management', 'Task Management', false, false),
  ('integrated-notebook', 'Integrated Notebook', false, false),
  ('profile',            'Profile',            false, true),
  ('user-management',    'User Management',    true,  false)
on conflict (id) do update set name = excluded.name, admin_only = excluded.admin_only, everyone = excluded.everyone;

-- Master orang. Satu baris = satu orang = satu inisial (PIC) di seluruh sistem.
--   * password_hash terisi  -> punya akses login (email wajib)
--   * password_hash NULL    -> hanya PIC (bisa dipilih di modul, tidak bisa login)
create table if not exists core.users (
  id                   uuid        primary key default gen_random_uuid(),
  initials             text,
  full_name            text        not null default '',
  email                text,
  password_hash        text,
  role                 text        not null default 'user' check (role in ('admin', 'user')),
  must_change_password boolean     not null default true,
  disabled             boolean     not null default false,
  failed_attempts      integer     not null default 0,
  locked_until         timestamptz,
  last_login_at        timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

-- (upgrade v3) kolom baru & pelonggaran constraint
alter table core.users add column if not exists initials text;
alter table core.users alter column email drop not null;
alter table core.users alter column password_hash drop not null;

-- (upgrade v3) isi inisial awal dari nama/email untuk baris lama
with src as (
  select id, case when length(l) < 2 then rpad(l, 2, 'X') else l end as b
  from (
    select id, upper(left(regexp_replace(coalesce(nullif(full_name, ''), split_part(email, '@', 1), ''), '[^A-Za-z]', '', 'g'), 3)) as l
    from core.users where initials is null
  ) t
), numbered as (
  select id, b, row_number() over (partition by b order by id) as rn from src
)
update core.users u
   set initials = case when n.rn = 1 then n.b else n.b || n.rn::text end
  from numbered n where u.id = n.id;

alter table core.users alter column initials set not null;
alter table core.users drop constraint if exists users_initials_chk;
alter table core.users add  constraint users_initials_chk check (initials ~ '^[A-Z0-9]{2,6}$');
alter table core.users drop constraint if exists users_login_chk;
alter table core.users add  constraint users_login_chk check (password_hash is null or email is not null);

create unique index if not exists users_initials_key on core.users (initials);
create unique index if not exists users_email_key    on core.users (lower(email));

-- (upgrade v3.1) Informasi tambahan profil. Semua kolom NULLABLE: admin tidak wajib mengisi saat membuat user.
-- User diingatkan (tanpa diblokir) untuk melengkapinya lewat modul Profile. Daftar field: lib/profile-fields.js
alter table core.users add column if not exists employee_id text;
alter table core.users add column if not exists job_title   text;
alter table core.users add column if not exists department  text;
alter table core.users add column if not exists phone       text;
alter table core.users add column if not exists birth_date  date;
alter table core.users drop constraint if exists users_profile_chk;
alter table core.users add  constraint users_profile_chk check (
  char_length(employee_id) <= 30 and char_length(job_title) <= 100 and
  char_length(department) <= 100 and char_length(phone) <= 20 and
  (birth_date is null or birth_date >= date '1900-01-01')
);

drop trigger if exists users_updated_at on core.users;
create trigger users_updated_at before update on core.users
for each row execute function core.set_updated_at();

-- Hak akses modul per user (menggantikan kolom array users.modules)
create table if not exists core.user_module_access (
  user_id   uuid not null references core.users (id)   on delete cascade,
  module_id text not null references core.modules (id) on delete cascade,
  primary key (user_id, module_id)
);

-- (upgrade v3) pindahkan isi kolom array lama ke tabel relasi lalu hapus kolomnya
do $$
begin
  if exists (select 1 from information_schema.columns
              where table_schema = 'core' and table_name = 'users' and column_name = 'modules') then
    insert into core.user_module_access (user_id, module_id)
    select u.id, m from core.users u, unnest(u.modules) as m
     where exists (select 1 from core.modules x where x.id = m)
    on conflict do nothing;
    alter table core.users drop column modules;
  end if;
end $$;

-- Modul admin-only / untuk-semua-user tidak boleh tercatat sebagai akses per user (aksesnya sudah implisit)
delete from core.user_module_access a using core.modules m where m.id = a.module_id and (m.admin_only or m.everyone);

create or replace function core.reject_admin_only_module() returns trigger as $$
begin
  if exists (select 1 from core.modules where id = new.module_id and (admin_only or everyone)) then
    raise exception 'Module % has implicit access and cannot be assigned to users', new.module_id using errcode = '23514';
  end if;
  return new;
end; $$ language plpgsql;

drop trigger if exists user_module_access_admin_only on core.user_module_access;
create trigger user_module_access_admin_only before insert or update on core.user_module_access
for each row execute function core.reject_admin_only_module();

-- ============================ CORE: SISTEM ==================================
create table if not exists core.sessions (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references core.users (id) on delete cascade,
  token_hash text        not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_idx on core.sessions (user_id);

-- ======================= IPM: MODUL IP MASTERPLAN ===========================

-- MASTER modul: hierarki aktivitas
create table if not exists ipm.activities (
  id          integer     primary key check (id between 1 and 9999),
  parent_id   integer     references ipm.activities (id) on delete cascade,
  name        text        not null default '',
  remarks     text        not null default '',
  is_expanded boolean     not null default true,
  sort_order  integer     not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists activities_parent_idx on ipm.activities (parent_id);
create index if not exists activities_sort_idx   on ipm.activities (sort_order);

-- TRANSAKSI: satu baris = satu aktivitas (leaf) pada satu bulan, Plan atau Actual
create table if not exists ipm.schedule_entries (
  id          bigint      generated always as identity primary key,
  activity_id integer     not null references ipm.activities (id) on delete cascade,
  kind        text        not null check (kind in ('plan', 'actual')),
  period      date        not null check (extract(day from period) = 1),  -- tanggal 1 bulan terkait
  remarks     text        not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (activity_id, kind, period)
);
create index if not exists schedule_entries_period_idx on ipm.schedule_entries (period);

-- Relasi transaksi <-> master orang (PIC). User tidak pernah dihapus (hanya dinonaktifkan).
create table if not exists ipm.schedule_entry_pics (
  entry_id bigint not null references ipm.schedule_entries (id) on delete cascade,
  user_id  uuid   not null references core.users (id)           on delete restrict,
  primary key (entry_id, user_id)
);
create index if not exists schedule_entry_pics_user_idx on ipm.schedule_entry_pics (user_id);

-- ---------- Sheet (pemisah Industrial Performance / Digital Production, dst.) ----------
-- Setiap aktivitas milik tepat satu sheet. Sheet bisa ditambah/diubah/dihapus dari UI.
create table if not exists ipm.sheets (
  id         integer     primary key check (id between 1 and 999),
  name       text        not null check (length(btrim(name)) between 1 and 60),
  sort_order integer     not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
insert into ipm.sheets (id, name, sort_order) values
  (1, 'Industrial Performance', 1), (2, 'Digital Production', 2)
on conflict (id) do nothing;
alter table ipm.activities add column if not exists sheet_id integer not null default 1 references ipm.sheets (id) on delete cascade;
create index if not exists activities_sheet_idx on ipm.activities (sheet_id);
drop trigger if exists sheets_updated_at on ipm.sheets;
create trigger sheets_updated_at before update on ipm.sheets
for each row execute function core.set_updated_at();

drop trigger if exists activities_updated_at on ipm.activities;
create trigger activities_updated_at before update on ipm.activities
for each row execute function core.set_updated_at();
drop trigger if exists schedule_entries_updated_at on ipm.schedule_entries;
create trigger schedule_entries_updated_at before update on ipm.schedule_entries
for each row execute function core.set_updated_at();

-- ===================== ITM: MODUL IP TASK MANAGEMENT ========================
create schema if not exists itm;
comment on schema itm is 'Modul IP Task Management: master + transaksi spesifik modul';

-- Lookup status tugas (label diterjemahkan di UI; urutan = sort_order)
create table if not exists itm.statuses (
  code       text    primary key,
  sort_order integer not null
);
insert into itm.statuses (code, sort_order) values
  ('plan', 1), ('todo', 2), ('on-progress', 3), ('waiting', 4),
  ('in-review', 5), ('done', 6), ('postponed', 7), ('cancelled', 8)
on conflict (code) do update set sort_order = excluded.sort_order;

-- MASTER modul: hierarki tugas. Tugas paling bawah (leaf) memiliki PIC/tenggat/status/checklist/jam kerja.
create table if not exists itm.tasks (
  id          integer     primary key check (id between 1 and 9999),
  parent_id   integer     references itm.tasks (id) on delete cascade,
  name        text        not null default '',
  remarks     text        not null default '',
  due_date    date,
  status      text        references itm.statuses (code),   -- NULL = tanpa status
  is_expanded boolean     not null default true,
  sort_order  integer     not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists tasks_parent_idx on itm.tasks (parent_id);
create index if not exists tasks_sort_idx   on itm.tasks (sort_order);
create index if not exists tasks_due_idx    on itm.tasks (due_date);
create index if not exists tasks_status_idx on itm.tasks (status);

create table if not exists itm.task_checklist_items (
  id           bigint  generated always as identity primary key,
  task_id      integer not null references itm.tasks (id) on delete cascade,
  text         text    not null,
  is_completed boolean not null default false,
  sort_order   integer not null default 0
);
create index if not exists task_checklist_task_idx on itm.task_checklist_items (task_id, sort_order);

-- Relasi tugas <-> master orang (PIC). User tidak pernah dihapus (hanya dinonaktifkan).
create table if not exists itm.task_pics (
  task_id integer not null references itm.tasks (id) on delete cascade,
  user_id uuid    not null references core.users (id) on delete restrict,
  primary key (task_id, user_id)
);
create index if not exists task_pics_user_idx on itm.task_pics (user_id);

-- TRANSAKSI: satu baris = jam kerja satu tugas pada satu tanggal
create table if not exists itm.task_segments (
  id         bigint        generated always as identity primary key,
  task_id    integer       not null references itm.tasks (id) on delete cascade,
  work_date  date          not null,
  hours      numeric(5, 2) not null check (hours >= 0 and hours <= 24),
  remarks    text          not null default '',
  created_at timestamptz   not null default now(),
  updated_at timestamptz   not null default now(),
  unique (task_id, work_date)
);
create index if not exists task_segments_date_idx on itm.task_segments (work_date);

-- Sheet (pemisah Industrial Performance / Digital Production, dst.). Tugas utama (root) milik satu sheet;
-- seluruh sub-tugasnya otomatis ikut sheet root-nya (divalidasi di API).
create table if not exists itm.sheets (
  id         integer     primary key check (id between 1 and 999),
  name       text        not null check (length(btrim(name)) between 1 and 60),
  sort_order integer     not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
insert into itm.sheets (id, name, sort_order) values
  (1, 'Industrial Performance', 1), (2, 'Digital Production', 2)
on conflict (id) do nothing;
alter table itm.tasks add column if not exists sheet_id integer not null default 1 references itm.sheets (id) on delete cascade;
create index if not exists tasks_sheet_idx on itm.tasks (sheet_id);
drop trigger if exists itm_sheets_updated_at on itm.sheets;
create trigger itm_sheets_updated_at before update on itm.sheets
for each row execute function core.set_updated_at();

drop trigger if exists tasks_updated_at on itm.tasks;
create trigger tasks_updated_at before update on itm.tasks
for each row execute function core.set_updated_at();
drop trigger if exists task_segments_updated_at on itm.task_segments;
create trigger task_segments_updated_at before update on itm.task_segments
for each row execute function core.set_updated_at();

-- ===================== INB: MODUL INTEGRATED NOTEBOOK =======================
create schema if not exists inb;
comment on schema inb is 'Modul Integrated Notebook: catatan + link berbagi (Meet, Drive, dst.)';

-- Catatan bersama (terlihat oleh semua user yang punya akses modul)
create table if not exists inb.notes (
  id         bigint      generated always as identity primary key,
  title      text        not null default '' check (length(title) <= 200),
  content    text        not null default '' check (length(content) <= 100000),
  created_by uuid        references core.users (id) on delete set null,
  updated_by uuid        references core.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notes_updated_idx on inb.notes (updated_at desc);

-- Link per catatan, tampil sebagai tombol di notebook (http/https saja; divalidasi di API)
create table if not exists inb.note_links (
  id         bigint  generated always as identity primary key,
  note_id    bigint  not null references inb.notes (id) on delete cascade,
  label      text    not null check (length(label) between 1 and 60),
  url        text    not null check (length(url) <= 2000 and url ~* '^https?://'),
  sort_order integer not null default 0
);
create index if not exists note_links_note_idx on inb.note_links (note_id, sort_order);

drop trigger if exists notes_updated_at on inb.notes;
create trigger notes_updated_at before update on inb.notes
for each row execute function core.set_updated_at();

-- ======================== KEAMANAN (hosting Supabase) =======================
-- RLS aktif tanpa policy: REST API publik tidak bisa mengakses tabel ini.
-- Aplikasi memakai koneksi langsung (role pemilik tabel) yang melewati RLS.
alter table core.modules           enable row level security;
alter table core.users             enable row level security;
alter table core.user_module_access enable row level security;
alter table core.sessions          enable row level security;
alter table ipm.sheets             enable row level security;
alter table ipm.activities         enable row level security;
alter table ipm.schedule_entries   enable row level security;
alter table ipm.schedule_entry_pics enable row level security;
alter table itm.statuses             enable row level security;
alter table itm.sheets               enable row level security;
alter table itm.tasks                enable row level security;
alter table itm.task_checklist_items enable row level security;
alter table itm.task_pics            enable row level security;
alter table itm.task_segments        enable row level security;
alter table inb.notes                enable row level security;
alter table inb.note_links           enable row level security;

-- Tabel lama v3 (public.ipm_tasks) sengaja TIDAK dihapus. Pindahkan datanya dengan:
--   npm run migrate -- --from-db      lalu:   drop table public.ipm_tasks;
