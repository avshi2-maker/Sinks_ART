// route.ts (src/app/api/backup-export/route.ts) · created 05.12.2026 09:40 (Asia/Jerusalem) — 🛡 Guardian
// 💾 GET with header x-hub-key = HUB_INGEST_KEY (the Hub sends SINKS_INGEST_KEY, same value) → the whole Marble Art database (public schema)
// as gzipped JSON. Called weekly by the Sapirim Hub backup cron, which uploads it to Avshi's Google Drive. Read-only. Stamps the backup age.
import { createClient } from '@supabase/supabase-js';
import { exportAll } from '@/lib/backupExport';
import { stampBackup } from '@/lib/guardian/dataWatch';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic'; export const maxDuration = 120;
export async function GET(req: Request) {
  const k = process.env.HUB_INGEST_KEY;
  if (!k || req.headers.get('x-hub-key') !== k) return new Response('unauthorized', { status: 401 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return new Response('supabase env missing', { status: 500 });
  const { gz, tables, rows } = await exportAll(url, key, ['public']);
  if (rows > 0) await stampBackup(createClient(url, key, { auth: { persistSession: false } }));
  return new Response(new Uint8Array(gz), { headers: { 'content-type': 'application/gzip', 'x-tables': String(tables), 'x-rows': String(rows) } });
}
