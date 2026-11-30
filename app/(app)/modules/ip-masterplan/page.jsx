import Masterplan from '@/components/Masterplan';
import { requirePage } from '@/lib/dal';

export const metadata = { title: 'IP & DP Masterplan | IPIS' };

export default async function Page() {
  await requirePage({ module: 'ip-masterplan' });
  return <div className="h-full"><Masterplan /></div>;
}
