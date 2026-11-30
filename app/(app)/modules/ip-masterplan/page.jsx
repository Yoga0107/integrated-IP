import Masterplan from '@/components/Masterplan';
import { requirePage } from '@/lib/dal';

export const metadata = { title: 'Internal Masterplan | IIMS' };

export default async function Page() {
  await requirePage({ module: 'ip-masterplan' });
  return <div className="h-full"><Masterplan /></div>;
}
