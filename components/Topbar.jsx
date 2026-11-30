'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft, Factory, KeyRound, LogOut, Users } from 'lucide-react';
import Preferences from '@/components/Preferences';
import { useT } from '@/components/I18nProvider';

export default function Topbar({ name, email, admin }) {
  const t = useT();
  const pathname = usePathname();
  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  };
  const link = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100';

  return (
    <header className="flex-shrink-0 bg-white border-b border-slate-200 px-3 md:px-4 py-2 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 md:gap-4 min-w-0">
        {pathname !== '/' && (
          <Link href="/" className={`${link} border border-slate-200 flex-shrink-0`}>
            <ArrowLeft size={14} /> {t('nav.home')}
          </Link>
        )}
        <Link href="/" className="flex items-center gap-2 font-bold text-slate-900 min-w-0">
          <Factory size={20} className="text-blue-600 flex-shrink-0" />
          <span className="truncate hidden lg:inline">Industrial Performance Integrated System</span>
          <span className="lg:hidden">IPIS</span>
        </Link>
        {/* {admin && <Link href="/modules/user-management" className={`${link} hidden sm:flex`}><Users size={14} /> {t('module.user-management')}</Link>} */}
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        <span className="text-xs text-slate-500 hidden md:inline mr-2 truncate max-w-[200px]" title={email}>{name || email}</span>
        <Preferences className="mr-1" />
        <Link href="/change-password" className={link} title={t('nav.changePassword')}><KeyRound size={14} /> <span className="hidden xl:inline">{t('nav.changePassword')}</span></Link>
        <button onClick={logout} className={link} title={t('nav.logout')}><LogOut size={14} /> <span className="hidden sm:inline">{t('nav.logout')}</span></button>
      </div>
    </header>
  );
}
