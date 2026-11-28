// Pakai: npm run create-admin -- admin@perusahaan.com "Sementara123" ADM "Nama Admin"
// Admin pertama juga wajib mengganti password saat login pertama.
import { createPool } from './_db.mjs';
import { hashPassword } from '../lib/hash.mjs';

const [email, password, rawInitials, ...nameParts] = process.argv.slice(2);
const initials = String(rawInitials ?? '').trim().toUpperCase();
if (!email || !password || !initials) {
  console.error('Pakai: npm run create-admin -- <email> <password-sementara> <INISIAL> "<Nama>"');
  process.exit(1);
}
if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) { console.error('Password minimal 8 karakter, huruf dan angka.'); process.exit(1); }
if (!/^[A-Z0-9]{2,6}$/.test(initials)) { console.error('Inisial harus 2-6 karakter huruf/angka (contoh: ADM).'); process.exit(1); }

const pool = createPool();
try {
  await pool.query(
    `insert into core.users (initials, full_name, email, password_hash, role, must_change_password)
     values ($1, $2, $3, $4, 'admin', true)`,
    [initials, nameParts.join(' '), email.trim().toLowerCase(), await hashPassword(password)],
  );
  console.log(`Admin dibuat: ${email} (${initials}). Login lalu ganti password sementara.`);
} catch (e) {
  console.error(e.code === '23505' ? 'Email atau inisial sudah terdaftar.' : `Gagal: ${e.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
