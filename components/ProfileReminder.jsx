'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import ProgressRing from '@/components/ProgressRing';
import { useT } from '@/components/I18nProvider';
import { PROFILE_FIELDS, PROFILE_NOTICE_KEY } from '@/lib/profile-fields';

const TOTAL = PROFILE_FIELDS.filter((f) => f.required).length;
const DELAY_MS = 800;
const VISIBLE_MS = 12000;

// Toast pengingat: muncul MAKSIMAL SEKALI per login (per tab) lalu hilang sendiri.
// Bila halaman pertama adalah beranda atau Profile, tidak ditampilkan karena kedua halaman itu sudah menampilkan info yang sama.
// Penanda "sudah tampil" dihapus saat logout (lihat Topbar) agar login berikutnya mengingatkan lagi.
export default function ProfileReminder({ missing }) {
  const t = useT();
  const pathname = usePathname();
  const [show, setShow] = useState(false);
  const count = missing?.length ?? 0;

  useEffect(() => {
    if (!count) return;
    let seen = false;
    try { seen = sessionStorage.getItem(PROFILE_NOTICE_KEY) === '1'; } catch {}
    if (seen) return;
    // Ditulis saat benar-benar tampil (bukan saat effect mulai) agar aman terhadap double-invoke React Strict Mode
    const mark = () => { try { sessionStorage.setItem(PROFILE_NOTICE_KEY, '1'); } catch {} };
    if (pathname === '/' || pathname === '/modules/profile') { mark(); return; }
    const open = setTimeout(() => { mark(); setShow(true); }, DELAY_MS);
    const close = setTimeout(() => setShow(false), DELAY_MS + VISIBLE_MS);
    return () => { clearTimeout(open); clearTimeout(close); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!show || !count) return null;
  const done = TOTAL - count;
  const hide = () => setShow(false);

  return (
    <div role="status" aria-live="polite" className="pf-pop fixed bottom-4 left-4 right-4 z-[90] sm:left-auto sm:w-80">
      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl">
        <ProgressRing done={done} total={TOTAL} size={36} stroke={4} label={`${done}/${TOTAL}`} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-800">{t('pf.reminderTitle')}</p>
          <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{t('pf.toastBody', { fields: missing.map((k) => t(`pf.f.${k}`)).join(', ') })}</p>
          <div className="mt-2.5 flex items-center gap-3">
            <Link href="/modules/profile" onClick={hide} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700">{t('pf.reminderAction')}</Link>
            <button type="button" onClick={hide} className="text-xs font-medium text-slate-500 hover:text-slate-700">{t('pf.toastLater')}</button>
          </div>
        </div>
        <button type="button" onClick={hide} aria-label={t('pf.close')} className="flex-shrink-0 text-slate-400 hover:text-slate-700"><X size={16} /></button>
      </div>
    </div>
  );
}
