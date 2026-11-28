import 'server-only';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/session';
import { canAccessModule, isAdmin } from '@/lib/auth';

// Otorisasi utama. Dipanggil di SETIAP halaman dan route handler (middleware hanya gerbang awal).

export async function requirePage({ admin = false, module = null, allowMustChange = false } = {}) {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  if (user.mustChangePassword && !allowMustChange) redirect('/change-password');
  if (admin && !isAdmin(user)) redirect('/');
  if (module && !canAccessModule(user, module)) redirect('/');
  return user;
}

export async function authorize({ admin = false, module = null, allowMustChange = false } = {}) {
  const fail = (status, error) => ({ error: NextResponse.json({ error }, { status }) });
  const user = await getSessionUser();
  if (!user) return fail(401, 'Unauthorized');
  if (user.mustChangePassword && !allowMustChange) return fail(403, 'Password harus diganti terlebih dahulu');
  if (admin && !isAdmin(user)) return fail(403, 'Forbidden');
  if (module && !canAccessModule(user, module)) return fail(403, 'Forbidden');
  return { user };
}
