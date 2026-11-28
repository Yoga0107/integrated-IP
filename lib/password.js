import 'server-only';
import { randomInt } from 'node:crypto';

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';
const DIGIT = '23456789';

// Password sementara 12 karakter (tanpa karakter membingungkan), dijamin ada huruf & angka.
export function generatePassword() {
  const all = ALPHA + DIGIT;
  const chars = [ALPHA[randomInt(ALPHA.length)], DIGIT[randomInt(DIGIT.length)]];
  while (chars.length < 12) chars.push(all[randomInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) { const j = randomInt(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
  return chars.join('');
}
