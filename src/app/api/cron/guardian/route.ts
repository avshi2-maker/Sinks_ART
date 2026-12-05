// route.ts (src/app/api/cron/guardian/route.ts) · created 05.12.2026 07:35 (Asia/Jerusalem) — 🛡 Guardian Kit v1.1 · Marble Art (copied from Silitex)
// Hourly (vercel.json 17 * * * *, CRON_SECRET): hot IPs → blocked 24 h (+ one mail). At 04:xx Israel: nightly row count of the
// whole Marble Art database + the 4 checks → one mail only when something is 🔴 (or a 🟡 that was not there yesterday).
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
const serviceClient = () => { const u = process.env.NEXT_PUBLIC_SUPABASE_URL, k = process.env.SUPABASE_SERVICE_ROLE_KEY; return u && k ? createClient(u, k, { auth: { persistSession: false } }) : null; };
import { refreshBlocks } from "@/lib/guardian/blocklist";
import { snapshotCounts } from "@/lib/guardian/dataWatch";
import { guardChecks } from "@/lib/guardian/report";
import { GUARD, notify } from "@/lib/guardian/config";
export const runtime = "nodejs";
export const maxDuration = 120;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== "Bearer " + secret) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = serviceClient(); if (!sb) return NextResponse.json({ error: "no supabase" }, { status: 500 });
  const blocked = await refreshBlocks(sb).catch(() => []);
  if (blocked.length) await notify(`🛡 ${GUARD.app}: ${blocked.length} כתובות נחסמו אוטומטית ל-${GUARD.block.hours} שעות`,
    ["השומר חסם כתובות שדפקו שוב ושוב בשעה האחרונה:", "", ...blocked.map((b) => `${b.ip} — ${b.reason}`), "", "אין צורך לעשות דבר. לביטול חסימה: " + GUARD.url + "/guardian"].join("\n"));
  const hour = Number(new Date().toLocaleString("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", hour12: false }));
  const force = new URL(req.url).searchParams.get("night") === "1";
  if (hour !== 4 && !force) return NextResponse.json({ ok: true, blocked: blocked.length });
  await snapshotCounts(sb);
  const checks = await guardChecks(sb);
  const { data: prev } = await sb.from("app_health").select("error").eq("key", "guardian").limit(1);
  const was = new Set(String(prev?.[0]?.error || "").split(",").filter(Boolean));
  const bad = checks.filter((c) => c.status === "bad"), warn = checks.filter((c) => c.status === "warn");
  const fresh = warn.filter((c) => !was.has(c.id));
  const now = new Date().toISOString();
  await sb.from("app_health").upsert({ key: "guardian", ok: !bad.length, error: [...bad, ...warn].map((c) => c.id).join(","), checked_at: now, ...(bad.length ? {} : { last_ok_at: now }) }, { onConflict: "key" });
  if (bad.length || fresh.length) await notify(`🛡 ${GUARD.app}: ${bad.length} תקלות · ${warn.length} אזהרות (בדיקת לילה)`,
    [...bad.map((c) => `🔴 ${c.title}: ${c.detail}`), ...warn.map((c) => `🟡 ${c.title}: ${c.detail}`), "", GUARD.url + "/guardian"].join("\n"));
  return NextResponse.json({ ok: true, blocked: blocked.length, bad: bad.length, warn: warn.length });
}
