// Hash password dengan scrypt (bawaan Node, tanpa dependensi native).
// Parameter mengikuti rekomendasi OWASP: N=2^16, r=8, p=2.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const N = 65536, R = 8, P = 2, KEYLEN = 64, MAXMEM = 256 * 1024 * 1024;

const derive = (password, salt, n, r, p) =>
  new Promise((resolve, reject) =>
    scrypt(password, salt, KEYLEN, { N: n, r, p, maxmem: MAXMEM }, (err, key) => (err ? reject(err) : resolve(key))));

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, N, R, P);
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password, stored) {
  const [alg, n, r, p, salt, hash] = String(stored).split('$');
  if (alg !== 'scrypt' || !hash) return false;
  const expected = Buffer.from(hash, 'base64');
  const key = await derive(password, Buffer.from(salt, 'base64'), +n, +r, +p);
  return key.length === expected.length && timingSafeEqual(key, expected);
}
