'use client';

import { useCallback, useEffect, useState } from 'react';
import { Ban, Check, CheckCircle2, Copy, KeyRound, Loader2, Pencil, Plus, X } from 'lucide-react';
import { ASSIGNABLE_MODULES } from '@/lib/modules';
import { PROFILE_FIELDS } from '@/lib/profile-fields';
import { useT } from '@/components/I18nProvider';

const api = async (url, opts) => {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
};

const EXTRA_EMPTY = Object.fromEntries(PROFILE_FIELDS.map((f) => [f.key, '']));
const EMPTY = { initials: '', fullName: '', canLogin: true, email: '', role: 'user', modules: [], password: '', ...EXTRA_EMPTY };
const field = 'w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white';
const label = 'block text-xs font-semibold text-slate-500 mb-1.5';

function UserModal({ initial, editing, hadLogin, onClose, onSubmit }) {
  const t = useT();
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
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[92vh] overflow-y-auto">
        <div className="flex justify-between items-center p-4 border-b border-slate-100 bg-slate-50">
          <h3 className="font-semibold text-slate-800">{editing ? t('ua.editTitle') : t('ua.addTitle')}</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700"><X size={18} /></button>
        </div>
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={label}>{t('ua.initials')} <span className="text-red-500">*</span></label>
              <input type="text" required maxLength={6} value={form.initials} onChange={(e) => set('initials', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="AYS" className={`${field} font-mono uppercase`} />
            </div>
            <div className="col-span-2">
              <label className={label}>{t('ua.fullName')}</label>
              <input type="text" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} className={field} />
            </div>
          </div>

          {!hadLogin && (
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input type="checkbox" checked={form.canLogin} onChange={(e) => set('canLogin', e.target.checked)} className="w-4 h-4 rounded border-slate-300" />
              {editing ? t('ua.grantLogin') : t('ua.canLogin')}
            </label>
          )}

          {loginFields && (
            <>
              {(!hadLogin) && (
                <div>
                  <label className={label}>{t('ua.email')}</label>
                  <input type="email" required value={form.email} onChange={(e) => set('email', e.target.value)} className={field} />
                </div>
              )}
              {hadLogin && <p className="text-xs text-slate-500">{t('ua.email')}: <b>{initial.email}</b></p>}
              <div>
                <label className={label}>{t('ua.role')}</label>
                <select value={form.role} onChange={(e) => set('role', e.target.value)} className={field}>
                  <option value="user">{t('ua.roleUser')}</option>
                  <option value="admin">{t('ua.roleAdmin')}</option>
                </select>
              </div>
              {form.role !== 'admin' && (
                <div>
                  <label className={label}>{t('ua.moduleAccess')}</label>
                  <div className="space-y-1.5">
                    {ASSIGNABLE_MODULES.map((m) => (
                      <label key={m.id} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                        <input type="checkbox" checked={form.modules.includes(m.id)} onChange={() => toggle(m.id)} className="w-4 h-4 rounded border-slate-300" /> {t(`module.${m.id}`)}
                      </label>
                    ))}
                  </div>
                </div>
              )}
              {!editing && (
                <div>
                  <label className={label}>{t('ua.tempPassword')}</label>
                  <input type="text" value={form.password} onChange={(e) => set('password', e.target.value)} className={field} />
                </div>
              )}

              {/* Informasi tambahan: opsional untuk admin. Yang kosong akan diingatkan ke user saat login. */}
              <details className="rounded-lg border border-slate-200" open={editing && PROFILE_FIELDS.some((f) => initial[f.key])}>
                <summary className="cursor-pointer select-none px-3 py-2 text-sm font-medium text-slate-700">{t('ua.additional')}</summary>
                <div className="space-y-3 border-t border-slate-100 p-3">
                  <p className="text-xs text-slate-500">{t('ua.additionalHint')}</p>
                  <div className="grid grid-cols-2 gap-3">
                    {PROFILE_FIELDS.map((f) => (
                      <div key={f.key}>
                        <label className={label}>{t(`pf.f.${f.key}`)}</label>
                        <input type={f.type} maxLength={f.max} value={form[f.key] ?? ''}
                          {...(f.type === 'date' ? { min: '1900-01-01' } : {})}
                          onChange={(e) => set(f.key, e.target.value)} className={field} />
                      </div>
                    ))}
                  </div>
                </div>
              </details>
            </>
          )}
          {error && <p role="alert" className="text-red-500 text-xs font-medium">{error}</p>}
        </div>
        <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-200 rounded-lg">{t('common.cancel')}</button>
          <button type="submit" disabled={saving} className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-lg flex items-center gap-2">
            {saving && <Loader2 size={14} className="animate-spin" />} {t('common.save')}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function UsersAdmin() {
  const t = useT();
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
      // Kirim hanya field informasi tambahan yang BERUBAH, supaya tidak menimpa isian yang baru diperbarui user sendiri
      if (form.canLogin) for (const f of PROFILE_FIELDS) if ((form[f.key] ?? '') !== (modal.initial[f.key] ?? '')) body[f.key] = form[f.key];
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
    if (!confirm(t('ua.confirmReset', { email: u.email }))) return;
    const res = await act(() => patch(u.id, { resetPassword: true }));
    if (res) setSecret({ who: `${u.initials} (${u.email})`, password: res.tempPassword });
  };
  const toggleDisabled = (u) => {
    if (!u.disabled && !confirm(t('ua.confirmDisable', { initials: u.initials }))) return;
    act(() => patch(u.id, { disabled: !u.disabled }));
  };
  const copy = async () => { await navigator.clipboard.writeText(secret.password); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  const edit = (u) => setModal({ editing: true, id: u.id, hadLogin: u.canLogin,
    initial: { ...EMPTY, initials: u.initials, fullName: u.fullName, canLogin: u.canLogin, email: u.email ?? '', role: u.role, modules: u.modules,
      ...Object.fromEntries(PROFILE_FIELDS.map((f) => [f.key, u[f.key] ?? ''])) } });

  const btn = 'p-1.5 text-slate-400 rounded hover:bg-slate-100';
  const needle = q.trim().toLowerCase();
  const shown = needle ? users.filter((u) => [u.initials, u.fullName, u.email].some((v) => (v ?? '').toLowerCase().includes(needle))) : users;

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900">{t('module.user-management')}</h1>
        <button onClick={() => setModal({ editing: false, hadLogin: false, initial: EMPTY })} className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-sm"><Plus size={16} /> {t('ua.add')}</button>
      </div>

      {secret && (
        <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm">
          <p className="text-slate-700">{t('ua.tempFor')} <b>{secret.who}</b>:</p>
          <div className="flex items-center gap-2 mt-2">
            <code className="px-3 py-1.5 bg-white border border-amber-200 rounded-lg font-mono text-base select-all">{secret.password}</code>
            <button onClick={copy} className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg hover:bg-slate-50">{copied ? <Check size={14} /> : <Copy size={14} />} {copied ? t('ua.copied') : t('ua.copy')}</button>
            <button onClick={() => setSecret(null)} className="ml-auto text-slate-400 hover:text-slate-700"><X size={16} /></button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="mb-4 text-sm text-red-600">{error}</p>}

      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('ua.search')} className="w-full sm:w-72 mb-3 px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white" />
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>{[t('ua.colInitials'), t('ua.colName'), t('ua.colRole'), t('ua.colModules'), t('ua.colProfile'), t('ua.colStatus'), t('ua.colLastLogin'), ''].map((h) => <th key={h} className="text-left font-semibold p-3">{h}</th>)}</tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="p-8 text-center text-slate-400"><Loader2 className="animate-spin inline" size={18} /></td></tr>
            ) : shown.length === 0 ? (
              <tr><td colSpan={8} className="p-8 text-center text-slate-400">{t('ua.noMatch')}</td></tr>
            ) : shown.map((u) => (
              <tr key={u.id} className="border-t border-slate-100">
                <td className="p-3 font-mono font-semibold text-slate-800">{u.initials}</td>
                <td className="p-3"><div className="font-medium text-slate-800">{u.fullName || '-'}</div><div className="text-xs text-slate-500">{u.email || t('ua.noLogin')}</div></td>
                <td className="p-3">{u.canLogin ? (u.role === 'admin' ? t('ua.roleAdmin') : t('ua.roleUser')) : '-'}</td>
                <td className="p-3 text-slate-600">{!u.canLogin ? '-' : u.role === 'admin' ? t('ua.all') : (u.modules.map((id) => t(`module.${id}`)).join(', ') || '-')}</td>
                <td className="p-3 text-xs">
                  {!u.canLogin ? '-'
                    : u.profileMissing.length === 0 ? <span className="text-emerald-600">{t('ua.profileComplete')}</span>
                    : <span className="text-amber-600" title={u.profileMissing.map((k) => t(`pf.f.${k}`)).join(', ')}>{t('ua.profileMissing', { n: u.profileMissing.length })}</span>}
                </td>
                <td className="p-3">
                  {u.disabled ? <span className="text-red-600">{t('ua.disabled')}</span>
                    : !u.canLogin ? <span className="text-slate-500">{t('ua.picOnly')}</span>
                    : u.mustChangePassword ? <span className="text-amber-600">{t('ua.pwPending')}</span>
                    : <span className="text-emerald-600">{t('ua.active')}</span>}
                </td>
                <td className="p-3 text-slate-500 text-xs">{u.lastSignInAt ? new Date(u.lastSignInAt).toLocaleString(t('locale')) : u.canLogin ? t('ua.never') : '-'}</td>
                <td className="p-3 whitespace-nowrap text-right">
                  <button title={t('ua.edit')} onClick={() => edit(u)} className={`${btn} hover:text-indigo-600`}><Pencil size={16} /></button>
                  {u.canLogin && <button title={t('ua.resetPassword')} onClick={() => reset(u)} className={`${btn} hover:text-amber-600`}><KeyRound size={16} /></button>}
                  <button title={u.disabled ? t('ua.enable') : t('ua.disable')} onClick={() => toggleDisabled(u)} className={`${btn} ${u.disabled ? 'hover:text-emerald-600' : 'hover:text-red-600'}`}>{u.disabled ? <CheckCircle2 size={16} /> : <Ban size={16} />}</button>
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
