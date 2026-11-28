'use client';

import Link from 'next/link';
import { Factory, KeyRound, LogOut, Users } from 'lucide-react';

export default function Topbar({ name, email, admin }) {
  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  };
  const link = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100';

  return (
    <header className="flex-shrink-0 bg-white border-b border-slate-200 px-3 md:px-4 py-2 flex items-center justify-between gap-3">
      <div className="flex items-center gap-4 min-w-0">
        <Link href="/" className="flex items-center gap-2 font-bold text-slate-900 min-w-0">
          <Factory size={20} className="text-blue-600 flex-shrink-0" />
          <span className="truncate hidden md:inline">Industrial Performance Integrated System</span>
          <span className="md:hidden">IPIS</span>
        </Link>
        {admin && <Link href="/modules/user-management" className={link}><Users size={14} /> Kelola User</Link>}
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        <span className="text-xs text-slate-500 hidden sm:inline mr-2 truncate max-w-[220px]" title={email}>{name || email}</span>
        <Link href="/change-password" className={link}><KeyRound size={14} /> <span className="hidden sm:inline">Ganti Password</span></Link>
        <button onClick={logout} className={link}><LogOut size={14} /> Logout</button>
      </div>
    </header>
  );
}
