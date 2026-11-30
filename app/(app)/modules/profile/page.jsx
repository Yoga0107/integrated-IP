import Profile from '@/components/Profile';
import { requirePage } from '@/lib/dal';
import { query } from '@/lib/db';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata() {
  const t = await getT();
  return { title: `${t('module.profile')} | IIMS` };
}

export default async function Page() {
  const user = await requirePage({ module: 'profile' });
  const r = (await query('select initials, full_name, email, role, last_login_at from core.users where id = $1', [user.id])).rows[0];
  const profile = { initials: r.initials, fullName: r.full_name, email: r.email, role: r.role, lastLoginAt: r.last_login_at ? r.last_login_at.toISOString() : null };
  return <Profile profile={profile} />;
}
