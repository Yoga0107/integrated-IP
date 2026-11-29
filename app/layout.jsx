import './globals.css';
import { I18nProvider } from '@/components/I18nProvider';
import { getLang } from '@/lib/i18n/server';

export const metadata = {
  title: 'Industrial Performance Integrated System',
  description: 'Industrial Performance integrated modules platform',
};

// Dijalankan sebelum render pertama agar tidak ada kedipan tema: cookie "theme", jika belum ada ikut preferensi sistem.
const THEME_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )theme=(light|dark)/);var d=m?m[1]==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default async function RootLayout({ children }) {
  const lang = await getLang();
  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <I18nProvider lang={lang}>{children}</I18nProvider>
      </body>
    </html>
  );
}
