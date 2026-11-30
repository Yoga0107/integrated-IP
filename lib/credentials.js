import 'server-only';
import { query } from '@/lib/db';
import { verifyPassword } from '@/lib/hash.mjs';

// Batas percobaan sama dengan login: 5x salah -> akun terkunci 15 menit.
const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

// Memeriksa password saat ini untuk tindakan sensitif (ganti email / password).
// Mengembalikan { ok: true, hash } | { ok: false, reason: 'wrong' } | { ok: false, reason: 'locked', minutes }
export async function verifyCurrentPassword(userId, password) {
  const { rows } = await query('select password_hash, locked_until from core.users where id = $1', [userId]);
  const u = rows[0];
  if (!u?.password_hash) return { ok: false, reason: 'wrong' };
  if (u.locked_until && new Date(u.locked_until) > new Date()) {
    return { ok: false, reason: 'locked', minutes: Math.ceil((new Date(u.locked_until) - Date.now()) / 60000) };
  }
  if (typeof password === 'string' && password.length > 0 && password.length <= 256 && (await verifyPassword(password, u.password_hash))) {
    await query('update core.users set failed_attempts = 0 where id = $1', [userId]);
    return { ok: true, hash: u.password_hash };
  }
  await query(
    `update core.users set
       failed_attempts = case when failed_attempts + 1 >= $2 then 0 else failed_attempts + 1 end,
       locked_until    = case when failed_attempts + 1 >= $2 then now() + make_interval(mins => $3) else locked_until end
     where id = $1`,
    [userId, MAX_ATTEMPTS, LOCK_MINUTES],
  );
  return { ok: false, reason: 'wrong' };
}
