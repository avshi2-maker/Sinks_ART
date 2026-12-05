// blocklist.ts (src/lib/guardian/blocklist.ts) · created 05.12.2026 06:30 (Asia/Jerusalem) — 🛡 Guardian Kit v1
// Hourly: IPs that kept knocking in the last hour → blocked for 24 h (API answers 403, nothing logged).
// Never blocks: GUARD.allowIps, or an IP that logged in successfully in the last 60 days (guard_devices.last_ip).
import { GUARD } from "./config";

export type Block = { ip: string; until: string; reason: string | null; hits: number; created_at: string; unblocked_at: string | null };

export async function refreshBlocks(sb: any): Promise<Block[]> {
  const E = GUARD.events;
  const since = new Date(Date.now() - 3600000).toISOString();
  const { data } = await sb.from(E.table).select(`${E.ip}, ${E.kind}`).gte(E.at, since).limit(20000);
  const by: Record<string, { hits: number; fails: number }> = {};
  for (const r of data || []) {
    const ip = String(r[E.ip] || ""); if (!ip || E.skipKinds.includes(r[E.kind])) continue;
    by[ip] = by[ip] || { hits: 0, fails: 0 };
    by[ip].hits++; if (r[E.kind] === E.loginFail) by[ip].fails++;
  }
  const hot = Object.entries(by).filter(([, v]) => v.hits >= GUARD.block.hourHits || v.fails >= GUARD.block.loginFails);
  if (!hot.length) return [];
  const { data: trusted } = await sb.from("guard_devices").select("last_ip").gte("last_at", new Date(Date.now() - 60 * 86400000).toISOString());
  const safe = new Set([...GUARD.allowIps, ...(trusted || []).map((t: any) => t.last_ip)]);
  const { data: active } = await sb.from("guard_blocks").select("ip").gt("until", new Date().toISOString()).is("unblocked_at", null);
  const already = new Set((active || []).map((a: any) => a.ip));
  const until = new Date(Date.now() + GUARD.block.hours * 3600000).toISOString();
  const rows = hot.filter(([ip]) => !safe.has(ip) && !already.has(ip)).map(([ip, v]) => ({
    ip, until, hits: v.hits, unblocked_at: null, created_at: new Date().toISOString(),
    reason: v.fails >= GUARD.block.loginFails ? `${v.fails} כניסות שנכשלו בשעה` : `${v.hits} ניסיונות גישה בשעה`,
  }));
  if (rows.length) await sb.from("guard_blocks").upsert(rows, { onConflict: "ip" });
  return rows;
}

export async function unblock(sb: any, ip: string) {
  await sb.from("guard_blocks").update({ unblocked_at: new Date().toISOString() }).eq("ip", ip);
}

export async function listBlocks(sb: any, days = 30): Promise<Block[]> {
  const { data } = await sb.from("guard_blocks").select("*").gte("created_at", new Date(Date.now() - days * 86400000).toISOString()).order("created_at", { ascending: false }).limit(100);
  return data || [];
}

/** v1.1 · login lockout for PIN / password logins: too many failures from this IP in `minutes` → refuse (429) until they age out */
export async function lockedOut(sb: any, ip: string, max = 8, minutes = 15): Promise<boolean> {
  if (!ip) return false;
  const E = GUARD.events;
  const since = new Date(Date.now() - minutes * 60000).toISOString();
  const { count } = await sb.from(E.table).select("*", { count: "exact", head: true }).eq(E.ip, ip).eq(E.kind, E.loginFail).gte(E.at, since);
  return (count || 0) >= max;
}
