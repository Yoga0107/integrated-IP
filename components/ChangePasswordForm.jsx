'use client';

import { useState } from 'react';
import { KeyRound, Loader2 } from 'lucide-react';

export default function ChangePasswordForm({ forced }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const logout = async () => { await fetch('/api/auth/logout', { method: 'POST' }); window.location.href = '/login'; };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) return setError('Konfirmasi password tidak sama.');
    setLoading(true);
    const res = await fetch('/api/auth/change-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || 'Gagal mengganti password.'); setLoading(false); return; }
    window.location.href = '/';
  };

  const field = 'w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white';

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-4">
        <div>
          <KeyRound className="text-blue-600 mb-2" />
          <h1 className="text-xl font-bold text-slate-900">Ganti password</h1>
          <p className="text-sm text-slate-500 mt-1">
            {forced ? 'Demi keamanan, ganti password sementara Anda sebelum melanjutkan.' : 'Masukkan password baru Anda.'}
          </p>
        </div>
        <div>
          <label htmlFor="pw" className="block text-xs font-semibold text-slate-500 mb-1.5">Password baru</label>
          <input id="pw" type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
          <p className="text-xs text-slate-400 mt-1">Minimal 8 karakter, mengandung huruf dan angka.</p>
        </div>
        <div>
          <label htmlFor="pw2" className="block text-xs font-semibold text-slate-500 mb-1.5">Ulangi password baru</label>
          <input id="pw2" type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field} />
        </div>
        {error && <p role="alert" className="text-red-500 text-xs font-medium">{error}</p>}
        <button type="submit" disabled={loading} className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg font-semibold transition-colors">
          {loading && <Loader2 size={16} className="animate-spin" />} Simpan password
        </button>
        <div className="text-center text-xs">
          {forced ? <button type="button" onClick={logout} className="text-slate-500 hover:text-slate-700">Logout</button>
                  : <a href="/" className="text-slate-500 hover:text-slate-700">Kembali</a>}
        </div>
      </form>
    </main>
  );
}
