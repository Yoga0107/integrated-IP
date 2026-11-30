import { NextResponse } from 'next/server';
import { getT } from '@/lib/i18n/server';
import { authorize } from '@/lib/dal';
import { query } from '@/lib/db';
import { verifyCurrentPassword } from '@/lib/credentials';
import { normEmail, uniqueError } from '@/lib/users';

export const dynamic = 'force-dynamic';
const MODULE = 'profile'; // modul "everyone": semua user yang login
const fail = (error, status = 500) => NextResponse.json({ error }, { status });

const readProfile = async (id) => {
  const r = (await query('select initials, full_name, email, role, last_login_at from core.users where id = $1', [id])).rows[0];
  return { initials: r.initials, fullName: r.full_name, email: r.email, role: r.role, lastLoginAt: r.last_login_at };
};

// Hanya data milik user yang sedang login (id diambil dari sesi, bukan dari request)
export async function GET() {
  const t = await getT();
  const { user, error } = await authorize({ module: MODULE });
  if (error) return error;
  try { return NextResponse.json(await readProfile(user.id), { headers: { 'Cache-Control': 'no-store' } }); }
  catch (e) { console.error(e); return fail(t('err.server')); }
}

// Mengubah nama dan/atau email. Inisial (identitas PIC lintas modul) dan role hanya bisa diubah admin.
// Mengganti email (identitas login) wajib menyertakan password saat ini.
export async function PATCH(req) {
  const t = await getT();
  const { user, error } = await authorize({ module: MODULE });
  if (error) return error;
  try {
    const body = await req.json().catch(() => ({}));
    const current = (await query('select full_name, email from core.users where id = $1', [user.id])).rows[0];
    const sets = [], vals = [];
    const add = (col, v) => { vals.push(v); sets.push(`${col} = $${vals.length}`); };

    if (body.fullName !== undefined) {
      const name = String(body.fullName).trim();
      if (name.length > 100) return fail(t('err.badName'), 400);
      if (name !== current.full_name) add('full_name', name);
    }
    if (body.email !== undefined) {
      const email = normEmail(body.email);
      if (!email) return fail(t('err.badEmail'), 400);
      if (email !== current.email) {
        if (!body.currentPassword) return fail(t('err.currentRequired'), 400);
        const check = await verifyCurrentPassword(user.id, body.currentPassword);
        if (!check.ok) return check.reason === 'locked' ? fail(t('err.locked', { n: check.minutes }), 429) : fail(t('err.badCurrentPassword'), 400);
        add('email', email);
      }
    }

    if (sets.length) {
      vals.push(user.id);
      await query(`update core.users set ${sets.join(', ')} where id = $${vals.length}`, vals);
    }
    return NextResponse.json(await readProfile(user.id));
  } catch (e) {
    const key = uniqueError(e);
    if (key) return fail(t(key), 409);
    console.error(e);
    return fail(t('err.server'));
  }
}
