// edge.ts (src/lib/guardian/edge.ts) · created 05.12.2026 06:30 (Asia/Jerusalem) — 🛡 Guardian Kit v1
// Middleware-safe (no Node APIs): read the caller's IP and ask "is this IP blocked?" — answer cached 60 s per server.
const memo = new Map<string, { b: boolean; at: number }>();

export const ipOf = (h: Headers) => (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "";

export async function isBlocked(ip: string): Promise<boolean> {
  if (!ip) return false;
  const m = memo.get(ip);
  if (m && Date.now() - m.at < 60000) return m.b;
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL, k = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !k) return false;
  try {
    const q = `${url}/rest/v1/guard_blocks?select=ip&ip=eq.${encodeURIComponent(ip)}&until=gt.${new Date().toISOString()}&unblocked_at=is.null`;
    const r = await fetch(q, { headers: { apikey: k, authorization: "Bearer " + k }, cache: "no-store" });
    const b = r.ok && ((await r.json()) as unknown[]).length > 0;
    if (memo.size > 500) memo.clear();
    memo.set(ip, { b, at: Date.now() });
    return b;
  } catch { return false; } // the guard never locks the app because the database blinked
}

/** fire-and-forget log of a knock (for apps that have NO security log yet → table guard_events from the kit SQL) */
export function logGuard(ev: { app?: string; kind: string; path?: string; ip?: string | null; country?: string | null; ua?: string | null; detail?: string }): Promise<unknown> {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL, k = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !k) return Promise.resolve();
  return fetch(url + "/rest/v1/guard_events", {
    method: "POST", headers: { apikey: k, authorization: "Bearer " + k, "content-type": "application/json", prefer: "return=minimal" },
    body: JSON.stringify({ app: ev.app || "", kind: ev.kind, path: (ev.path || "").slice(0, 300), ip: ev.ip || null, country: ev.country || null, ua: (ev.ua || "").slice(0, 300), detail: (ev.detail || "").slice(0, 300) }),
  }).catch(() => {});
}
