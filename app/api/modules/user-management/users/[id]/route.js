import { NextResponse } from 'next/server';
import { getT } from '@/lib/i18n/server';
import { authorize } from '@/lib/dal';
import { withTransaction } from '@/lib/db';
import { hashPassword } from '@/lib/hash.mjs';
import { generatePassword } from '@/lib/password';
import { ASSIGNABLE_IDS } from '@/lib/modules';
import { parseProfileExtra } from '@/lib/profile-fields';
import { INITIALS_HELP, USER_SELECT, normEmail, normInitials, toUser, uniqueError } from '@/lib/users';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MODULE = 'user-management';
const fail = (error, status = 500) => NextResponse.json({ error }, { status });

export async function PATCH(req, { params }) {
  const t = await getT();
  const { user: me, error } = await authorize({ module: MODULE });
  if (error) return error;
  try {
    const { id } = await params;
    if (!UUID.test(id)) return fail(t('err.invalidUserId'), 400);
    const body = await req.json().catch(() => ({}));

    // Cegah admin mengunci dirinya sendiri
    if (id === me.id && (body.disabled === true || (body.role && body.role !== 'admin'))) {
      return fail(t('err.selfProtect'), 400);
    }

    const extra = parseProfileExtra(body);
    if (extra.error) {
      const { key, field, max } = extra.error;
      return fail(t(key, { field: t(`pf.f.${field}`), max }), 400);
    }

    // Hash dihitung di luar transaksi (mahal) agar kunci baris tidak ditahan lama
    const needsTemp = body.resetPassword === true || body.enableLogin === true;
    const tempPassword = needsTemp ? generatePassword() : undefined;
    const tempHash = needsTemp ? await hashPassword(tempPassword) : null;

    const out = await withTransaction(async (c) => {
      const cur = (await c.query('select email, password_hash from core.users where id = $1 for update', [id])).rows[0];
      if (!cur) return { status: 404, error: t('err.userNotFound') };
      const hasLogin = cur.password_hash !== null;

      const sets = new Set();
      const vals = [];
      const add = (col, val) => { vals.push(val); sets.add(`${col} = $${vals.length}`); };
      let revoke = false;

      if (body.initials !== undefined) {
        const ini = normInitials(body.initials);
        if (!ini) return { status: 400, error: t(INITIALS_HELP) };
        add('initials', ini);
      }
      if (body.fullName !== undefined) add('full_name', String(body.fullName).trim());
      if (body.role) {
        if (body.role === 'admin' && !hasLogin && !body.enableLogin) return { status: 400, error: t('err.adminNeedsLogin') };
        add('role', body.role === 'admin' ? 'admin' : 'user');
      }
      for (const [col, v] of Object.entries(extra.values)) add(col, v); // informasi tambahan (opsional)
      if (typeof body.disabled === 'boolean') {
        add('disabled', body.disabled);
        if (!body.disabled) { sets.add('failed_attempts = 0'); sets.add('locked_until = null'); }
        else revoke = true;
      }
      if (body.enableLogin) {
        if (hasLogin) return { status: 400, error: t('err.alreadyLogin') };
        const email = normEmail(body.email ?? cur.email);
        if (!email) return { status: 400, error: t('err.badEmail') };
        add('email', email); add('password_hash', tempHash);
        sets.add('must_change_password = true'); revoke = true;
      } else if (body.resetPassword) {
        if (!hasLogin) return { status: 400, error: t('err.noLogin') };
        add('password_hash', tempHash);
        sets.add('must_change_password = true'); sets.add('failed_attempts = 0'); sets.add('locked_until = null'); revoke = true;
      }

      const modules = Array.isArray(body.modules) ? [...new Set(body.modules.filter((m) => ASSIGNABLE_IDS.includes(m)))] : null;
      if (!sets.size && !modules) return { status: 400, error: t('err.noChanges') };

      if (sets.size) { vals.push(id); await c.query(`update core.users set ${[...sets].join(', ')} where id = $${vals.length}`, vals); }
      if (modules) {
        await c.query('delete from core.user_module_access where user_id = $1', [id]);
        if (modules.length) await c.query('insert into core.user_module_access (user_id, module_id) select $1, unnest($2::text[])', [id, modules]);
      }
      if (revoke) await c.query('delete from core.sessions where user_id = $1', [id]);

      return { ok: true, row: (await c.query(`${USER_SELECT} where u.id = $1`, [id])).rows[0] };
    });

    if (!out.ok) return fail(out.error, out.status);
    return NextResponse.json({ user: toUser(out.row), tempPassword });
  } catch (e) {
    const msg = uniqueError(e);
    if (msg) return fail(t(msg), 409);
    console.error(e);
    return fail(t('err.server'));
  }
}
