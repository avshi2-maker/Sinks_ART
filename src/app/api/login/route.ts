// 🛡 updated 05.12.2026 09:10 (Asia/Jerusalem) — Guardian Kit v1.1: lockout 8 / 15 min, failed logins logged + delay, new-device alert, cookie = hash
// src/app/api/login/route.ts
// Validates the submitted password against CRM_PASSWORD and, on success, sets an
// httpOnly cookie that the middleware checks. Server-only; password never reaches
// the browser bundle.
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { authToken } from '@/lib/authToken';
import { ipOf, logGuard } from '@/lib/guardian/edge';
import { lockedOut } from '@/lib/guardian/blocklist';
import { noteLogin } from '@/lib/guardian/devices';

const sbGuard = () => { const u = process.env.NEXT_PUBLIC_SUPABASE_URL, k = process.env.SUPABASE_SERVICE_ROLE_KEY; return u && k ? createClient(u, k, { auth: { persistSession: false } }) : null; };

export async function POST(req: Request) {
  const sb = sbGuard(); const ip = ipOf(req.headers);
  if (sb && (await lockedOut(sb, ip, 8, 15))) return NextResponse.json({ ok: false, error: 'יותר מדי ניסיונות — נסו שוב בעוד 15 דקות' }, { status: 429 }); // 🛡 password guessing stopped
  let body: { password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'bad request' }, { status: 400 });
  }

  const expected = process.env.CRM_PASSWORD;
  if (!expected) {
    return NextResponse.json({ ok: false, error: 'server not configured' }, { status: 500 });
  }

  if (body.password !== expected) {
    await logGuard({ app: 'MarbleArt', kind: 'login_fail', path: '/api/login', ip, country: req.headers.get('x-vercel-ip-country'), ua: req.headers.get('user-agent'), detail: 'password' });
    await new Promise((r) => setTimeout(r, 800)); // 🛡 slow down guessing
    return NextResponse.json({ ok: false, error: 'סיסמה שגויה' }, { status: 401 });
  }

  if (sb) await noteLogin(sb, 'owner', req.headers); // 🛡 new device → alert
  const res = NextResponse.json({ ok: true });
  res.cookies.set('crm_auth', await authToken(expected), { // 🛡 hash, not the password
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
  return res;
}