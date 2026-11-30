import TaskManagement from '@/components/TaskManagement';
import { requirePage } from '@/lib/dal';

export const metadata = { title: 'IP Task Management | IPIS' };

export default async function Page() {
  await requirePage({ module: 'ip-task-management' });
  return <div className="h-full"><TaskManagement /></div>;
}
