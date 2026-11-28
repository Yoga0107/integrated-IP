import { MODULES } from '@/lib/modules';

export const isAdmin = (u) => u?.role === 'admin';

// Modul adminOnly hanya untuk admin; modul lain: admin atau user yang diberi akses. Modul tak terdaftar -> ditolak.
export const canAccessModule = (u, id) => {
  const m = MODULES.find((x) => x.id === id);
  if (!m || !u) return false;
  if (isAdmin(u)) return true;
  return !m.adminOnly && Array.isArray(u.modules) && u.modules.includes(id);
};

export const validatePassword = (pw) =>
  typeof pw === 'string' && pw.length >= 8 && pw.length <= 128 && /[A-Za-z]/.test(pw) && /\d/.test(pw)
    ? null
    : 'Password minimal 8 karakter dan harus mengandung huruf serta angka.';
