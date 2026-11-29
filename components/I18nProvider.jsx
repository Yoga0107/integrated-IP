'use client';

import { createContext, useContext, useMemo } from 'react';
import { makeT } from '@/lib/i18n/dict';

const Ctx = createContext({ lang: 'en', t: makeT('en') });

export function I18nProvider({ lang, children }) {
  const value = useMemo(() => ({ lang, t: makeT(lang) }), [lang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useT = () => useContext(Ctx).t;
export const useLang = () => useContext(Ctx).lang;
