# Dokumentasi Proyek IPIS

## Ringkasan
**IPIS (Industrial Performance Integrated System)** adalah platform internal berbasis web untuk modul-modul kinerja industri. Saat ini mencakup modul **IP & DP Masterplan**, **IP & DP Task Management**, dan **User Management** (khusus admin).

- **Stack**: Next.js 15 (App Router), React 19, PostgreSQL via `pg`, Tailwind CSS, `lucide-react`.
- **Auth**: autentikasi custom aplikasi (tanpa Supabase Auth/supabase-js), sesi di cookie httpOnly + hash token di DB.
- **Deploy target**: Vercel + PostgreSQL (mis. Supabase sebagai hosting Postgres, koneksi Transaction Pooler).
- **Bahasa UI**: EN/ID via cookie `lang`.
- **Tema**: light/dark via cookie `theme`, default mengikuti preferensi sistem.

## Struktur Direktori Penting

```text
app/
  layout.jsx                      # Root layout, theme script, I18nProvider
  globals.css                     # Tailwind + CSS variable tema dark/light
  login/page.jsx                  # Halaman login
  change-password/page.jsx        # Wajib ganti password
  (app)/layout.jsx                # Layout terautentikasi + Topbar
  (app)/page.jsx                  # Portal/home modul
  (app)/admin/users/page.jsx      # Admin user page (legacy/admin route)
  (app)/modules/
    ip-masterplan/page.jsx
    ip-task-management/page.jsx
    user-management/page.jsx
  api/
    auth/login|logout|change-password/route.js
    core/pics/route.js
    admin/users/route.js
    admin/users/[id]/route.js
    modules/ip-masterplan/tasks/route.js
    modules/ip-task-management/tasks/route.js
    modules/user-management/users/route.js
    modules/user-management/users/[id]/route.js

components/
  LoginForm.jsx
  ChangePasswordForm.jsx
  Topbar.jsx
  Preferences.jsx                 # Toggle EN|ID dan dark/light
  I18nProvider.jsx
  Masterplan.jsx                  # UI utama IP Masterplan (client, besar)
  TaskManagement.jsx              # UI utama IP Task Management (client, besar)
  UsersAdmin.jsx                  # UI manajemen user/PIC

lib/
  db.js                           # Pool pg, query, withTransaction
  dal.js                          # requirePage/authorize (otorisasi pusat)
  session.js                      # Cookie sesi, create/destroy/getSessionUser
  auth.js                         # canAccessModule, isAdmin, validatePassword
  users.js                        # USER_SELECT, normalisasi/validasi user
  password.js                     # generatePassword sementara
  hash.mjs                        # scrypt hash/verify password
  modules.js                      # Registry modul
  i18n/dict.js                    # Kamus EN/ID
  i18n/server.js                  # getLang/getT dari cookie

db/schema.sql                     # Skema PostgreSQL idempotent + upgrade v3
scripts/
  _db.mjs                         # Pool CLI
  db-setup.mjs                    # Jalankan schema.sql
  create-admin.mjs                # Buat admin pertama
  migrate-xlsx.mjs                # Migrasi IP Masterplan dari Excel/DB lama
  migrate-tasks-xlsx.mjs          # Migrasi IP Task Management dari Excel
```

## Konfigurasi & Environment

File contoh: `.env.example`

```env
DATABASE_URL=postgresql://...
DATABASE_SSL=require|disable
```

Catatan:
- `DATABASE_URL` wajib. Untuk Vercel+Supabase gunakan Transaction Pooler (port 6543).
- `DATABASE_SSL` default perilaku require SSL kecuali `disable`.
- `db.js` menghapus `sslmode` dari URL dan mengatur SSL via `DATABASE_SSL`.
- `.env`, `.env.local` ada di repo lokal; jangan commit secret.

## Script NPM

Dari `package.json`:

| Script | Perintah | Fungsi |
|---|---|---|
| `dev` | `next dev` | Jalankan dev server |
| `build` | `next build` | Build produksi |
| `start` | `next start` | Jalankan build produksi |
| `db:setup` | `node --env-file=.env.local scripts/db-setup.mjs` | Buat/sesuaikan skema DB |
| `create-admin` | `node --env-file=.env.local scripts/create-admin.mjs` | Buat admin pertama |
| `migrate` | `node --env-file=.env.local scripts/migrate-xlsx.mjs` | Migrasi data IP Masterplan |
| `migrate:tasks` | `node --env-file=.env.local scripts/migrate-tasks-xlsx.mjs` | Migrasi data IP Task Management |

## Autentikasi, Sesi, dan Otorisasi

### Alur
1. **Login**: `POST /api/auth/login` memverifikasi email/password scrypt, cek lock/disabled, buat sesi.
2. **Sesi**: token acak di cookie `ipis_session`; DB hanya simpan `sha256(token)` di `core.sessions`.
3. **Wajib ganti password**: `must_change_password=true` memaksa redirect ke `/change-password`.
4. **Logout**: hapus sesi DB + cookie.
5. **Otorisasi pusat**: `lib/dal.js`
   - `requirePage({ admin, module, allowMustChange })` untuk Server Component/page.
   - `authorize({ ... })` untuk API Route Handler.

### Keamanan
- Password hash: `scrypt` (`N=2^16,r=8,p=2`), file `lib/hash.mjs`.
- Password policy: minimal 8 char, ada huruf dan angka, max 128.
- Lock login: 5 gagal -> terkunci 15 menit.
- Dummy hash saat email tidak ditemukan untuk menyamakan respons.
- Middleware edge (`middleware.js`): cek cookie sesi ada/tidak dan cek Origin untuk non-GET; validasi detail tetap di DAL/server.
- RLS aktif pada semua tabel tanpa policy (`db/schema.sql`), sehingga akses REST publik Supabase terbatas; app pakai koneksi langsung role pemilik.

## Model Data (PostgreSQL)

Skema didefinisikan di `db/schema.sql`, idempotent.

### Core
- `core.modules`: registri modul (`id`, `name`, `is_active`, `admin_only`).
- `core.users`: master orang/PIC tunggal. Bisa punya login (`password_hash`+`email`) atau hanya PIC.
  - constraint: inisial unik `A-Z0-9{2,6}`, email unik lowercase, login butuh email.
- `core.user_module_access`: relasi user-modul; modul `admin_only` ditolak trigger.
- `core.sessions`: hash token sesi, expiry, FK ke user.

### IP & DP Masterplan (`ipm`)
- `ipm.sheets`: master sheet (default: *Industrial Performance* dan *Digital Production*; bisa ditambah/diubah/dihapus dari UI).
- `ipm.activities`: hierarki aktivitas master; setiap baris punya `sheet_id` (sub-aktivitas wajib satu sheet dengan induknya).
- `ipm.schedule_entries`: transaksi Plan/Actual per aktivitas per bulan (`period` tanggal 1).
- `ipm.schedule_entry_pics`: relasi entry ke `core.users`.

### IP & DP Task Management (`itm`)
- `itm.sheets`: master sheet (default sama seperti `ipm.sheets`).
- `itm.statuses`: lookup status tugas.
- `itm.tasks`: hierarki tugas, `sheet_id` ditentukan oleh tugas utama (root) dan diwarisi sub-tugasnya; leaf menyimpan due/status/PIC/checklist/segment.
- `itm.task_checklist_items`: checklist item per task.
- `itm.task_pics`: relasi task ke `core.users`.
- `itm.task_segments`: transaksi jam kerja harian per task (`unique(task_id, work_date)`).

### Informasi Tambahan Profil (`core.users`)
Kolom nullable `employee_id`, `job_title`, `department`, `phone`, `birth_date` (skema upgrade v3.1, idempotent via `npm run db:setup`).
- **Sumber tunggal**: `lib/profile-fields.js` (kolom, tipe, batas panjang, `required`, validasi `parseProfileExtra`, hitung kelengkapan `missingProfileFields`).
- **Sifat "wajib tapi tidak memblokir"**: admin boleh membuat user tanpa field ini. `getSessionUser()` (lib/session.js) menghitung `profileMissing` pada setiap request; pengingat berlapis dan tidak menghalangi layar: `components/ProfileStatus.jsx` (chip + popover di Topbar, tersembunyi di halaman Profile), `components/ProfileNudge.jsx` (kartu ringkas di beranda), dan `components/ProfileReminder.jsx` (toast sekali per login; penanda sessionStorage `PROFILE_NOTICE_KEY` dihapus saat logout). Cincin progres: `components/ProgressRing.jsx`. Akses modul tidak pernah diblokir.
- Hanya user yang bisa login yang dihitung (PIC-only tidak punya sesi).
- API: `PATCH /api/modules/profile` (user mengisi miliknya sendiri), `POST /api/modules/user-management/users` dan `PATCH .../users/[id]` (admin, opsional; hanya field yang dikirim yang diubah, string kosong = dikosongkan).

## Modul & Hak Akses

Registry: `lib/modules.js`

| ID | Nama | Admin Only | Path |
|---|---|---:|---|
| `ip-masterplan` | IP & DP Masterplan | No | `/modules/ip-masterplan` |
| `ip-task-management` | IP & DP Task Management | No | `/modules/ip-task-management` |
| `integrated-notebook` | Integrated Notebook | No | `/modules/integrated-notebook` |
| `user-management` | User Management | Yes | `/modules/user-management` |

Aturan akses:
- Admin: akses semua modul.
- User biasa: hanya modul non-admin yang ada di `core.user_module_access`.
- Modul admin-only tidak bisa diberikan ke user biasa (juga dijaga trigger DB).

## API Ringkas

Semua endpoint sensitif memakai `authorize()` dari DAL.

### Auth
- `POST /api/auth/login`: login, rate lock, set session.
- `POST /api/auth/logout`: hapus session.
- `POST /api/auth/change-password`: ganti password; cabut sesi lain.

### Core
- `GET /api/core/pics`: daftar PIC bersama untuk user login (initials, fullName, disabled).

### User Management
- `GET/POST /api/modules/user-management/users`
- `PATCH /api/modules/user-management/users/[id]`
- Juga ada route admin setara: `/api/admin/users...` (dipakai legacy/admin).
- Fitur: tambah orang/PIC, grant login, set role, assign modul assignable, reset password sementara, disable/enable, proteksi self-disable/demote.

### IP & DP Masterplan
- `GET /api/modules/ip-masterplan/tasks`: bentuk tree/flat UI-friendly dengan plan/actual/details per bulan.
- `PUT /api/modules/ip-masterplan/tasks`: menerima seluruh task dari UI, validasi ID/parent/month/PIC, simpan atomik via transaksi; memecah ke `ipm.activities`, `ipm.schedule_entries`, `ipm.schedule_entry_pics`.

### IP & DP Task Management
- `GET /api/modules/ip-task-management/tasks`: kembalikan pohon task + checklist + segments.
- `PUT /api/modules/ip-task-management/tasks`: menerima seluruh pohon, flatten/validasi, simpan atomik ke `itm.tasks`, checklist, task_pics, task_segments.

## Frontend / UI

- **Root layout**: set lang dari cookie, inject script tema sebelum render untuk hindari flicker.
- **Topbar**: Home, nama app/IPIS, Preferences, Change Password, Logout.
- **Preferences**: toggle `EN|ID` dan light/dark; simpan cookie, `router.refresh()` untuk bahasa.
- **Portal**: menampilkan kartu modul sesuai hak akses.
- **Masterplan.jsx**: client component besar; timeline bulanan Plan/Actual, PIC, remarks, drag/drop cell/row, filter, auto-save/load ke API.
- **TaskManagement.jsx**: client component besar; hierarki task, status, checklist, due date, PIC, segment jam kerja harian, filter, drag/drop, summary PIC, save/load API.
- **UsersAdmin.jsx**: CRUD master orang/PIC, grant login, reset password, disable/enable, search.

## i18n & Tema

- Kamus terpusat: `lib/i18n/dict.js` (`en`, `id`, `makeT`).
- Server: `lib/i18n/server.js` baca cookie `lang`.
- Client: `I18nProvider`, `useT()`, `useLang()`.
- Tema dark memakai class `dark` pada `<html>` dan pembalikan CSS variable warna slate/tint di `globals.css`; `tailwind.config.js` memetakan warna ke CSS variables.

## Catatan Implementasi Penting

- `lib/db.js` memakai singleton pool `globalThis.__ipisPool` untuk dev/hot reload/serverless instance reuse.
- `getSessionUser()` di-cache per request (`react/cache`) dan selalu cek DB (disabled/module changes efektif cepat).
- API module task/masterplan menggunakan pola "kirim seluruh state UI lalu simpan atomik" (`PUT`), bukan patch granular per field.
- ID aktivitas/tugas dibatasi 1..9999.
- PIC adalah master di `core.users`; modul menyimpan relasi ke user, bukan teks bebas sebagai sumber kebenaran.
- Ada dua jalur manajemen user: `/api/admin/users` dan `/api/modules/user-management/users`; UI `UsersAdmin.jsx` memakai endpoint modul user-management.

## Setup Cepat Lokal

1. Siapkan PostgreSQL 13+ dan isi `.env.local` (`DATABASE_URL`, opsional `DATABASE_SSL`).
2. Install dependency: `npm install`
3. Setup skema: `npm run db:setup`
4. Buat admin: `npm run create-admin -- admin@perusahaan.com "Sementara123" ADM "Nama Admin"`
5. Jalankan app: `npm run dev`
6. Login admin, ganti password, kelola user/PIC lewat modul User Management.

## Migrasi Data

- **IP Masterplan**: `npm run migrate -- ./IP_Masterplan.xlsx` atau `--from-db` dari `public.ipm_tasks` lama.
- **IP Task Management**: `npm run migrate:tasks -- ./IP_Task_Management.xlsx` (`--force` untuk menimpa; `MIGRATE_TZ` default `Asia/Jakarta`).
- Migrasi PIC teks lama akan membuat/mencocokkan master orang di `core.users`.

## Sheet (IP vs DP)

Kedua modul (IP & DP Masterplan, IP & DP Task Management) memiliki tab **sheet** untuk memisahkan data
*Industrial Performance* dan *Digital Production* (dan sheet lain bila ditambah).

- `GET` kedua endpoint kini mengembalikan `{ sheets: [{id, name}], tasks: [...] }`; tiap aktivitas/tugas utama membawa `sheetId`.
- `PUT` menerima `{ sheets, tasks }`. Sheet yang tidak ada di daftar dihapus beserta isinya (satu transaksi). Minimal 1 sheet.
- ID aktivitas/tugas tetap **unik lintas sheet** (1..9999); UI memuat semua sheet sekaligus dan hanya menampilkan sheet aktif.
- Komponen UI bersama: `components/SheetTabs.jsx`; validasi server bersama: `lib/sheets.js`.
- Upgrade: jalankan ulang `npm run db:setup`. Data lama otomatis masuk sheet `Industrial Performance` (id 1). Skrip migrasi Excel juga mengisi sheet id 1.

## Integrated Notebook (`inb`)

Modul catatan bersama + tombol link (Google Meet, Google Drive, Zoom, Teams, SharePoint, dll.). Aksesnya diberikan per user lewat User Management (admin otomatis punya akses).

- Tabel: `inb.notes` (judul, isi, pembuat/pengubah terakhir) dan `inb.note_links` (label + URL per catatan).
- API: `GET/POST /api/modules/integrated-notebook/notes`, `PUT/DELETE /api/modules/integrated-notebook/notes/[id]`. Berbeda dengan modul lain, simpan bersifat per catatan (bukan seluruh state), dengan auto-save 1 detik.
- Link hanya `http/https` (divalidasi di server dan klien; `javascript:` dll. ditolak). Tanpa skema otomatis menjadi `https://`. Maks 30 link/catatan, isi catatan maks 100.000 karakter.
- Jenis link dikenali dari host (ikon/warna tombol); link lain tampil sebagai tombol generik. Tombol dibuka di tab baru (`noopener noreferrer`).
- File: `components/Notebook.jsx`, `lib/notebook.js`, `app/api/modules/integrated-notebook/`.
- Upgrade: jalankan ulang `npm run db:setup`.
