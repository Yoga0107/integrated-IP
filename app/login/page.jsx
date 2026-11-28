import { redirect } from 'next/navigation';
import LoginForm from '@/components/LoginForm';
import { getSessionUser } from '@/lib/session';

export default async function LoginPage() {
  if (await getSessionUser()) redirect('/');
  return <LoginForm />;
}
