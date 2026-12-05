// route.ts (src/app/api/guardian/route.ts) · created 05.12.2026 08:20 (Asia/Jerusalem) — Marble Art CRM 🛡 Guardian Kit v1.1
// GET (logged in, middleware) → status + blocks (30 days, shared with all apps on this database) + Marble Art devices + nightly counts + 24h knocks on Marble Art
// POST {unblock: ip} · POST {run: true} = refresh blocks now (the nightly count itself runs from the Silitex cron on the same database).
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
const svc = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || '', process.env.SUPABASE_SERVICE_ROLE_KEY || '', { auth: { persistSession: false } }); // 🛡 guard tables are service-role only
import { guardSummary } from '@/lib/guardian/report';
import { listBlocks, refreshBlocks, unblock } from '@/lib/guardian/blocklist';
import { listDevices } from '@/lib/guardian/devices';
import { compareDays } from '@/lib/guardian/dataWatch';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET() {
  const sb = svc();
  const since = new Date(Date.now() - 86400000).toISOString();
  const [summary, blocks, devices, data, ev] = await Promise.all([guardSummary(sb), listBlocks(sb, 30), listDevices(sb), compareDays(sb),
    sb.from('guard_events').select('kind').eq('app', 'MarbleArt').gte('at', since).limit(20000)]);
  const knocks: Record<string, number> = {}; for (const r of ev.data || []) knocks[r.kind] = (knocks[r.kind] || 0) + 1;
  return NextResponse.json({ ok: true, summary, blocks, devices, data, knocks, now: new Date().toISOString() });
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  if (typeof b.unblock === 'string' && b.unblock) { await unblock(svc(), b.unblock); return NextResponse.json({ ok: true }); }
  if (b.run) { const blocked = await refreshBlocks(svc()); return NextResponse.json({ ok: true, blocked: blocked.length }); }
  return NextResponse.json({ ok: false, error: 'nothing to do' }, { status: 400 });
}
