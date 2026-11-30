import Profile from '@/components/Profile';
import { requirePage } from '@/lib/dal';
import { getProfile } from '@/lib/profile';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata() {
  const t = await getT();
  return { title: `${t('module.profile')} | IIMS` };
}

export default async function Page() {
  const user = await requirePage({ module: 'profile' });
  return <Profile profile={await getProfile(user.id)} />;
}
