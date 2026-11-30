// Informasi tambahan profil: SATU sumber kebenaran untuk kolom DB, validasi, form, dan pengecekan kelengkapan.
// Dipakai server (API, sesi) dan client (form Profile, form admin).
//
//   required: true  -> "wajib tapi tidak memblokir": user diingatkan sampai terisi, tetapi tetap bisa memakai sistem.
//   required: false -> murni opsional, tidak memicu pengingat.
// Menambah field baru: tambah satu entri di sini + kolom di db/schema.sql + label `pf.f.<key>` di lib/i18n/dict.js.
// Kunci sessionStorage: toast pengingat hanya sekali per login (dihapus saat logout)
export const PROFILE_NOTICE_KEY = 'ipis_profile_notice';

export const PROFILE_FIELDS = [
  { key: 'employeeId', col: 'employee_id', type: 'text', max: 30, required: true },
  { key: 'jobTitle',   col: 'job_title',   type: 'text', max: 100, required: true },
  { key: 'department', col: 'department',  type: 'text', max: 100, required: true },
  { key: 'phone',      col: 'phone',       type: 'tel',  max: 20, required: true },
  { key: 'birthDate',  col: 'birth_date',  type: 'date', required: true },
];

// Fragmen select untuk tabel core.users beralias `u` (tanggal dikirim sebagai 'YYYY-MM-DD' agar bebas masalah zona waktu)
export const PROFILE_SELECT = PROFILE_FIELDS
  .map((f) => (f.type === 'date' ? `to_char(u.${f.col}, 'YYYY-MM-DD') as ${f.col}` : `u.${f.col}`))
  .join(', ');

// row DB -> { employeeId, jobTitle, ... } (string kosong bila belum diisi, cocok untuk input terkontrol)
export const toProfileExtra = (r) => Object.fromEntries(PROFILE_FIELDS.map((f) => [f.key, r[f.col] ?? '']));

const filled = (v) => v !== null && v !== undefined && String(v).trim() !== '';

// Key field wajib yang belum terisi
export const missingProfileFields = (extra) =>
  PROFILE_FIELDS.filter((f) => f.required && !filled(extra?.[f.key])).map((f) => f.key);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Validasi + normalisasi input. Hanya field yang ADA di body yang diproses (undefined = tidak diubah, '' = dikosongkan).
// Hasil: { values: { kolom: nilai|null }, error?: { key, field, max? } }
export function parseProfileExtra(body) {
  const values = {};
  for (const f of PROFILE_FIELDS) {
    const raw = body?.[f.key];
    if (raw === undefined) continue;
    const v = raw === null ? '' : String(raw).trim();
    if (v === '') { values[f.col] = null; continue; }

    if (f.type === 'date') {
      const d = new Date(`${v}T00:00:00Z`);
      if (!DATE_RE.test(v) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v
        || v < '1900-01-01' || d.getTime() > Date.now()) return { values, error: { key: 'err.badBirthDate', field: f.key } };
    } else if (f.type === 'tel') {
      if (v.length > f.max) return { values, error: { key: 'err.fieldTooLong', field: f.key, max: f.max } };
      if (!/^\+?[0-9\s\-()]+$/.test(v) || !/^\+?\d{8,15}$/.test(v.replace(/[\s\-()]/g, ''))) return { values, error: { key: 'err.badPhone', field: f.key } };
    } else if (v.length > f.max) {
      return { values, error: { key: 'err.fieldTooLong', field: f.key, max: f.max } };
    }
    values[f.col] = v;
  }
  return { values };
}
