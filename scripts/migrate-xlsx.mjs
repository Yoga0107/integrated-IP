// Pakai:
//   npm run migrate -- ./IP_Masterplan.xlsx     (dari Excel; ID diganti 1..N berurutan)
//   npm run migrate -- --from-db                (dari tabel lama public.ipm_tasks; ID dipertahankan)
// Teks PIC pada data lama dijadikan master orang di core.users (hanya-PIC, tanpa login) bila belum ada.
import XLSX from 'xlsx';
import { createPool } from './_db.mjs';

const args = process.argv.slice(2);
const fromDb = args.includes('--from-db');
const file = args.find((a) => !a.startsWith('--')) || './IP_Masterplan.xlsx';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const keyToDate = (k) => {
  const m = /^(\d{4})-([A-Za-z]{3})$/.exec(k);
  const i = m ? MONTHS.indexOf(m[2]) : -1;
  return i < 0 ? null : `${m[1]}-${String(i + 1).padStart(2, '0')}-01`;
};
const toInitials = (s) => {
  let x = String(s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (x.length === 0) return null;
  if (x.length < 2) x = x.padEnd(2, 'X');
  return x;
};
const clean = (v) => (v === undefined || v === null || v === '' ? null : String(v).replace(/\.0$/, ''));
const json = (v, fb) => { try { return v ? JSON.parse(v) : fb; } catch { return fb; } };

const pool = createPool();

// ---------- 1. baca sumber ----------
let rows;
if (fromDb) {
  const res = await pool.query('select * from public.ipm_tasks order by sort_order, id');
  rows = res.rows.map((x) => ({ id: x.id, parent_id: x.parent_id, name: x.name, remarks: x.remarks, is_expanded: x.is_expanded,
    plan: x.plan, actual: x.actual, details: x.details, sort_order: x.sort_order }));
} else {
  const ws = XLSX.readFile(file).Sheets['DB_Masterplan'];
  if (!ws) throw new Error('Sheet DB_Masterplan tidak ditemukan');
  const data = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true }).slice(1).filter((r) => r[0] != null);
  const idMap = new Map(data.map((r, i) => [clean(r[0]), i + 1]));
  rows = data.map((r, i) => ({
    id: i + 1,
    parent_id: clean(r[1]) ? idMap.get(clean(r[1])) ?? null : null,
    name: r[2] != null ? String(r[2]) : '',
    remarks: r[3] != null ? String(r[3]) : '',
    is_expanded: String(r[4]).toLowerCase() === 'true',
    plan: json(r[5], {}), actual: json(r[6], {}), details: json(r[7], { plan: {}, actual: {} }),
    sort_order: i,
  }));
}
if (rows.length > 9999) throw new Error(`Data ${rows.length} baris melebihi batas ID 9999`);

// ---------- 2. pecah jadi master (aktivitas) + transaksi (entry, PIC) ----------
const parents = new Set(rows.map((r) => r.parent_id).filter((p) => p != null));
const entries = [];
const picTexts = new Set();
for (const r of rows) {
  if (parents.has(r.id)) continue; // induk dihitung otomatis dari anak
  for (const kind of ['plan', 'actual']) {
    for (const key of Object.keys(r[kind] || {})) {
      if (r[kind][key] !== true) continue;
      const period = keyToDate(key);
      if (!period) { console.warn(`Lewati bulan tidak valid "${key}" pada ID ${r.id}`); continue; }
      const d = r.details?.[kind]?.[key] || {};
      const pics = (Array.isArray(d.pics) && d.pics.length ? d.pics : d.pic ? [d.pic] : []).map((p) => String(p).trim()).filter(Boolean);
      pics.forEach((p) => picTexts.add(p));
      entries.push({ activity_id: r.id, kind, period, remarks: String(d.remarks ?? ''), pics });
    }
  }
}

// ---------- 3. tulis ke database (satu transaksi) ----------
const client = await pool.connect();
try {
  await client.query('begin');

  // master orang: cocokkan berdasarkan inisial, buat bila belum ada
  const userId = new Map();
  for (const text of [...picTexts].sort()) {
    const ini = toInitials(text);
    if (!ini) continue;
    let id = (await client.query('select id from core.users where initials = $1', [ini])).rows[0]?.id;
    let created = false;
    if (!id) {
      id = (await client.query(
        `insert into core.users (initials, full_name, role, must_change_password) values ($1, $2, 'user', false) returning id`,
        [ini, text],
      )).rows[0].id;
      created = true;
    }
    userId.set(text, id);
    console.log(`  PIC "${text}" -> ${ini}${created ? ' (master baru, tanpa login)' : ' (sudah ada)'}`);
  }

  await client.query(
    `insert into ipm.activities (id, parent_id, name, remarks, is_expanded, sort_order)
     select id, parent_id, name, remarks, is_expanded, sort_order
       from jsonb_to_recordset($1::jsonb) as x(id int, parent_id int, name text, remarks text, is_expanded boolean, sort_order int)
     on conflict (id) do update set parent_id = excluded.parent_id, name = excluded.name, remarks = excluded.remarks,
       is_expanded = excluded.is_expanded, sort_order = excluded.sort_order`,
    [JSON.stringify(rows.map(({ id, parent_id, name, remarks, is_expanded, sort_order }) => ({ id, parent_id, name, remarks, is_expanded, sort_order })))],
  );

  await client.query(
    `insert into ipm.schedule_entries (activity_id, kind, period, remarks)
     select activity_id, kind, period, remarks
       from jsonb_to_recordset($1::jsonb) as x(activity_id int, kind text, period date, remarks text)
     on conflict (activity_id, kind, period) do update set remarks = excluded.remarks`,
    [JSON.stringify(entries.map(({ activity_id, kind, period, remarks }) => ({ activity_id, kind, period, remarks })))],
  );

  const pics = entries.flatMap((e) => [...new Set(e.pics.map((p) => userId.get(p)).filter(Boolean))]
    .map((user_id) => ({ activity_id: e.activity_id, kind: e.kind, period: e.period, user_id })));
  await client.query(
    `insert into ipm.schedule_entry_pics (entry_id, user_id)
     select e.id, p.user_id
       from jsonb_to_recordset($1::jsonb) as p(activity_id int, kind text, period date, user_id uuid)
       join ipm.schedule_entries e on e.activity_id = p.activity_id and e.kind = p.kind and e.period = p.period
     on conflict do nothing`,
    [JSON.stringify(pics)],
  );

  await client.query('commit');
  console.log(`Selesai: ${rows.length} aktivitas, ${entries.length} entri jadwal, ${pics.length} relasi PIC, ${userId.size} PIC.`);
} catch (e) {
  await client.query('rollback');
  throw e;
} finally {
  client.release();
  await pool.end();
}
