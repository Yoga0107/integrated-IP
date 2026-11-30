import Topbar from '@/components/Topbar';
import ProfileReminder from '@/components/ProfileReminder';
import { requirePage } from '@/lib/dal';
import { isAdmin } from '@/lib/auth';

export default async function AppLayout({ children }) {
  const user = await requirePage();
  return (
    <div className="h-screen flex flex-col bg-slate-50">
      <Topbar name={user.fullName} email={user.email} initials={user.initials} admin={isAdmin(user)} profileMissing={user.profileMissing} />
      <ProfileReminder missing={user.profileMissing} />
      <main className="flex-1 min-h-0 overflow-auto">{children}</main>
    </div>
  );
}
