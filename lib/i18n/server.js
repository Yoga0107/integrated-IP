import 'server-only';
import { cookies } from 'next/headers';
import { DEFAULT_LANG, LANGS, makeT } from '@/lib/i18n/dict';

// Bahasa dibaca dari cookie "lang" (diatur oleh tombol bahasa di UI)
export async function getLang() {
  const v = (await cookies()).get('lang')?.value;
  return LANGS.includes(v) ? v : DEFAULT_LANG;
}

export async function getT() {
  return makeT(await getLang());
}
