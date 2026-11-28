import { NextResponse } from 'next/server';

const COOKIE = 'ipis_session';
const PUBLIC = ['/login', '/api/auth/login'];

// Gerbang awal (edge): tolak request tanpa cookie sesi & lintas-origin.
// Validasi sesi, role, modul, dan wajib-ganti-password dilakukan di lib/dal.js (server, ke database).
export function middleware(req) {
  const { pathname } = req.nextUrl;
  const isApi = pathname.startsWith('/api');

  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const origin = req.headers.get('origin');
    if (origin && new URL(origin).host !== req.headers.get('host')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
  }

  if (!PUBLIC.includes(pathname) && !req.cookies.has(COOKIE)) {
    if (isApi) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    return NextResponse.redirect(new URL('/login', req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
