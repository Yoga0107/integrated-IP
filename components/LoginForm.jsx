'use client';

import { useState } from 'react';
import { Factory, Loader2 } from 'lucide-react';
import Preferences from '@/components/Preferences';
import { useT } from '@/components/I18nProvider';

export default function LoginForm() {
  const t = useT();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t('login.failed'));
      window.location.href = data.mustChangePassword ? '/change-password' : '/';
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const field = 'w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white';

  return (
    <main className="relative min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Preferences className="absolute top-3 right-3" />
      <form onSubmit={onSubmit} className="w-full max-w-sm bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-4">
        <div>
          <Factory className="text-blue-600 mb-2" />
          <h1 className="text-xl font-bold text-slate-900 leading-tight">Industrial Performance Integrated System</h1>
        </div>
        <div>
          <label htmlFor="email" className="block text-xs font-semibold text-slate-500 mb-1.5">{t('login.email')}</label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor="password" className="block text-xs font-semibold text-slate-500 mb-1.5">{t('login.password')}</label>
          <input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        </div>
        {error && <p role="alert" className="text-red-500 text-xs font-medium">{error}</p>}
        <button type="submit" disabled={loading} className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg font-semibold transition-colors">
          {loading && <Loader2 size={16} className="animate-spin" />} {t('login.submit')}
        </button>
      </form>
    </main>
  );
}
