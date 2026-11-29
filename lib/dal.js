import 'server-only';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/session';
import { getT } from '@/lib/i18n/server';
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
  const t = await getT();
  const fail = (status, key) => ({ error: NextResponse.json({ error: t(key) }, { status }) });
  const user = await getSessionUser();
  if (!user) return fail(401, 'err.unauthorized');
  if (user.mustChangePassword && !allowMustChange) return fail(403, 'err.pwChangeRequired');
  if (admin && !isAdmin(user)) return fail(403, 'err.forbidden');
  if (module && !canAccessModule(user, module)) return fail(403, 'err.forbidden');
  return { user };
}
