import { NextResponse } from 'next/server';
import { getT } from '@/lib/i18n/server';
import { authorize } from '@/lib/dal';
import { query } from '@/lib/db';
import { hashPassword, verifyPassword } from '@/lib/hash.mjs';
import { validatePassword } from '@/lib/auth';

export async function POST(req) {
  const t = await getT();
  const { user, error } = await authorize({ allowMustChange: true });
  if (error) return error;
  // Tanpa password lama hanya boleh untuk kasus wajib-ganti; selebihnya lewat modul Profile (butuh password saat ini)
  if (!user.mustChangePassword) return NextResponse.json({ error: t('err.useProfile') }, { status: 403 });
  try {
    const { password } = await req.json().catch(() => ({}));
    const invalid = validatePassword(password);
    if (invalid) return NextResponse.json({ error: t(invalid) }, { status: 400 });

    const { rows } = await query('select password_hash from core.users where id = $1', [user.id]);
    if (await verifyPassword(password, rows[0].password_hash)) {
      return NextResponse.json({ error: t('err.pwSame') }, { status: 400 });
    }

    await query('update core.users set password_hash = $1, must_change_password = false where id = $2', [await hashPassword(password), user.id]);
    // Sesi lain milik user ini dicabut; sesi saat ini tetap berlaku
    await query('delete from core.sessions where user_id = $1 and id <> $2', [user.id, user.sessionId]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('change-password error', e);
    return NextResponse.json({ error: t('err.server') }, { status: 500 });
  }
}
