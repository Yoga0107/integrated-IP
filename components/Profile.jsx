'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Loader2 } from 'lucide-react';
import { useT } from '@/components/I18nProvider';
import { PROFILE_FIELDS } from '@/lib/profile-fields';

const field = 'w-full px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white disabled:bg-slate-100 disabled:text-slate-500';
const fieldMissing = field.replace('border-slate-200', 'border-amber-600'); // field wajib yang masih kosong
const label = 'block text-xs font-semibold text-slate-500 mb-1.5';
const card = 'bg-white border border-slate-200 rounded-xl shadow-sm p-5 md:p-6';

async function send(url, method, body) {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) { window.location.href = '/login'; return new Promise(() => {}); }
  if (!res.ok) throw new Error(data.error || '');
  return data;
}

const pickExtra = (src) => Object.fromEntries(PROFILE_FIELDS.map((f) => [f.key, src[f.key] ?? '']));

function Status({ state }) {
  if (state.error) return <p role="alert" className="text-red-500 text-xs font-medium">{state.error}</p>;
  if (state.ok) return <p role="status" className="flex items-center gap-1 text-emerald-600 text-xs font-medium"><Check size={14} /> {state.ok}</p>;
  return null;
}

export default function Profile({ profile }) {
  const t = useT();
  const router = useRouter();
  const [p, setP] = useState(profile);
  const [name, setName] = useState(profile.fullName);
  const [email, setEmail] = useState(profile.email);
  const [confirmPw, setConfirmPw] = useState('');
  const [info, setInfo] = useState({});
  const [savingInfo, setSavingInfo] = useState(false);
  const [cur, setCur] = useState(''); const [next, setNext] = useState(''); const [again, setAgain] = useState('');
  const [pw, setPw] = useState({});
  const [savingPw, setSavingPw] = useState(false);
  const [extra, setExtra] = useState(() => pickExtra(profile));
  const [extraInfo, setExtraInfo] = useState({});
  const [savingExtra, setSavingExtra] = useState(false);

  // Datang dari popover pengingat (/modules/profile#pf-jobTitle): gulir & fokus ke field tersebut
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id.startsWith('pf-')) return;
    const el = document.getElementById(id);
    if (el) { el.scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true }); }
  }, []);

  const emailChanged = email.trim().toLowerCase() !== p.email;
  const dirty = name.trim() !== p.fullName || emailChanged;

  const today = new Date().toISOString().slice(0, 10);
  const extraDirty = PROFILE_FIELDS.some((f) => extra[f.key].trim() !== (p[f.key] ?? ''));
  const requiredTotal = PROFILE_FIELDS.filter((f) => f.required).length;
  const requiredDone = requiredTotal - p.profileMissing.length;

  // Boleh disimpan sebagian: tidak ada field yang diblokir saat kosong (pengingat tetap tampil sampai lengkap)
  const saveExtra = async (e) => {
    e.preventDefault();
    setSavingExtra(true); setExtraInfo({});
    try {
      const data = await send('/api/modules/profile', 'PATCH', extra);
      setP(data); setExtra(pickExtra(data));
      setExtraInfo({ ok: t('pf.saved') });
      router.refresh(); // perbarui banner pengingat & lencana
    } catch (err) { setExtraInfo({ error: err.message || t('pf.failed') }); }
    setSavingExtra(false);
  };

  const saveInfo = async (e) => {
    e.preventDefault();
    setSavingInfo(true); setInfo({});
    try {
      const body = { fullName: name };
      if (emailChanged) Object.assign(body, { email, currentPassword: confirmPw });
      const data = await send('/api/modules/profile', 'PATCH', body);
      setP(data); setName(data.fullName); setEmail(data.email); setConfirmPw('');
      setInfo({ ok: t('pf.saved') });
      router.refresh(); // perbarui topbar & sapaan
    } catch (err) { setInfo({ error: err.message || t('pf.failed') }); }
    setSavingInfo(false);
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setPw({});
    if (next !== again) return setPw({ error: t('pf.mismatch') });
    setSavingPw(true);
    try {
      await send('/api/modules/profile/password', 'POST', { currentPassword: cur, newPassword: next });
      setCur(''); setNext(''); setAgain('');
      setPw({ ok: t('pf.passwordChanged') });
    } catch (err) { setPw({ error: err.message || t('pf.failed') }); }
    setSavingPw(false);
  };

  const submit = 'flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-sm font-semibold transition-colors';

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8 space-y-6">
      <div className="flex items-center gap-4">
        <span className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full text-xl font-bold text-white shadow-md"
          style={{ background: 'linear-gradient(145deg, #3b82f6, #1d4ed8)' }}>{p.initials.slice(0, 2)}</span>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold text-slate-900">{p.fullName || p.email}</h1>
          <p className="truncate text-sm text-slate-500">{p.email}</p>
        </div>
      </div>

      <form onSubmit={saveInfo} className={`${card} space-y-4`}>
        <h2 className="text-sm font-bold text-slate-800">{t('pf.personal')}</h2>
        <div>
          <label htmlFor="pf-name" className={label}>{t('pf.fullName')}</label>
          <input id="pf-name" type="text" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className={field} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="pf-ini" className={label}>{t('pf.initials')}</label>
            <input id="pf-ini" type="text" value={p.initials} disabled className={`${field} font-mono`} />
          </div>
          <div>
            <label htmlFor="pf-role" className={label}>{t('pf.role')}</label>
            <input id="pf-role" type="text" value={p.role === 'admin' ? t('ua.roleAdmin') : t('ua.roleUser')} disabled className={field} />
          </div>
        </div>
        <div>
          <label htmlFor="pf-email" className={label}>{t('pf.email')}</label>
          <input id="pf-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        </div>
        {emailChanged && (
          <div>
            <label htmlFor="pf-confirm" className={label}>{t('pf.currentPassword')}</label>
            <input id="pf-confirm" type="password" required autoComplete="current-password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} className={field} />
          </div>
        )}
        <div>
          <label className={label}>{t('pf.lastLogin')}</label>
          <p className="text-sm text-slate-700">{p.lastLoginAt ? new Date(p.lastLoginAt).toLocaleString(t('locale')) : t('ua.never')}</p>
        </div>
        <div className="flex items-center gap-4">
          <button type="submit" disabled={savingInfo || !dirty} className={submit}>{savingInfo && <Loader2 size={14} className="animate-spin" />} {t('pf.save')}</button>
          <Status state={info} />
        </div>
      </form>

      <form onSubmit={saveExtra} className={`${card} space-y-4`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-800">{t('pf.additional')}</h2>
          <span className={`text-xs font-semibold ${p.profileMissing.length ? 'text-amber-600' : 'text-emerald-600'}`}>
            {t('pf.completeness', { done: requiredDone, total: requiredTotal })}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuemin={0} aria-valuemax={requiredTotal} aria-valuenow={requiredDone}>
          <div className={`h-full rounded-full transition-all ${p.profileMissing.length ? 'bg-amber-500' : 'bg-emerald-600'}`} style={{ width: `${requiredTotal ? (requiredDone / requiredTotal) * 100 : 100}%` }} />
        </div>
        {p.profileMissing.length > 0
          ? <p className="text-xs text-slate-500">{t('pf.additionalHint')}</p>
          : <p className="flex items-center gap-1 text-xs font-medium text-emerald-600"><Check size={14} /> {t('pf.allDone')}</p>}

        <div className="grid gap-4 sm:grid-cols-2">
          {PROFILE_FIELDS.map((f) => {
            const missing = p.profileMissing.includes(f.key);
            return (
              <div key={f.key}>
                <label htmlFor={`pf-${f.key}`} className={`${label} flex items-center justify-between gap-2`}>
                  <span>{t(`pf.f.${f.key}`)}{f.required && <span className="text-red-500"> *</span>}</span>
                  {missing && <span className="font-medium text-amber-600">{t('pf.notFilled')}</span>}
                </label>
                <input id={`pf-${f.key}`} type={f.type} maxLength={f.max} value={extra[f.key]}
                  {...(f.type === 'date' ? { min: '1900-01-01', max: today } : {})}
                  {...(f.type === 'tel' ? { inputMode: 'tel', autoComplete: 'tel' } : { autoComplete: 'off' })}
                  onChange={(e) => setExtra((x) => ({ ...x, [f.key]: e.target.value }))}
                  className={missing ? fieldMissing : field} />
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-4">
          <button type="submit" disabled={savingExtra || !extraDirty} className={submit}>{savingExtra && <Loader2 size={14} className="animate-spin" />} {t('pf.save')}</button>
          <Status state={extraInfo} />
        </div>
      </form>

      <form onSubmit={savePassword} className={`${card} space-y-4`}>
        <h2 className="text-sm font-bold text-slate-800">{t('pf.security')}</h2>
        <div>
          <label htmlFor="pf-cur" className={label}>{t('pf.currentPassword')}</label>
          <input id="pf-cur" type="password" required autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} className={field} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pf-new" className={label}>{t('pf.newPassword')}</label>
            <input id="pf-new" type="password" required autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className={field} />
          </div>
          <div>
            <label htmlFor="pf-again" className={label}>{t('pf.confirmPassword')}</label>
            <input id="pf-again" type="password" required autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} className={field} />
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button type="submit" disabled={savingPw} className={submit}>{savingPw && <Loader2 size={14} className="animate-spin" />} {t('pf.savePassword')}</button>
          <Status state={pw} />
        </div>
      </form>
    </div>
  );
}
