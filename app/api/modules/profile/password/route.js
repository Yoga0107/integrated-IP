import { NextResponse } from 'next/server';
import { getT } from '@/lib/i18n/server';
import { authorize } from '@/lib/dal';
import { query } from '@/lib/db';
import { hashPassword, verifyPassword } from '@/lib/hash.mjs';
import { validatePassword } from '@/lib/auth';
import { verifyCurrentPassword } from '@/lib/credentials';

const MODULE = 'profile';
const fail = (error, status = 500) => NextResponse.json({ error }, { status });

// Ganti password sukarela: wajib password saat ini. Sesi lain milik user dicabut, sesi ini tetap berlaku.
export async function POST(req) {
  const t = await getT();
  const { user, error } = await authorize({ module: MODULE });
  if (error) return error;
  try {
    const { currentPassword, newPassword } = await req.json().catch(() => ({}));

    const check = await verifyCurrentPassword(user.id, currentPassword);
    if (!check.ok) return check.reason === 'locked' ? fail(t('err.locked', { n: check.minutes }), 429) : fail(t('err.badCurrentPassword'), 400);

    const invalid = validatePassword(newPassword);
    if (invalid) return fail(t(invalid), 400);
    if (await verifyPassword(newPassword, check.hash)) return fail(t('err.pwSame'), 400);

    await query('update core.users set password_hash = $1, must_change_password = false where id = $2', [await hashPassword(newPassword), user.id]);
    await query('delete from core.sessions where user_id = $1 and id <> $2', [user.id, user.sessionId]);
    return NextResponse.json({ ok: true });
  } catch (e) { console.error(e); return fail(t('err.server')); }
}
