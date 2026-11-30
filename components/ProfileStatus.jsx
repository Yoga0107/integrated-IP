'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import ProgressRing from '@/components/ProgressRing';
import { useT } from '@/components/I18nProvider';
import { PROFILE_FIELDS } from '@/lib/profile-fields';

const TOTAL = PROFILE_FIELDS.filter((f) => f.required).length;

// Penanda kecil di topbar (tidak memakan ruang halaman). Klik -> popover berisi apa saja yang belum diisi.
// Disembunyikan bila profil sudah lengkap, atau di halaman Profile (halaman itu sudah punya indikator sendiri).
export default function ProfileStatus({ missing }) {
  const t = useT();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const btn = useRef(null);
  const count = missing?.length ?? 0;

  useEffect(() => { setOpen(false); }, [pathname, count]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  if (!count || pathname === '/modules/profile') return null;
  const done = TOTAL - count;

  return (
    <div ref={box} className="relative mr-1">
      <button ref={btn} type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="dialog" title={t('pf.incompleteBadge')}
        className="flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 py-1 pl-1.5 pr-2.5 text-xs font-medium text-slate-700 outline-none transition-colors hover:border-amber-600 focus-visible:ring-2 focus-visible:ring-blue-500">
        <ProgressRing done={done} total={TOTAL} size={18} stroke={3} />
        <span className="hidden sm:inline">{t('pf.chipLabel')}</span>
        <span className="tabular-nums text-slate-500">{done}/{TOTAL}</span>
      </button>

      {open && (
        <div role="dialog" aria-label={t('pf.reminderTitle')}
          className="pf-pop absolute right-0 top-full z-[80] mt-2 w-72 max-w-[90vw] rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
          <div className="flex items-center gap-3">
            <ProgressRing done={done} total={TOTAL} size={40} stroke={4} label={`${done}/${TOTAL}`} />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800">{t('pf.reminderTitle')}</p>
              <p className="text-xs text-slate-500">{t('pf.completeness', { done, total: TOTAL })}</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">{t('pf.popoverHint')}</p>
          <ul className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-100">
            {missing.map((k) => (
              <li key={k}>
                <Link href={`/modules/profile#pf-${k}`} onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                  <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" />
                  <span className="flex-1">{t(`pf.f.${k}`)}</span>
                  <ChevronRight size={14} className="text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/modules/profile" onClick={() => setOpen(false)} className="mt-3 block rounded-lg bg-blue-600 py-2 text-center text-xs font-semibold text-white hover:bg-blue-700">
            {t('pf.reminderAction')}
          </Link>
        </div>
      )}
    </div>
  );
}
