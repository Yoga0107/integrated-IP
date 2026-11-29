import { NextResponse } from 'next/server';
import { getT } from '@/lib/i18n/server';
import { authorize } from '@/lib/dal';
import { query, withTransaction } from '@/lib/db';

export const dynamic = 'force-dynamic';
const MODULE = 'ip-masterplan';
const MAX_ID = 9999;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Kunci bulan UI "2025-May" <-> tanggal 1 bulan tsb di database
const keyToDate = (k) => {
  const m = /^(\d{4})-([A-Za-z]{3})$/.exec(k);
  const i = m ? MONTHS.indexOf(m[2]) : -1;
  return i < 0 ? null : `${m[1]}-${String(i + 1).padStart(2, '0')}-01`;
};
const ymToKey = (ym) => { const [y, m] = ym.split('-'); return `${y}-${MONTHS[+m - 1]}`; };

const validId = (v) => Number.isInteger(v) && v >= 1 && v <= MAX_ID;
const fail = (error, status = 500) => NextResponse.json({ error }, { status });

export async function GET() {
  const t = await getT();
  const { error } = await authorize({ module: MODULE });
  if (error) return error;
  try {
    const [acts, entries] = await Promise.all([
      query('select id, parent_id, name, remarks, is_expanded from ipm.activities order by sort_order, id'),
      query(
        `select e.activity_id, e.kind, to_char(e.period, 'YYYY-MM') as ym, e.remarks,
                coalesce(array_agg(u.initials order by u.initials) filter (where u.id is not null), '{}') as pics
           from ipm.schedule_entries e
           left join ipm.schedule_entry_pics sp on sp.entry_id = e.id
           left join core.users u on u.id = sp.user_id
          group by e.id`,
      ),
    ]);

    const byActivity = new Map();
    for (const e of entries.rows) {
      if (!byActivity.has(e.activity_id)) byActivity.set(e.activity_id, []);
      byActivity.get(e.activity_id).push(e);
    }

    // Bentuk respons sama dengan yang dipakai UI (plan/actual/details per kunci bulan)
    const tasks = acts.rows.map((a) => {
      const plan = {}, actual = {}, details = { plan: {}, actual: {} };
      for (const e of byActivity.get(a.id) ?? []) {
        const key = ymToKey(e.ym);
        (e.kind === 'plan' ? plan : actual)[key] = true;
        details[e.kind][key] = { pics: e.pics, remarks: e.remarks };
      }
      return {
        id: String(a.id),
        parentId: a.parent_id == null ? null : String(a.parent_id),
        name: a.name, remarks: a.remarks, isExpanded: a.is_expanded, plan, actual, details,
      };
    });
    return NextResponse.json(tasks, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) { console.error(e); return fail(t('err.readFailed')); }
}

// Menerima seluruh daftar task dari UI, lalu memecahnya ke tabel master (activities)
// dan transaksi (schedule_entries + PIC). Semua dalam SATU transaksi database.
export async function PUT(req) {
  const t = await getT();
  const { error } = await authorize({ module: MODULE });
  if (error) return error;
  try {
    const { tasks } = await req.json().catch(() => ({}));
    if (!Array.isArray(tasks)) return fail(t('err.tasksArray'), 400);

    // --- master: aktivitas ---
    const activities = tasks.map((t, i) => ({
      id: Number(t.id),
      parent_id: t.parentId == null || t.parentId === '' ? null : Number(t.parentId),
      name: t.name ?? '',
      remarks: t.remarks ?? '',
      is_expanded: t.isExpanded !== false,
      sort_order: i,
    }));
    const ids = new Set();
    for (const a of activities) {
      if (!validId(a.id)) return fail(t('err.invalidId', { id: a.id, max: MAX_ID }), 400);
      if (ids.has(a.id)) return fail(t('err.dupId', { id: a.id }), 400);
      ids.add(a.id);
    }
    for (const a of activities) {
      if (a.parent_id !== null && (!validId(a.parent_id) || !ids.has(a.parent_id))) return fail(t('err.parentNotFound', { id: a.parent_id }), 400);
    }

    // --- transaksi: hanya aktivitas paling bawah (leaf); induk dihitung otomatis oleh UI ---
    const parents = new Set(activities.map((a) => a.parent_id).filter((p) => p !== null));
    const entries = [];
    const picRefs = []; // { activity_id, kind, period, initials }
    for (const t of tasks) {
      const activity_id = Number(t.id);
      if (parents.has(activity_id)) continue;
      for (const kind of ['plan', 'actual']) {
        for (const key of Object.keys(t[kind] || {})) {
          if (t[kind][key] !== true) continue;
          const period = keyToDate(key);
          if (!period) return fail(t('err.badMonth', { key }), 400);
          const d = t.details?.[kind]?.[key] || {};
          const initials = [...new Set((Array.isArray(d.pics) ? d.pics : d.pic ? [d.pic] : []).map((p) => String(p).trim().toUpperCase()).filter(Boolean))];
          entries.push({ activity_id, kind, period, remarks: String(d.remarks ?? '') });
          initials.forEach((ini) => picRefs.push({ activity_id, kind, period, initials: ini }));
        }
      }
    }

    // --- PIC harus ada di master user ---
    const wanted = [...new Set(picRefs.map((p) => p.initials))];
    const found = wanted.length ? (await query('select id, initials from core.users where initials = any($1::text[])', [wanted])).rows : [];
    const userId = new Map(found.map((u) => [u.initials, u.id]));
    const unknown = wanted.filter((w) => !userId.has(w));
    if (unknown.length) return fail(t('err.unknownPic', { list: unknown.join(', ') }), 400);
    const pics = picRefs.map((p) => ({ activity_id: p.activity_id, kind: p.kind, period: p.period, user_id: userId.get(p.initials) }));

    const stats = await withTransaction(async (c) => {
      await c.query(
        `insert into ipm.activities (id, parent_id, name, remarks, is_expanded, sort_order)
         select id, parent_id, name, remarks, is_expanded, sort_order
           from jsonb_to_recordset($1::jsonb) as x(id int, parent_id int, name text, remarks text, is_expanded boolean, sort_order int)
         on conflict (id) do update set parent_id = excluded.parent_id, name = excluded.name,
           remarks = excluded.remarks, is_expanded = excluded.is_expanded, sort_order = excluded.sort_order`,
        [JSON.stringify(activities)],
      );
      const delAct = await c.query('delete from ipm.activities where id <> all($1::int[])', [[...ids]]);

      const E = JSON.stringify(entries);
      await c.query(
        `delete from ipm.schedule_entries e where not exists (
           select 1 from jsonb_to_recordset($1::jsonb) as x(activity_id int, kind text, period date)
            where x.activity_id = e.activity_id and x.kind = e.kind and x.period = e.period)`,
        [E],
      );
      await c.query(
        `insert into ipm.schedule_entries (activity_id, kind, period, remarks)
         select activity_id, kind, period, remarks
           from jsonb_to_recordset($1::jsonb) as x(activity_id int, kind text, period date, remarks text)
         on conflict (activity_id, kind, period) do update set remarks = excluded.remarks
           where ipm.schedule_entries.remarks is distinct from excluded.remarks`,
        [E],
      );

      const P = JSON.stringify(pics);
      await c.query(
        `delete from ipm.schedule_entry_pics sp using ipm.schedule_entries e
          where sp.entry_id = e.id and not exists (
            select 1 from jsonb_to_recordset($1::jsonb) as p(activity_id int, kind text, period date, user_id uuid)
             where p.activity_id = e.activity_id and p.kind = e.kind and p.period = e.period and p.user_id = sp.user_id)`,
        [P],
      );
      await c.query(
        `insert into ipm.schedule_entry_pics (entry_id, user_id)
         select e.id, p.user_id
           from jsonb_to_recordset($1::jsonb) as p(activity_id int, kind text, period date, user_id uuid)
           join ipm.schedule_entries e on e.activity_id = p.activity_id and e.kind = p.kind and e.period = p.period
         on conflict do nothing`,
        [P],
      );
      return { activities: activities.length, deletedActivities: delAct.rowCount, entries: entries.length };
    });

    return NextResponse.json({ ok: true, ...stats });
  } catch (e) { console.error(e); return fail(t('err.saveFailed')); }
}
