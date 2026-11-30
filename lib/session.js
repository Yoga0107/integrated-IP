import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { createHash, randomBytes } from 'node:crypto';
import { query } from '@/lib/db';
import { PROFILE_SELECT, missingProfileFields, toProfileExtra } from '@/lib/profile-fields';

export const COOKIE = 'ipis_session';
const TTL_DAYS = 7;
const sha = (t) => createHash('sha256').update(t).digest('hex');

// Cookie berisi token acak; database hanya menyimpan hash-nya.
export async function createSession(userId) {
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + TTL_DAYS * 86_400_000);
  await query('insert into core.sessions (user_id, token_hash, expires_at) values ($1, $2, $3)', [userId, sha(token), expires]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await query('delete from core.sessions where token_hash = $1', [sha(token)]);
  store.delete(COOKIE);
}

// Selalu dicek ke database -> nonaktifkan user / reset password / ubah modul berlaku seketika.
export const getSessionUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const { rows } = await query(
    `select u.id, u.initials, u.email, u.full_name, u.role, u.must_change_password, u.disabled, s.id as session_id, ${PROFILE_SELECT},
            array(select a.module_id from core.user_module_access a where a.user_id = u.id) as modules
       from core.sessions s join core.users u on u.id = s.user_id
      where s.token_hash = $1 and s.expires_at > now()`,
    [sha(token)],
  );
  const u = rows[0];
  if (!u || u.disabled) return null;
  return {
    id: u.id, initials: u.initials, email: u.email, fullName: u.full_name, role: u.role, modules: u.modules ?? [],
    mustChangePassword: u.must_change_password, sessionId: u.session_id,
    // Field profil wajib yang belum diisi: hanya pengingat, tidak memblokir akses
    profileMissing: missingProfileFields(toProfileExtra(u)),
  };
});
