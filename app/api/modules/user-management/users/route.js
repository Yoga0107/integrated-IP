import { NextResponse } from 'next/server';
import { getT } from '@/lib/i18n/server';
import { authorize } from '@/lib/dal';
import { query, withTransaction } from '@/lib/db';
import { hashPassword } from '@/lib/hash.mjs';
import { generatePassword } from '@/lib/password';
import { validatePassword } from '@/lib/auth';
import { ASSIGNABLE_IDS } from '@/lib/modules';
import { parseProfileExtra } from '@/lib/profile-fields';
import { INITIALS_HELP, USER_SELECT, normEmail, normInitials, toUser, uniqueError } from '@/lib/users';

export const dynamic = 'force-dynamic';
const MODULE = 'user-management';
const fail = (error, status = 500) => NextResponse.json({ error }, { status });

export async function GET() {
  const t = await getT();
  const { error } = await authorize({ module: MODULE });
  if (error) return error;
  try {
    const { rows } = await query(`${USER_SELECT} order by u.initials`);
    return NextResponse.json(rows.map(toUser));
  } catch (e) { console.error(e); return fail(t('err.server')); }
}

// Membuat orang di master. canLogin=false -> hanya PIC (tanpa email/password, tidak bisa login).
export async function POST(req) {
  const t = await getT();
  const { error } = await authorize({ module: MODULE });
  if (error) return error;
  try {
    const body = await req.json().catch(() => ({}));
    const initials = normInitials(body.initials);
    if (!initials) return fail(t(INITIALS_HELP), 400);
    const fullName = String(body.fullName || '').trim();
    const canLogin = body.canLogin !== false;

    // Informasi tambahan profil: sepenuhnya opsional saat dibuat admin (user diingatkan melengkapinya saat login)
    const extra = parseProfileExtra(canLogin ? body : {});
    if (extra.error) {
      const { key, field, max } = extra.error;
      return fail(t(key, { field: t(`pf.f.${field}`), max }), 400);
    }
    const extraCols = Object.keys(extra.values);

    let email = null, role = 'user', modules = [], password = null, hash = null;
    if (canLogin) {
      email = normEmail(body.email);
      if (!email) return fail(t('err.badEmail'), 400);
      role = body.role === 'admin' ? 'admin' : 'user';
      modules = role === 'admin' ? [] : [...new Set((Array.isArray(body.modules) ? body.modules : []).filter((m) => ASSIGNABLE_IDS.includes(m)))];
      password = String(body.password || '');
      if (password) {
        const invalid = validatePassword(password);
        if (invalid) return fail(t(invalid), 400);
      } else {
        password = generatePassword();
      }
      hash = await hashPassword(password);
    }

    const row = await withTransaction(async (c) => {
      const ins = await c.query(
        `insert into core.users (initials, full_name, email, password_hash, role, must_change_password${extraCols.map((c) => `, ${c}`).join('')})
         values ($1, $2, $3, $4, $5, $6${extraCols.map((_, i) => `, $${7 + i}`).join('')}) returning id`,
        [initials, fullName, email, hash, role, canLogin, ...extraCols.map((c) => extra.values[c])],
      );
      const id = ins.rows[0].id;
      if (modules.length) await c.query('insert into core.user_module_access (user_id, module_id) select $1, unnest($2::text[])', [id, modules]);
      return (await c.query(`${USER_SELECT} where u.id = $1`, [id])).rows[0];
    });
    return NextResponse.json({ user: toUser(row), tempPassword: canLogin ? password : undefined }, { status: 201 });
  } catch (e) {
    const msg = uniqueError(e);
    if (msg) return fail(t(msg), 409);
    console.error(e);
    return fail(t('err.server'));
  }
}
