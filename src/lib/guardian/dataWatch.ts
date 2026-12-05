// dataWatch.ts (src/lib/guardian/dataWatch.ts) · created 05.12.2026 06:30 (Asia/Jerusalem) — 🛡 Guardian Kit v1
// Nightly: exact row count of every table (SQL function guard_table_counts) → guard_counts; compared with the last
// night before. Rows lost in a core table = 🔴 (mass delete, bad bot); a big jump = 🟡 (double import?).
import { GUARD } from "./config";

export type DataIssue = { tbl: string; was: number; now: number; level: "bad" | "warn" };
const ilDay = (d = new Date()) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });

export async function snapshotCounts(sb: any) {
  const { data, error } = await sb.rpc("guard_table_counts", { schemas: GUARD.schemas });
  if (error) throw new Error(error.message);
  const day = ilDay();
  await sb.from("guard_counts").upsert((data || []).map((r: any) => ({ day, tbl: r.tbl, n: Number(r.n) })), { onConflict: "day,tbl" });
  return compareDays(sb);
}

export async function compareDays(sb: any): Promise<{ day: string | null; prev: string | null; tables: number; rows: number; issues: DataIssue[] }> {
  const { data: days } = await sb.from("guard_counts").select("day").order("day", { ascending: false }).limit(400);
  const uniq: string[] = Array.from(new Set<string>((days || []).map((d: any) => String(d.day))));
  const [day, prev] = [uniq[0] || null, uniq[1] || null];
  if (!day) return { day: null, prev: null, tables: 0, rows: 0, issues: [] };
  const get = async (d: string) => Object.fromEntries(((await sb.from("guard_counts").select("tbl, n").eq("day", d)).data || []).map((r: any) => [r.tbl, Number(r.n)]));
  const now: Record<string, number> = await get(day);
  const was: Record<string, number> = prev ? await get(prev) : {};
  const issues: DataIssue[] = [];
  for (const [tbl, n] of Object.entries(now)) {
    if (GUARD.ignore.includes(tbl) || !(tbl in was)) continue;
    const w = was[tbl];
    if (w - n >= Math.max(GUARD.drop.min, (w * GUARD.drop.pct) / 100)) issues.push({ tbl, was: w, now: n, level: GUARD.core.includes(tbl) ? "bad" : "warn" });
    else if (n - w >= Math.max(GUARD.jump.min, (w * GUARD.jump.pct) / 100)) issues.push({ tbl, was: w, now: n, level: "warn" });
  }
  for (const tbl of Object.keys(was)) if (!(tbl in now) && !GUARD.ignore.includes(tbl)) issues.push({ tbl, was: was[tbl], now: 0, level: "bad" }); // table vanished
  return { day, prev, tables: Object.keys(now).length, rows: Object.values(now).reduce((s, n) => s + n, 0), issues };
}

/** days since the last good backup (app_health row), null = never stamped */
export async function backupAge(sb: any): Promise<number | null> {
  const { data } = await sb.from("app_health").select("last_ok_at").eq("key", GUARD.backup.healthKey).limit(1);
  const at = data?.[0]?.last_ok_at;
  return at ? Math.floor((Date.now() - Date.parse(at)) / 86400000) : null;
}

/** v1.1 · call from the backup route after a good export → the nightly check knows the backup is fresh */
export async function stampBackup(sb: any) {
  const now = new Date().toISOString();
  await sb.from("app_health").upsert({ key: GUARD.backup.healthKey, ok: true, error: null, checked_at: now, last_ok_at: now }, { onConflict: "key" }).then(() => {}, () => {});
}
