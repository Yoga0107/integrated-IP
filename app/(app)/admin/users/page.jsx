import UsersAdmin from '@/components/UsersAdmin';
import { requirePage } from '@/lib/dal';

export const metadata = { title: 'Kelola User | IIIS' };

export default async function Page() {
  await requirePage({ admin: true });
  return <UsersAdmin />;
}
