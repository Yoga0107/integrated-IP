import { NextResponse } from 'next/server';
import { getT } from '@/lib/i18n/server';
import { authorize } from '@/lib/dal';
import { query, withTransaction } from '@/lib/db';
import { NOTE_SELECT, toNote, parseNote } from '@/lib/notebook';

export const dynamic = 'force-dynamic';
const MODULE = 'integrated-notebook';
const fail = (error, status = 500) => NextResponse.json({ error }, { status });

export async function GET() {
  const t = await getT();
  const { error } = await authorize({ module: MODULE });
  if (error) return error;
  try {
    const { rows } = await query(`${NOTE_SELECT} order by n.updated_at desc, n.id desc`);
    return NextResponse.json({ notes: rows.map(toNote) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) { console.error(e); return fail(t('err.readFailed')); }
}

export async function POST(req) {
  const t = await getT();
  const { user, error } = await authorize({ module: MODULE });
  if (error) return error;
  try {
    const body = await req.json().catch(() => ({}));
    const p = parseNote(body, t);
    if (p.error) return fail(p.error, 400);
    const id = await withTransaction(async (c) => {
      const ins = await c.query(
        'insert into inb.notes (title, content, created_by, updated_by) values ($1, $2, $3, $3) returning id',
        [p.title, p.content, user.id],
      );
      const noteId = ins.rows[0].id;
      if (p.links.length) {
        await c.query(
          `insert into inb.note_links (note_id, label, url, sort_order)
           select $1, label, url, sort_order from jsonb_to_recordset($2::jsonb) as x(label text, url text, sort_order int)`,
          [noteId, JSON.stringify(p.links)],
        );
      }
      return noteId;
    });
    const { rows } = await query(`${NOTE_SELECT} where n.id = $1`, [id]);
    return NextResponse.json({ note: toNote(rows[0]) }, { status: 201 });
  } catch (e) { console.error(e); return fail(t('err.saveFailed')); }
}
