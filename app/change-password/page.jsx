import { redirect } from 'next/navigation';
import ChangePasswordForm from '@/components/ChangePasswordForm';
import { requirePage } from '@/lib/dal';

export default async function ChangePasswordPage() {
  const user = await requirePage({ allowMustChange: true });
  if (!user.mustChangePassword) redirect('/modules/profile'); // ganti password sukarela kini lewat modul Profile
  return <ChangePasswordForm forced />;
}
