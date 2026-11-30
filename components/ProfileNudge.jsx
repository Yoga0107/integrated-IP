'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import ProgressRing from '@/components/ProgressRing';
import { useT } from '@/components/I18nProvider';
import { PROFILE_FIELDS } from '@/lib/profile-fields';

const TOTAL = PROFILE_FIELDS.filter((f) => f.required).length;
const PREVIEW = 3;

// Kartu ringkas satu baris di beranda (tempat user mendarat setelah login). Seluruh kartu adalah tautan ke Profile.
export default function ProfileNudge({ missing }) {
  const t = useT();
  if (!missing?.length) return null;
  const done = TOTAL - missing.length;
  const names = missing.slice(0, PREVIEW).map((k) => t(`pf.f.${k}`)).join(', ');
  const more = missing.length - PREVIEW;

  return (
    <Link href="/modules/profile"
      className="group mx-auto mb-10 flex max-w-md items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 outline-none transition hover:shadow-md focus-visible:ring-2 focus-visible:ring-blue-500">
      <ProgressRing done={done} total={TOTAL} size={40} stroke={4} label={`${done}/${TOTAL}`} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-slate-800">{t('pf.nudgeTitle')}</span>
        <span className="block truncate text-xs text-slate-500">{t('pf.nudgeMissing', { fields: more > 0 ? `${names} ${t('pf.moreN', { n: more })}` : names })}</span>
      </span>
      <span className="flex flex-shrink-0 items-center gap-0.5 text-xs font-semibold text-blue-600">
        {t('pf.nudgeAction')} <ChevronRight size={14} className="transition group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
