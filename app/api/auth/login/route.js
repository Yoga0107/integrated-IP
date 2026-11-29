import { NextResponse } from 'next/server';
import { getT } from '@/lib/i18n/server';
import { query } from '@/lib/db';
import { hashPassword, verifyPassword } from '@/lib/hash.mjs';
import { createSession } from '@/lib/session';

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

let dummy;
const dummyHash = () => (dummy ??= hashPassword('dummy-password-1')); // samakan waktu respons untuk email tak dikenal
const bad = (t) => NextResponse.json({ error: t('err.badCreds') }, { status: 401 });

export async function POST(req) {
  const t = await getT();
  try {
    const { email, password } = await req.json().catch(() => ({}));
    if (typeof email !== 'string' || typeof password !== 'string' || password.length > 256) return bad(t);

    const { rows } = await query('select * from core.users where lower(email) = lower($1)', [email.trim()]);
    const u = rows[0];
    if (!u || !u.password_hash) { await verifyPassword(password, await dummyHash()); return bad(t); }

    if (u.locked_until && new Date(u.locked_until) > new Date()) {
      const mins = Math.ceil((new Date(u.locked_until) - Date.now()) / 60000);
      return NextResponse.json({ error: t('err.locked', { n: mins }) }, { status: 429 });
    }

    if (!(await verifyPassword(password, u.password_hash))) {
      await query(
        `update core.users set
           failed_attempts = case when failed_attempts + 1 >= $2 then 0 else failed_attempts + 1 end,
           locked_until    = case when failed_attempts + 1 >= $2 then now() + make_interval(mins => $3) else locked_until end
         where id = $1`,
        [u.id, MAX_ATTEMPTS, LOCK_MINUTES],
      );
      return bad(t);
    }

    if (u.disabled) return NextResponse.json({ error: t('err.disabled') }, { status: 403 });

    await query('update core.users set failed_attempts = 0, locked_until = null, last_login_at = now() where id = $1', [u.id]);
    await query('delete from core.sessions where user_id = $1 and expires_at < now()', [u.id]);
    await createSession(u.id);
    return NextResponse.json({ ok: true, mustChangePassword: u.must_change_password });
  } catch (e) {
    console.error('login error', e);
    return NextResponse.json({ error: t('err.server') }, { status: 500 });
  }
}
