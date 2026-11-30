import { NextResponse } from 'next/server';
import { getT } from '@/lib/i18n/server';
import { authorize } from '@/lib/dal';
import { query, withTransaction } from '@/lib/db';
import { parseSheets } from '@/lib/sheets';

export const dynamic = 'force-dynamic';
const MODULE = 'ip-task-management';
const MAX_ID = 9999;
const MAX_DEPTH = 50;
const YMD = /^\d{4}-\d{2}-\d{2}$/;

const fail = (error, status = 500) => NextResponse.json({ error }, { status });
const validYmd = (s) => {
  if (typeof s !== 'string' || !YMD.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

// Respons berbentuk pohon (sama dengan yang dipakai UI): induk -> children[]
export async function GET() {
  const t = await getT();
  const { error } = await authorize({ module: MODULE });
  if (error) return error;
  try {
    const [sheetRows, tasks, checklist, segments] = await Promise.all([
      query('select id, name from itm.sheets order by sort_order, id'),
      query(
        `select t.id, t.sheet_id, t.parent_id, t.name, t.remarks, to_char(t.due_date, 'YYYY-MM-DD') as due_date, t.status, t.is_expanded,
                coalesce(string_agg(u.initials, ', ' order by u.initials) filter (where u.id is not null), '') as pic
           from itm.tasks t
           left join itm.task_pics tp on tp.task_id = t.id
           left join core.users u on u.id = tp.user_id
          group by t.id
          order by t.sort_order, t.id`,
      ),
      query('select id, task_id, text, is_completed from itm.task_checklist_items order by task_id, sort_order, id'),
      query(`select task_id, to_char(work_date, 'YYYY-MM-DD') as d, hours, remarks from itm.task_segments order by task_id, work_date`),
    ]);

    const nodes = new Map();
    for (const r of tasks.rows) {
      nodes.set(r.id, {
        id: String(r.id), sheetId: r.sheet_id, name: r.name, pic: r.pic, dueDate: r.due_date ?? '', status: r.status ?? '', remarks: r.remarks,
        isExpanded: r.is_expanded, checklists: [], segments: [], children: [],
      });
    }
    for (const c of checklist.rows) nodes.get(c.task_id)?.checklists.push({ id: String(c.id), text: c.text, isCompleted: c.is_completed });
    for (const s of segments.rows) nodes.get(s.task_id)?.segments.push({ date: s.d, hours: Number(s.hours), remarks: s.remarks });

    const roots = [];
    for (const r of tasks.rows) {
      const parent = r.parent_id == null ? null : nodes.get(r.parent_id);
      (parent ? parent.children : roots).push(nodes.get(r.id));
    }
    const sheets = sheetRows.rows.map((r) => ({ id: r.id, name: r.name }));
    return NextResponse.json({ sheets, tasks: roots }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) { console.error(e); return fail(t('err.readFailed')); }
}

// Menerima seluruh pohon tugas, memecahnya ke tabel master (tasks, checklist, PIC) dan transaksi (segments),
// semuanya dalam SATU transaksi database.
export async function PUT(req) {
  const t = await getT();
  const { error } = await authorize({ module: MODULE });
  if (error) return error;
  try {
    const { tasks, sheets: rawSheets } = await req.json().catch(() => ({}));
    if (!Array.isArray(tasks)) return fail(t('err.tasksArray'), 400);

    // --- master: sheet ---
    const parsed = parseSheets(rawSheets, t);
    if (parsed.error) return fail(parsed.error, 400);
    const { sheets, ids: sheetIds } = parsed;

    // --- ratakan pohon (urutan pre-order = sort_order) ---
    const flat = [];
    const seen = new Set();
    let problem = null;
    const walk = (nodes, parentId, depth, sheetId) => {
      if (depth > MAX_DEPTH) { problem = t('err.badTree'); return; }
      for (const n of nodes) {
        if (problem) return;
        const id = Number(n?.id);
        if (!Number.isInteger(id) || id < 1 || id > MAX_ID) { problem = t('err.invalidId', { id: n?.id, max: MAX_ID }); return; }
        if (seen.has(id)) { problem = t('err.dupId', { id }); return; }
        seen.add(id);
        // tugas utama (root) menentukan sheet; seluruh sub-tugasnya otomatis ikut sheet root-nya
        const sheet = parentId === null ? Number(n?.sheetId) : sheetId;
        if (!sheetIds.has(sheet)) { problem = t('err.sheetNotFound', { id }); return; }
        const children = Array.isArray(n.children) ? n.children : [];
        flat.push({ node: n, id, parentId, sheet, leaf: children.length === 0, sort: flat.length });
        walk(children, id, depth + 1, sheet);
      }
    };
    walk(tasks, null, 1, null);
    if (problem) return fail(problem, 400);

    const statusSet = new Set((await query('select code from itm.statuses')).rows.map((r) => r.code));

    // --- master: tugas. Hanya tugas paling bawah (leaf) yang menyimpan PIC/tenggat/status/checklist/jam kerja ---
    const rows = [], checklist = [], segments = [], picRefs = [];
    for (const f of flat) {
      const n = f.node;
      const row = { id: f.id, sheet_id: f.sheet, parent_id: f.parentId, name: String(n.name ?? ''), remarks: String(n.remarks ?? ''),
        due_date: null, status: null, is_expanded: n.isExpanded !== false, sort_order: f.sort };
      if (f.leaf) {
        const due = typeof n.dueDate === 'string' ? n.dueDate.trim() : '';
        if (due) { if (!validYmd(due)) return fail(t('err.badDate', { value: due }), 400); row.due_date = due; }
        const st = String(n.status ?? '').trim();
        if (st) { if (!statusSet.has(st)) return fail(t('err.badStatus', { value: st }), 400); row.status = st; }

        for (const ini of new Set(String(n.pic ?? '').split(',').map((p) => p.trim().toUpperCase()).filter(Boolean))) picRefs.push({ task_id: f.id, initials: ini });

        (Array.isArray(n.checklists) ? n.checklists : []).forEach((c, i) => {
          const text = String(c?.text ?? '').trim();
          if (text) checklist.push({ task_id: f.id, text, is_completed: c?.isCompleted === true, sort_order: i });
        });

        // --- transaksi: jam kerja harian (satu baris per tugas per tanggal) ---
        const byDate = new Map();
        for (const sg of Array.isArray(n.segments) ? n.segments : []) {
          if (sg?.hours === '' || sg?.hours == null) continue;
          const date = typeof sg.date === 'string' ? sg.date.slice(0, 10) : '';
          if (!validYmd(date)) return fail(t('err.badDate', { value: String(sg?.date) }), 400);
          const hours = Number(sg.hours);
          if (!Number.isFinite(hours) || hours < 0 || hours > 24) return fail(t('err.badHours'), 400);
          byDate.set(date, { task_id: f.id, work_date: date, hours: Math.round(hours * 100) / 100, remarks: String(sg.remarks ?? '') });
        }
        segments.push(...byDate.values());
      }
      rows.push(row);
    }

    // --- PIC harus ada di master user ---
    const wanted = [...new Set(picRefs.map((p) => p.initials))];
    const found = wanted.length ? (await query('select id, initials from core.users where initials = any($1::text[])', [wanted])).rows : [];
    const userId = new Map(found.map((u) => [u.initials, u.id]));
    const unknown = wanted.filter((w) => !userId.has(w));
    if (unknown.length) return fail(t('err.unknownPic', { list: unknown.join(', ') }), 400);
    const pics = picRefs.map((p) => ({ task_id: p.task_id, user_id: userId.get(p.initials) }));

    const ids = [...seen];
    const stats = await withTransaction(async (c) => {
      // sheet dulu (tugas merujuk ke sheet); sheet yang dihapus dari UI dibuang setelah tugasnya
      await c.query(
        `insert into itm.sheets (id, name, sort_order)
         select id, name, sort_order from jsonb_to_recordset($1::jsonb) as x(id int, name text, sort_order int)
         on conflict (id) do update set name = excluded.name, sort_order = excluded.sort_order`,
        [JSON.stringify(sheets)],
      );
      await c.query(
        `insert into itm.tasks (id, sheet_id, parent_id, name, remarks, due_date, status, is_expanded, sort_order)
         select id, sheet_id, parent_id, name, remarks, due_date, status, is_expanded, sort_order
           from jsonb_to_recordset($1::jsonb) as x(id int, sheet_id int, parent_id int, name text, remarks text, due_date date, status text, is_expanded boolean, sort_order int)
         on conflict (id) do update set sheet_id = excluded.sheet_id, parent_id = excluded.parent_id, name = excluded.name, remarks = excluded.remarks,
           due_date = excluded.due_date, status = excluded.status, is_expanded = excluded.is_expanded, sort_order = excluded.sort_order`,
        [JSON.stringify(rows)],
      );
      const del = await c.query('delete from itm.tasks where id <> all($1::int[])', [ids]);
      await c.query('delete from itm.sheets where id <> all($1::int[])', [[...sheetIds]]);

      await c.query('delete from itm.task_checklist_items where task_id = any($1::int[])', [ids]);
      await c.query(
        `insert into itm.task_checklist_items (task_id, text, is_completed, sort_order)
         select task_id, text, is_completed, sort_order
           from jsonb_to_recordset($1::jsonb) as x(task_id int, text text, is_completed boolean, sort_order int)`,
        [JSON.stringify(checklist)],
      );

      const S = JSON.stringify(segments);
      await c.query(
        `delete from itm.task_segments s where not exists (
           select 1 from jsonb_to_recordset($1::jsonb) as x(task_id int, work_date date)
            where x.task_id = s.task_id and x.work_date = s.work_date)`,
        [S],
      );
      await c.query(
        `insert into itm.task_segments (task_id, work_date, hours, remarks)
         select task_id, work_date, hours, remarks
           from jsonb_to_recordset($1::jsonb) as x(task_id int, work_date date, hours numeric, remarks text)
         on conflict (task_id, work_date) do update set hours = excluded.hours, remarks = excluded.remarks
           where itm.task_segments.hours is distinct from excluded.hours or itm.task_segments.remarks is distinct from excluded.remarks`,
        [S],
      );

      const P = JSON.stringify(pics);
      await c.query(
        `delete from itm.task_pics tp where not exists (
           select 1 from jsonb_to_recordset($1::jsonb) as p(task_id int, user_id uuid)
            where p.task_id = tp.task_id and p.user_id = tp.user_id)`,
        [P],
      );
      await c.query(
        `insert into itm.task_pics (task_id, user_id)
         select task_id, user_id from jsonb_to_recordset($1::jsonb) as p(task_id int, user_id uuid)
         on conflict do nothing`,
        [P],
      );
      return { sheets: sheets.length, tasks: rows.length, deletedTasks: del.rowCount, segments: segments.length };
    });

    return NextResponse.json({ ok: true, ...stats });
  } catch (e) { console.error(e); return fail(t('err.saveFailed')); }
}
