// 🛡 updated 05.12.2026 09:10 (Asia/Jerusalem) — Guardian Kit v1.1: signed cookie (hash), unauth API → 401 + log, blocked IPs → 403
// src/middleware.ts
// Site-wide password gate + stamps the request path into a header so the root
// layout can render public pages (/rfq) without the CRM nav.
import { NextResponse } from 'next/server';
import type { NextRequest, NextFetchEvent } from 'next/server';
import { isBlocked, ipOf, logGuard } from '@/lib/guardian/edge';
import { authToken } from '@/lib/authToken';

// Paths that must stay public (no login): the gate itself + Ales RFQ pages.
const PUBLIC_PATHS = ['/login', '/api/login', '/rfq', '/api/ales-notify', '/api/hub-ingest', '/api/backup-export', '/api/cron/guardian']; // 🛡 05.12.2026: backup-export (Hub key) + cron/guardian (CRON_SECRET) check their own secret // ales-notify: Vercel Cron, guarded by CRON_SECRET · hub-ingest: Sapirim Hub, guarded by HUB_INGEST_KEY (29.10.2026)

export async function middleware(req: NextRequest, event: NextFetchEvent) {
  const { pathname } = req.nextUrl;

  // Stamp the path so server components (root layout) can read it.
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-pathname', pathname);

  const isPublic =
    PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/')) ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon');

  if (isPublic) {
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  const expected = process.env.CRM_PASSWORD;
  const cookie = req.cookies.get('crm_auth')?.value;
  if (!expected || cookie !== (await authToken(expected))) { // 🛡 cookie = hash of the password, never the password
    if (pathname.startsWith('/api/')) { // 🛡 an API call without login: blocked IP → 403, else logged → 401
      const ip = ipOf(req.headers);
      if (await isBlocked(ip)) return NextResponse.json({ ok: false, error: 'blocked' }, { status: 403 });
      event.waitUntil(logGuard({ app: 'MarbleArt', kind: 'api_unauth', path: pathname, ip, country: req.headers.get('x-vercel-ip-country'), ua: req.headers.get('user-agent') }));
      return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
    }
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('from', pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
