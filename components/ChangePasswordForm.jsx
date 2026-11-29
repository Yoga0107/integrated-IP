'use client';

import { useState } from 'react';
import { KeyRound, Loader2 } from 'lucide-react';
import Preferences from '@/components/Preferences';
import { useT } from '@/components/I18nProvider';

export default function ChangePasswordForm({ forced }) {
  const t = useT();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const logout = async () => { await fetch('/api/auth/logout', { method: 'POST' }); window.location.href = '/login'; };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) return setError(t('cp.mismatch'));
    setLoading(true);
    const res = await fetch('/api/auth/change-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || t('cp.failed')); setLoading(false); return; }
    window.location.href = '/';
  };

  const field = 'w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white';

  return (
    <main className="relative min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Preferences className="absolute top-3 right-3" />
      <form onSubmit={onSubmit} className="w-full max-w-sm bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-4">
        <div>
          <KeyRound className="text-blue-600 mb-2" />
          <h1 className="text-xl font-bold text-slate-900">{t('cp.title')}</h1>
        </div>
        <div>
          <label htmlFor="pw" className="block text-xs font-semibold text-slate-500 mb-1.5">{t('cp.new')}</label>
          <input id="pw" type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor="pw2" className="block text-xs font-semibold text-slate-500 mb-1.5">{t('cp.confirm')}</label>
          <input id="pw2" type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field} />
        </div>
        {error && <p role="alert" className="text-red-500 text-xs font-medium">{error}</p>}
        <button type="submit" disabled={loading} className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg font-semibold transition-colors">
          {loading && <Loader2 size={16} className="animate-spin" />} {t('cp.save')}
        </button>
        <div className="text-center text-xs">
          {forced ? <button type="button" onClick={logout} className="text-slate-500 hover:text-slate-700">{t('nav.logout')}</button>
                  : <a href="/" className="text-slate-500 hover:text-slate-700">{t('cp.back')}</a>}
        </div>
      </form>
    </main>
  );
}
