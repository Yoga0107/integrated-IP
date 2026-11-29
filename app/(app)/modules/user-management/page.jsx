import UsersAdmin from '@/components/UsersAdmin';
import { requirePage } from '@/lib/dal';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata() {
  const t = await getT();
  return { title: `${t('module.user-management')} | IPIS` };
}

export default async function Page() {
  await requirePage({ module: 'user-management' }); // modul adminOnly -> hanya admin
  return <UsersAdmin />;
}
