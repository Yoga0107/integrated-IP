import ChangePasswordForm from '@/components/ChangePasswordForm';
import { requirePage } from '@/lib/dal';

export default async function ChangePasswordPage() {
  const user = await requirePage({ allowMustChange: true });
  return <ChangePasswordForm forced={user.mustChangePassword} />;
}
