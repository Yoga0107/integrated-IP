'use client';

import { useCallback, useEffect, useState } from 'react';
import { Ban, Check, CheckCircle2, Copy, KeyRound, Loader2, Pencil, Plus, X } from 'lucide-react';
import { ASSIGNABLE_MODULES, MODULES } from '@/lib/modules';

const api = async (url, opts) => {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Terjadi kesalahan.');
  return data;
};

const EMPTY = { initials: '', fullName: '', canLogin: true, email: '', role: 'user', modules: [], password: '' };
const field = 'w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white';
const label = 'block text-xs font-semibold text-slate-500 mb-1.5';

function UserModal({ initial, editing, hadLogin, onClose, onSubmit }) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggle = (id) => set('modules', form.modules.includes(id) ? form.modules.filter((m) => m !== id) : [...form.modules, id]);
  const loginFields = form.canLogin; // email/role/modul hanya relevan bila punya login

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true); setError('');
    try { await onSubmit(form); } catch (err) { setError(err.message); setSaving(false); }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[92vh] overflow-y-auto">
        <div className="flex justify-between items-center p-4 border-b border-slate-100 bg-slate-50">
          <h3 className="font-semibold text-slate-800">{editing ? 'Edit orang / user' : 'Tambah orang / user'}</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700"><X size={18} /></button>
        </div>
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={label}>Inisial (PIC) <span className="text-red-500">*</span></label>
              <input type="text" required maxLength={6} value={form.initials} onChange={(e) => set('initials', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="AYS" className={`${field} font-mono uppercase`} />
            </div>
            <div className="col-span-2">
              <label className={label}>Nama lengkap</label>
              <input type="text" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} className={field} />
            </div>
          </div>
          <p className="text-xs text-slate-400 -mt-2">Inisial 2-6 karakter, unik, dipakai sebagai PIC di semua modul.</p>

          {!hadLogin && (
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input type="checkbox" checked={form.canLogin} onChange={(e) => set('canLogin', e.target.checked)} className="w-4 h-4 rounded border-slate-300" />
              {editing ? 'Beri akses login (buat password sementara)' : 'Dapat login ke sistem'}
            </label>
          )}
          {!hadLogin && !form.canLogin && <p className="text-xs text-slate-500">Tanpa login: orang ini hanya bisa dipilih sebagai PIC.</p>}

          {loginFields && (
            <>
              {(!hadLogin) && (
                <div>
                  <label className={label}>Email</label>
                  <input type="email" required value={form.email} onChange={(e) => set('email', e.target.value)} className={field} />
                </div>
              )}
              {hadLogin && <p className="text-xs text-slate-500">Email: <b>{initial.email}</b></p>}
              <div>
                <label className={label}>Role</label>
                <select value={form.role} onChange={(e) => set('role', e.target.value)} className={field}>
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className={label}>Akses modul</label>
                {form.role === 'admin' ? (
                  <p className="text-xs text-slate-500">Admin otomatis dapat mengakses semua modul.</p>
                ) : (
                  <div className="space-y-1.5">
                    {ASSIGNABLE_MODULES.map((m) => (
                      <label key={m.id} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                        <input type="checkbox" checked={form.modules.includes(m.id)} onChange={() => toggle(m.id)} className="w-4 h-4 rounded border-slate-300" /> {m.name}
                      </label>
                    ))}
                  </div>
                )}
              </div>
              {!editing && (
                <div>
                  <label className={label}>Password sementara (opsional)</label>
                  <input type="text" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="Kosongkan untuk dibuat otomatis" className={field} />
                  <p className="text-xs text-slate-400 mt-1">User wajib menggantinya saat login pertama.</p>
                </div>
              )}
            </>
          )}
          {error && <p role="alert" className="text-red-500 text-xs font-medium">{error}</p>}
        </div>
        <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-200 rounded-lg">Batal</button>
          <button type="submit" disabled={saving} className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg flex items-center gap-2">
            {saving && <Loader2 size={14} className="animate-spin" />} Simpan
          </button>
        </div>
      </form>
    </div>
  );
}

export default function UsersAdmin() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // { editing, id, hadLogin, initial }
  const [secret, setSecret] = useState(null); // { who, password }
  const [copied, setCopied] = useState(false);
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    try { setUsers(await api('/api/modules/user-management/users')); setError(''); }
    catch (e) { setError(e.message); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  const patch = (id, body) => api(`/api/modules/user-management/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) });

  const submit = async (form) => {
    if (modal.editing) {
      const body = { initials: form.initials, fullName: form.fullName };
      if (modal.hadLogin) { body.role = form.role; body.modules = form.modules; }
      else if (form.canLogin) Object.assign(body, { enableLogin: true, email: form.email, role: form.role, modules: form.modules });
      const res = await patch(modal.id, body);
      if (res.tempPassword) setSecret({ who: `${form.initials} (${res.user.email})`, password: res.tempPassword });
    } else {
      const res = await api('/api/modules/user-management/users', { method: 'POST', body: JSON.stringify(form) });
      if (res.tempPassword) setSecret({ who: `${res.user.initials} (${res.user.email})`, password: res.tempPassword });
    }
    setModal(null); load();
  };

  const act = async (fn) => { try { const res = await fn(); load(); return res; } catch (e) { setError(e.message); } };
  const reset = async (u) => {
    if (!confirm(`Reset password ${u.email}? Password lama tidak berlaku lagi.`)) return;
    const res = await act(() => patch(u.id, { resetPassword: true }));
    if (res) setSecret({ who: `${u.initials} (${u.email})`, password: res.tempPassword });
  };
  const toggleDisabled = (u) => {
    if (!u.disabled && !confirm(`Nonaktifkan ${u.initials}? ${u.canLogin ? 'User tidak dapat login lagi dan ' : ''}tidak bisa dipilih sebagai PIC baru (riwayat tetap tersimpan).`)) return;
    act(() => patch(u.id, { disabled: !u.disabled }));
  };
  const copy = async () => { await navigator.clipboard.writeText(secret.password); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  const edit = (u) => setModal({ editing: true, id: u.id, hadLogin: u.canLogin,
    initial: { ...EMPTY, initials: u.initials, fullName: u.fullName, canLogin: u.canLogin, email: u.email ?? '', role: u.role, modules: u.modules } });

  const btn = 'p-1.5 text-slate-400 rounded hover:bg-slate-100';
  const needle = q.trim().toLowerCase();
  const shown = needle ? users.filter((u) => [u.initials, u.fullName, u.email].some((v) => (v ?? '').toLowerCase().includes(needle))) : users;

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-bold text-slate-900">Master orang &amp; user</h1>
        <button onClick={() => setModal({ editing: false, hadLogin: false, initial: EMPTY })} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-sm"><Plus size={16} /> Tambah</button>
      </div>
      <p className="text-sm text-slate-500 mb-6">Satu orang = satu inisial. Inisial inilah PIC yang dipilih di semua modul; tidak semua PIC perlu punya akses login.</p>

      {secret && (
        <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm">
          <p className="text-slate-700">Password sementara untuk <b>{secret.who}</b> (hanya ditampilkan sekali, sampaikan ke user):</p>
          <div className="flex items-center gap-2 mt-2">
            <code className="px-3 py-1.5 bg-white border border-amber-200 rounded-lg font-mono text-base select-all">{secret.password}</code>
            <button onClick={copy} className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg hover:bg-slate-50">{copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Tersalin' : 'Salin'}</button>
            <button onClick={() => setSecret(null)} className="ml-auto text-slate-400 hover:text-slate-700"><X size={16} /></button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="mb-4 text-sm text-red-600">{error}</p>}

      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari inisial, nama, atau email..." className="w-full sm:w-72 mb-3 px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>{['Inisial', 'Nama / Email', 'Role', 'Modul', 'Status', 'Login terakhir', ''].map((h) => <th key={h} className="text-left font-semibold p-3">{h}</th>)}</tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="p-8 text-center text-slate-400"><Loader2 className="animate-spin inline" size={18} /></td></tr>
            ) : shown.length === 0 ? (
              <tr><td colSpan={7} className="p-8 text-center text-slate-400">Tidak ada data yang cocok.</td></tr>
            ) : shown.map((u) => (
              <tr key={u.id} className="border-t border-slate-100">
                <td className="p-3 font-mono font-semibold text-slate-800">{u.initials}</td>
                <td className="p-3"><div className="font-medium text-slate-800">{u.fullName || '-'}</div><div className="text-xs text-slate-500">{u.email || 'tanpa login'}</div></td>
                <td className="p-3">{u.canLogin ? (u.role === 'admin' ? 'Admin' : 'User') : '-'}</td>
                <td className="p-3 text-slate-600">{!u.canLogin ? '-' : u.role === 'admin' ? 'Semua' : (u.modules.map((id) => MODULES.find((m) => m.id === id)?.name ?? id).join(', ') || '-')}</td>
                <td className="p-3">
                  {u.disabled ? <span className="text-red-600">Nonaktif</span>
                    : !u.canLogin ? <span className="text-slate-500">Hanya PIC</span>
                    : u.mustChangePassword ? <span className="text-amber-600">Belum ganti password</span>
                    : <span className="text-emerald-600">Aktif</span>}
                </td>
                <td className="p-3 text-slate-500 text-xs">{u.lastSignInAt ? new Date(u.lastSignInAt).toLocaleString('id-ID') : u.canLogin ? 'Belum pernah' : '-'}</td>
                <td className="p-3 whitespace-nowrap text-right">
                  <button title="Edit" onClick={() => edit(u)} className={`${btn} hover:text-indigo-600`}><Pencil size={16} /></button>
                  {u.canLogin && <button title="Reset password" onClick={() => reset(u)} className={`${btn} hover:text-amber-600`}><KeyRound size={16} /></button>}
                  <button title={u.disabled ? 'Aktifkan' : 'Nonaktifkan'} onClick={() => toggleDisabled(u)} className={`${btn} ${u.disabled ? 'hover:text-emerald-600' : 'hover:text-red-600'}`}>{u.disabled ? <CheckCircle2 size={16} /> : <Ban size={16} />}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && <UserModal initial={modal.initial} editing={modal.editing} hadLogin={modal.hadLogin} onClose={() => setModal(null)} onSubmit={submit} />}
    </div>
  );
}
