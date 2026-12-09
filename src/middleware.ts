import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

const MIDDLEWARE_CACHE_TTL_MS = 60_000;
const verifiedTokenCache = new Map<string, number>();

/**
 * Validasi struktur dan masa berlaku JWT token Supabase di Edge/Proxy middleware.
 */
function parseJwtExpMs(token: string | undefined): { valid: boolean; expMs: number } {
  if (!token) return { valid: false, expMs: 0 };
  const parts = token.split('.');
  if (parts.length !== 3) return { valid: false, expMs: 0 };

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(atob(padded));
    if (!payload || typeof payload.sub !== 'string') return { valid: false, expMs: 0 };
    const expMs = typeof payload.exp === 'number' ? payload.exp * 1000 : Date.now() + MIDDLEWARE_CACHE_TTL_MS;
    if (expMs <= Date.now()) {
      return { valid: false, expMs: 0 };
    }
    return { valid: true, expMs };
  } catch {
    return { valid: false, expMs: 0 };
  }
}

/**
 * Verifikasi keaslian token sesi ke Supabase Auth API dengan cache TTL 60 detik agar navigasi instan.
 */
async function verifyTokenWithSupabase(token: string | undefined): Promise<boolean> {
  const jwt = parseJwtExpMs(token);
  if (!jwt.valid || !token) return false;
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return true;

  const cachedUntil = verifiedTokenCache.get(token);
  if (cachedUntil && cachedUntil > Date.now()) {
    return true;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1500);
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
      },
      signal: controller.signal,
    });

    if (res.status === 401 || res.status === 403) {
      verifiedTokenCache.delete(token);
      return false;
    }

    if (res.ok) {
      if (verifiedTokenCache.size > 500) verifiedTokenCache.clear();
      verifiedTokenCache.set(token, Math.min(jwt.expMs, Date.now() + MIDDLEWARE_CACHE_TTL_MS));
      return true;
    }
    return false;
  } catch {
    // Jika terjadi gangguan jaringan sementara, fallback ke struktur JWT agar tidak memutus sesi sah
    return true;
  } finally {
    clearTimeout(timeout);
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. Kecualikan rute API (/api/v1/*) agar masing-masing API route memvalidasi token sesi / token perangkatnya sendiri
  if (pathname.startsWith('/api/v1/')) {
    return NextResponse.next();
  }

  // 2. Kecualikan file statis, favicon, aset publik, dan Next.js internal (_next)
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.startsWith('/sounds') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // 3. Ambil dan periksa keaslian token otentikasi Supabase dari cookie
  const rawToken = req.cookies.get('sb-access-token')?.value;
  const isTokenValid = await verifyTokenWithSupabase(rawToken);

  // 4. Jika pengguna berada di halaman /login
  if (pathname === '/login') {
    if (isTokenValid) {
      return NextResponse.redirect(new URL('/', req.url));
    }
    const res = NextResponse.next();
    if (rawToken && !isTokenValid) {
      res.cookies.delete('sb-access-token');
    }
    return res;
  }

  // 5. Jika belum login atau token palsu/kedaluwarsa, arahkan ke /login
  if (!isTokenValid) {
    const loginUrl = new URL('/login', req.url);
    if (pathname !== '/') {
      loginUrl.searchParams.set('redirect', pathname);
    }
    const res = NextResponse.redirect(loginUrl);
    if (rawToken) {
      res.cookies.delete('sb-access-token');
    }
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
