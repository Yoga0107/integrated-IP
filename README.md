# IPIS - Industrial Performance Integrated System

Platform terpadu berisi modul-modul. Modul saat ini: **IP & DP Masterplan** dan **IP & DP Task Management** (dengan tab sheet Industrial Performance / Digital Production).
Stack: Next.js (App Router) + PostgreSQL (koneksi langsung via `pg`), deploy di Vercel.
Autentikasi dibuat sendiri di aplikasi (tanpa Supabase Auth / supabase-js).

## Setup lokal
1. Siapkan database PostgreSQL 13+ (mis. project Supabase, dipakai hanya sebagai hosting Postgres).
2. `cp .env.example .env.local`, isi `DATABASE_URL`.
   - Supabase: Dashboard > **Connect** > **Transaction pooler** (port 6543). Cocok untuk Vercel (serverless).
   - Postgres lokal tanpa SSL: tambahkan `DATABASE_SSL=disable`.
3. `npm install`
4. `npm run db:setup` -> membuat tabel (aman diulang).
5. Buat admin pertama (parameter ketiga = inisial/PIC):
   `npm run create-admin -- admin@perusahaan.com "Sementara123" ADM "Nama Admin"`
6. (Opsional) Migrasi data lama:
   - dari Excel: `npm run migrate -- ./IP_Masterplan.xlsx`
   - dari tabel v3 (`public.ipm_tasks`): `npm run migrate -- --from-db`, lalu `drop table public.ipm_tasks;`
   PIC bertuliskan teks bebas otomatis dibuat sebagai master orang (hanya-PIC, tanpa login); rapikan namanya di modul **User Management**.
7. `npm run dev` -> login sebagai admin -> ganti password -> modul **User Management** untuk membuat user lain.

## Deploy ke Vercel
1. Push ke Git, import ke Vercel.
2. Environment Variables: `DATABASE_URL` (Transaction pooler bila Supabase). `DATABASE_SSL` tidak perlu diisi.
3. Jalankan `npm run db:setup` dan `npm run create-admin` dari komputer Anda (`.env.local` menunjuk ke database produksi).

## Modul IP & DP Task Management
Hierarki tugas dengan PIC, tenggat, status, checklist, dan jam kerja harian pada timeline. PIC dipilih dari master orang (`core.users`).
Migrasi dari Google Sheets lama (sheet `Tasks` dan `Segments`): `npm run migrate:tasks -- ./IP_Task_Management.xlsx`
(menolak berjalan bila `itm.tasks` sudah berisi data, kecuali dengan `--force`; zona waktu tanggal ISO: env `MIGRATE_TZ`, default `Asia/Jakarta`).

## Beranda (peluncur modul) & modul Profile
- **Beranda** menampilkan modul sebagai ubin ikon berwarna dengan label di bawahnya (gaya peluncur aplikasi Odoo). Warna ubin diatur per modul lewat `color: [dari, ke]` di `lib/modules.js`; ikon dipetakan di `app/(app)/page.jsx`.
- **Profile** (`/modules/profile`) bisa dibuka **semua user yang login** (`everyone: true`), tanpa pengaturan akses per user. Isinya: ubah nama, ubah email, **informasi tambahan** (NIK/ID karyawan, jabatan, departemen, no. HP, tanggal lahir), dan ganti password.
  - **Informasi tambahan = "wajib tapi tidak memblokir".** Admin tidak perlu mengisinya saat membuat user (boleh diisi sebagian lewat bagian *Informasi tambahan (opsional)* di form User Management). Selama masih ada yang kosong, user diingatkan secara bertahap dan tidak mengganggu: (1) **chip kecil di topbar** (cincin progres + `3/5`) yang bila diklik membuka daftar field yang belum diisi, (2) **kartu ringkas di beranda**, dan (3) **toast kecil sekali per login** yang hilang sendiri (tidak muncul bila halaman pertama adalah beranda/Profile). User tetap bisa memakai semua modul; semua pengingat hilang otomatis setelah semua field wajib terisi. Tabel User Management punya kolom **Profil** (Lengkap / n belum diisi).
  - Daftar field, batas panjang, validasi, dan mana yang wajib diatur di satu tempat: `lib/profile-fields.js` (`required: false` = opsional murni, tidak memicu pengingat). Kolom DB: lihat `db/schema.sql` (upgrade v3.1) — jalankan `npm run db:setup` setelah memperbarui kode.
  - Inisial (identitas PIC lintas modul) dan role hanya bisa diubah admin lewat modul User Management.
  - Mengganti email dan mengganti password **wajib password saat ini**; salah 5x mengunci akun 15 menit (sama seperti login). Setelah ganti password, sesi lain di perangkat lain dicabut.
  - Halaman/endpoint `/change-password` kini hanya untuk kasus wajib-ganti (login pertama atau setelah reset admin); ganti password sukarela lewat Profile.
- Penanda modul di `lib/modules.js` dan `core.modules`: `adminOnly` (khusus admin), `everyone` (semua user), tanpa penanda (perlu diberi akses). Modul `adminOnly` dan `everyone` tidak muncul di pengaturan akses dan ditolak database (trigger).

## Struktur database (master vs transaksi, inti vs modul)
| Schema | Tabel | Jenis | Keterangan |
|---|---|---|---|
| `core` | `modules` | master inti | registri modul |
| `core` | `users` | master inti | **satu orang = satu inisial (PIC)**; punya login atau hanya-PIC |
| `core` | `user_module_access` | relasi | hak akses user ke modul |
| `core` | `sessions` | sistem | sesi login |
| `ipm` | `activities` | master modul | hierarki aktivitas IP Masterplan |
| `ipm` | `schedule_entries` | **transaksi** | Plan/Actual per aktivitas per bulan |
| `ipm` | `schedule_entry_pics` | relasi transaksi | entri jadwal <-> `core.users` (PIC) |

| `itm` | `statuses` | master/lookup | status tugas |
| `itm` | `tasks` | master modul | hierarki tugas |
| `itm` | `task_checklist_items` | detail master | checklist per tugas |
| `itm` | `task_pics` | relasi | tugas <-> `core.users` (PIC) |
| `itm` | `task_segments` | **transaksi** | jam kerja harian per tugas |

Aturan: data orang/PIC hanya ada di `core.users` (tidak ada teks PIC di modul mana pun); modul baru membuat
schema sendiri (mis. `qms`) dan merujuk `core.users` lewat foreign key. API master bersama: `GET /api/core/pics`.

## Bahasa & tema
- **Bahasa**: tombol `EN | ID` di pojok kanan atas (juga di halaman login). Pilihan disimpan di cookie `lang`; teks UI dan pesan error dari server mengikuti bahasa ini.
  Kamus ada di `lib/i18n/dict.js` (satu kunci = satu baris `en` + satu baris `id`). Komponen client memakai `useT()`, server memakai `await getT()`.
- **Tema**: tombol matahari/bulan. Pilihan disimpan di cookie `theme`; bila belum dipilih, mengikuti preferensi sistem.
  Warna `slate` memakai CSS variable (lihat `app/globals.css`), sehingga seluruh kelas `bg-/text-/border-slate-*` otomatis menyesuaikan mode gelap.
- **Kembali ke beranda**: tombol "Home" di pojok kiri atas pada setiap halaman modul.

## Alur user
- Admin membuat user (role, modul yang boleh diakses, password sementara otomatis/manual). Tidak ada pendaftaran mandiri.
- Login pertama (dan setelah reset oleh admin): wajib ganti password; halaman/API lain ditolak sampai selesai.
- Admin dapat edit role/modul, reset password, menonaktifkan/mengaktifkan user. Efeknya seketika (sesi dicek ke database).

## Keamanan
- Password di-hash scrypt (N=2^16, r=8, p=2). Sesi: token acak di cookie httpOnly/SameSite=Lax, database hanya menyimpan hash.
- Terkunci 15 menit setelah 5x password salah. Pengecekan Origin pada request non-GET.
- Otorisasi (login, role, modul, wajib-ganti-password) dicek di setiap halaman & API lewat `lib/dal.js`; middleware hanya gerbang awal.
- Tabel memakai RLS tanpa policy, sehingga REST API Supabase (anon key) tidak bisa mengaksesnya.

## Modul User Management (khusus admin)
Modul bawaan (`/modules/user-management`) untuk mengelola master orang (inisial/PIC), akun login, role, dan akses modul.
Ditandai `adminOnly` di `lib/modules.js` dan `admin_only` di `core.modules`: hanya admin yang melihat kartunya di beranda
dan bisa membuka halaman/API-nya; modul ini tidak muncul di daftar akses yang bisa diberikan ke user biasa, dan database
menolak pencatatannya (trigger).

## Menambah modul baru
1. Tambahkan entri di `lib/modules.js` (`adminOnly: true` bila khusus admin) dan baris di `core.modules` pada `db/schema.sql`.
2. Halaman: `app/(app)/modules/<id>/page.jsx` dengan `await requirePage({ module: '<id>' })`.
   API: `app/api/modules/<id>/...` dengan `authorize({ module: '<id>' })`.
3. Schema + tabel modul di `db/schema.sql`; daftarkan modul di `core.modules`. Orang selalu merujuk `core.users(id)`.
