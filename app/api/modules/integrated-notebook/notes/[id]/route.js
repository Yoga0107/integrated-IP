import { NextResponse } from 'next/server';
import { getT } from '@/lib/i18n/server';
import { authorize } from '@/lib/dal';
import { query, withTransaction } from '@/lib/db';
import { parseNote } from '@/lib/notebook';

export const dynamic = 'force-dynamic';
const MODULE = 'integrated-notebook';
const fail = (error, status = 500) => NextResponse.json({ error }, { status });
const validId = (v) => /^\d{1,15}$/.test(String(v));

export async function PUT(req, { params }) {
  const t = await getT();
  const { user, error } = await authorize({ module: MODULE });
  if (error) return error;
  try {
    const { id } = await params;
    if (!validId(id)) return fail(t('err.noteNotFound'), 404);
    const p = parseNote(await req.json().catch(() => ({})), t);
    if (p.error) return fail(p.error, 400);

    const updatedAt = await withTransaction(async (c) => {
      const upd = await c.query(
        'update inb.notes set title = $2, content = $3, updated_by = $4 where id = $1 returning updated_at',
        [id, p.title, p.content, user.id],
      );
      if (upd.rowCount === 0) return null;
      await c.query('delete from inb.note_links where note_id = $1', [id]);
      if (p.links.length) {
        await c.query(
          `insert into inb.note_links (note_id, label, url, sort_order)
           select $1, label, url, sort_order from jsonb_to_recordset($2::jsonb) as x(label text, url text, sort_order int)`,
          [id, JSON.stringify(p.links)],
        );
      }
      return upd.rows[0].updated_at;
    });
    if (!updatedAt) return fail(t('err.noteNotFound'), 404);
    return NextResponse.json({ ok: true, updatedAt, updatedBy: user.initials ?? '' });
  } catch (e) { console.error(e); return fail(t('err.saveFailed')); }
}

export async function DELETE(_req, { params }) {
  const t = await getT();
  const { error } = await authorize({ module: MODULE });
  if (error) return error;
  try {
    const { id } = await params;
    if (!validId(id)) return fail(t('err.noteNotFound'), 404);
    const res = await query('delete from inb.notes where id = $1', [id]);
    if (res.rowCount === 0) return fail(t('err.noteNotFound'), 404);
    return NextResponse.json({ ok: true });
  } catch (e) { console.error(e); return fail(t('err.saveFailed')); }
}
