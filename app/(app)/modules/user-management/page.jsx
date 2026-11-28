import UsersAdmin from '@/components/UsersAdmin';
import { requirePage } from '@/lib/dal';

export const metadata = { title: 'Manajemen User | IPIS' };

export default async function Page() {
  await requirePage({ module: 'user-management' }); // modul adminOnly -> hanya admin
  return <UsersAdmin />;
}
