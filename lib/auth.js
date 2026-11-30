import { MODULES } from '@/lib/modules';

export const isAdmin = (u) => u?.role === 'admin';

// Modul everyone: semua user yang login. Modul adminOnly: hanya admin. Lainnya: admin atau user yang diberi akses.
// Modul tak terdaftar -> ditolak.
export const canAccessModule = (u, id) => {
  const m = MODULES.find((x) => x.id === id);
  if (!m || !u) return false;
  if (m.everyone) return true;
  if (isAdmin(u)) return true;
  return !m.adminOnly && Array.isArray(u.modules) && u.modules.includes(id);
};

export const validatePassword = (pw) =>
  typeof pw === 'string' && pw.length >= 8 && pw.length <= 128 && /[A-Za-z]/.test(pw) && /\d/.test(pw)
    ? null
    : 'err.pwRule';
