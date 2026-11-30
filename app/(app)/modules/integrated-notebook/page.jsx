import Notebook from '@/components/Notebook';
import { requirePage } from '@/lib/dal';

export const metadata = { title: 'Notebook | IIIS' };

export default async function Page() {
  await requirePage({ module: 'integrated-notebook' });
  return <div className="h-full"><Notebook /></div>;
}
