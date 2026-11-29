'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Moon, Sun } from 'lucide-react';
import { useLang, useT } from '@/components/I18nProvider';

const YEAR = 60 * 60 * 24 * 365;
const setCookie = (name, value) => { document.cookie = `${name}=${value}; path=/; max-age=${YEAR}; SameSite=Lax`; };

// Language (EN | ID) and light/dark theme controls. Choices persist in cookies.
export default function Preferences({ className = '' }) {
  const router = useRouter();
  const lang = useLang();
  const t = useT();
  const [dark, setDark] = useState(null); // null until mounted (avoids hydration mismatch)

  useEffect(() => { setDark(document.documentElement.classList.contains('dark')); }, []);

  const switchLang = (l) => {
    if (l === lang) return;
    setCookie('lang', l);
    router.refresh();
  };
  const toggleTheme = () => {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    setCookie('theme', next ? 'dark' : 'light');
    setDark(next);
  };

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <div role="group" aria-label={t('pref.language')} className="flex rounded-lg border border-slate-200 overflow-hidden text-xs font-semibold">
        {['en', 'id'].map((l) => (
          <button key={l} type="button" onClick={() => switchLang(l)} aria-pressed={lang === l}
            className={`px-2.5 py-1.5 transition-colors ${lang === l ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
            {l.toUpperCase()}
          </button>
        ))}
      </div>
      <button type="button" onClick={toggleTheme} aria-label={dark ? t('pref.toLight') : t('pref.toDark')} title={dark ? t('pref.toLight') : t('pref.toDark')}
        className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors">
        {dark === null ? <span className="block w-4 h-4" /> : dark ? <Sun size={16} /> : <Moon size={16} />}
      </button>
    </div>
  );
}
