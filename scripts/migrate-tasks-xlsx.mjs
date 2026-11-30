// Pakai: npm run migrate:tasks -- ./IP_Task_Management.xlsx [--force]
// Membaca sheet "Tasks" dan "Segments" dari aplikasi Google Apps Script lama.
//  - ID lama (acak/timestamp) diganti ID berurutan 1..N sesuai urutan baris di sheet "Tasks"
//  - Teks PIC bebas dijadikan master orang di core.users (hanya-PIC, tanpa login) bila belum ada
//  - Tanggal berbentuk teks "YYYY-MM-DD", ISO-UTC, atau sel tanggal Excel; zona waktu ISO: env MIGRATE_TZ (default Asia/Jakarta)
//  - Berhenti jika itm.tasks sudah berisi data, kecuali memakai --force (menimpa ID yang sama)
import XLSX from 'xlsx';
import { createPool } from './_db.mjs';

const args = process.argv.slice(2);
const force = args.includes('--force');
const file = args.find((a) => !a.startsWith('--')) || './IP_Task_Management.xlsx';
const TZ = process.env.MIGRATE_TZ || 'Asia/Jakarta';

const STATUSES = new Set(['plan', 'todo', 'on-progress', 'waiting', 'in-review', 'done', 'postponed', 'cancelled']);
const ALIAS = { 'to do': 'todo', 'to-do': 'todo', 'on progress': 'on-progress', 'in review': 'in-review', 'waiting/blocked': 'waiting', blocked: 'waiting' };
const warnings = [];
const warn = (m) => warnings.push(m);

const cleanId = (v) => (v === undefined || v === null || v === '' ? null : String(v).replace(/\.0$/, '').trim());
const toInitials = (s) => {
  let x = String(s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (!x) return null;
  if (x.length < 2) x = x.padEnd(2, 'X');
  return x;
};
const validYmd = (x) => { const d = new Date(`${x}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === x; };
const toYmd = (v) => {
  if (v === undefined || v === null || v === '') return null;
  if (typeof v === 'number') return new Date(Math.floor(v - 25569) * 86400000).toISOString().slice(0, 10); // serial Excel
  const str = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return validYmd(str) ? str : null; // format benar tapi tanggal mustahil -> null
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-CA', { timeZone: TZ }); // YYYY-MM-DD di zona waktu aplikasi
};
const toStatus = (v) => {
  const s = String(v ?? '').trim().toLowerCase();
  if (!s) return null;
  const c = ALIAS[s] ?? s;
  if (STATUSES.has(c)) return c;
  warn(`Status tidak dikenal "${v}" dikosongkan`);
  return null;
};

// ---------- 1. baca sumber ----------
const wb = XLSX.readFile(file);
const sheet = (name) => {
  const ws = wb.Sheets[name];
  if (!ws) throw new Error(`Sheet "${name}" tidak ditemukan`);
  const [head, ...rest] = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true });
  const idx = Object.fromEntries(head.map((h, i) => [String(h).trim().toLowerCase(), i]));
  return rest.map((r) => (key, pos) => r[idx[key.toLowerCase()] ?? pos]);
};
const taskRows = sheet('Tasks').filter((g) => cleanId(g('id', 0)));
const segRows = wb.Sheets['Segments'] ? sheet('Segments').filter((g) => cleanId(g('taskId', 1))) : [];
if (taskRows.length > 9999) throw new Error(`Data ${taskRows.length} tugas melebihi batas ID 9999`);

// ---------- 2. petakan ID & struktur ----------
const idMap = new Map(taskRows.map((g, i) => [cleanId(g('id', 0)), i + 1]));
const parentOld = new Set(taskRows.map((g) => cleanId(g('parentId', 1))).filter(Boolean));
const tasks = [], checklist = [], picTexts = new Map(); // newId -> [teks PIC]
taskRows.forEach((g, i) => {
  const oldId = cleanId(g('id', 0)), id = i + 1;
  const isParent = parentOld.has(oldId);
  const oldParent = cleanId(g('parentId', 1));
  let parent_id = null;
  if (oldParent) { parent_id = idMap.get(oldParent) ?? null; if (parent_id === null) warn(`Tugas ${id}: parent "${oldParent}" tidak ditemukan, dijadikan root`); }
  const row = { id, parent_id, name: String(g('name', 2) ?? ''), remarks: String(g('remarks', 6) ?? ''),
    due_date: null, status: null, is_expanded: String(g('isExpanded', 7)).toLowerCase() !== 'false', sort_order: i };
  if (!isParent) {
    const rawDue = g('dueDate', 4);
    row.due_date = toYmd(rawDue);
    if (rawDue && !row.due_date) warn(`Tugas ${id}: tenggat "${rawDue}" tidak valid dikosongkan`);
    row.status = toStatus(g('status', 5));
    const pics = String(g('pic', 3) ?? '').split(',').map((p) => p.trim()).filter(Boolean);
    if (pics.length) picTexts.set(id, pics);
    let items = [];
    try { const raw = g('checklists', 8); items = raw ? JSON.parse(raw) : []; } catch { warn(`Tugas ${id}: checklist tidak terbaca`); }
    (Array.isArray(items) ? items : []).forEach((c, k) => {
      const text = String(c?.text ?? '').trim();
      if (text) checklist.push({ task_id: id, text, is_completed: c?.isCompleted === true, sort_order: k });
    });
  } else if (g('pic', 3) || g('dueDate', 4) || g('status', 5)) {
    warn(`Tugas ${id} ("${row.name}") adalah induk: PIC/tenggat/status lama tidak dimigrasi (dihitung dari sub-tugas)`);
  }
  tasks.push(row);
});

const segMap = new Map();
let skippedSeg = 0;
for (const g of segRows) {
  const taskId = idMap.get(cleanId(g('taskId', 1)));
  const work_date = toYmd(g('date', 2)), hours = Number(g('hours', 3));
  if (!taskId || parentOld.has(cleanId(g('taskId', 1))) || !work_date || !Number.isFinite(hours) || hours < 0 || hours > 24) { skippedSeg++; continue; }
  segMap.set(`${taskId}|${work_date}`, { task_id: taskId, work_date, hours, remarks: String(g('remarks', 4) ?? '') }); // duplikat: yang terakhir menang
}
const segments = [...segMap.values()];
if (skippedSeg) warn(`${skippedSeg} baris jam kerja dilewati (tugas tidak ditemukan/induk, tanggal atau jam tidak valid)`);

// ---------- 3. tulis ke database (satu transaksi) ----------
const pool = createPool();
const client = await pool.connect();
try {
  const existing = (await client.query('select count(*)::int as n from itm.tasks')).rows[0].n;
  if (existing > 0 && !force) {
    console.error(`itm.tasks sudah berisi ${existing} baris. Migrasi dibatalkan agar data tidak tertimpa. Gunakan --force untuk menimpa ID yang sama.`);
    process.exitCode = 1;
  } else {
    await client.query('begin');
    const userId = new Map();
    for (const text of [...new Set([...picTexts.values()].flat())].sort()) {
      const ini = toInitials(text);
      if (!ini) continue;
      let id = (await client.query('select id from core.users where initials = $1', [ini])).rows[0]?.id;
      let created = false;
      if (!id) {
        id = (await client.query(`insert into core.users (initials, full_name, role, must_change_password) values ($1, $2, 'user', false) returning id`, [ini, text])).rows[0].id;
        created = true;
      }
      userId.set(text, id);
      console.log(`  PIC "${text}" -> ${ini}${created ? ' (master baru, tanpa login)' : ' (sudah ada)'}`);
    }

    await client.query(
      `insert into itm.tasks (id, parent_id, name, remarks, due_date, status, is_expanded, sort_order)
       select id, parent_id, name, remarks, due_date, status, is_expanded, sort_order
         from jsonb_to_recordset($1::jsonb) as x(id int, parent_id int, name text, remarks text, due_date date, status text, is_expanded boolean, sort_order int)
       on conflict (id) do update set parent_id = excluded.parent_id, name = excluded.name, remarks = excluded.remarks,
         due_date = excluded.due_date, status = excluded.status, is_expanded = excluded.is_expanded, sort_order = excluded.sort_order`,
      [JSON.stringify(tasks)],
    );
    await client.query('delete from itm.task_checklist_items where task_id = any($1::int[])', [tasks.map((t) => t.id)]);
    await client.query(
      `insert into itm.task_checklist_items (task_id, text, is_completed, sort_order)
       select task_id, text, is_completed, sort_order from jsonb_to_recordset($1::jsonb) as x(task_id int, text text, is_completed boolean, sort_order int)`,
      [JSON.stringify(checklist)],
    );
    await client.query(
      `insert into itm.task_segments (task_id, work_date, hours, remarks)
       select task_id, work_date, hours, remarks from jsonb_to_recordset($1::jsonb) as x(task_id int, work_date date, hours numeric, remarks text)
       on conflict (task_id, work_date) do update set hours = excluded.hours, remarks = excluded.remarks`,
      [JSON.stringify(segments)],
    );
    const pics = [...picTexts].flatMap(([task_id, list]) => [...new Set(list.map((p) => userId.get(p)).filter(Boolean))].map((user_id) => ({ task_id, user_id })));
    await client.query(
      `insert into itm.task_pics (task_id, user_id) select task_id, user_id from jsonb_to_recordset($1::jsonb) as p(task_id int, user_id uuid) on conflict do nothing`,
      [JSON.stringify(pics)],
    );
    await client.query('commit');
    console.log(`Selesai: ${tasks.length} tugas, ${checklist.length} item checklist, ${segments.length} jam kerja harian, ${pics.length} relasi PIC.`);
  }
} catch (e) {
  try { await client.query('rollback'); } catch {}
  throw e;
} finally {
  client.release();
  await pool.end();
}
warnings.slice(0, 20).forEach((w) => console.warn('Peringatan:', w));
if (warnings.length > 20) console.warn(`... dan ${warnings.length - 20} peringatan lain`);
