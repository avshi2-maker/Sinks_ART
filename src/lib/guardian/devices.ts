// devices.ts (src/lib/guardian/devices.ts) · created 05.12.2026 06:30 (Asia/Jerusalem) — 🛡 Guardian Kit v1
// Every successful login: browser · system · country. A combination never seen before for that person → one alert.
// The very first login of a person after install is recorded quietly (no alert). v1.1 05.12.2026: rows carry the app (shared databases).
import { GUARD, notify } from "./config";
import { ipOf } from "./edge";

export function fingerprint(ua: string, country: string | null) {
  const b = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Other";
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "Other";
  return `${b} · ${os} · ${country || "??"}`;
}

export async function noteLogin(sb: any, email: string, h: Headers): Promise<{ isNew: boolean }> {
  try {
    const ua = h.get("user-agent") || "", country = h.get("x-vercel-ip-country"), ip = ipOf(h);
    const fp = fingerprint(ua, country), now = new Date().toISOString();
    const { data: seen } = await sb.from("guard_devices").select("id").eq("app", GUARD.app).eq("email", email).eq("fp", fp).limit(1);
    if (seen?.length) { await sb.from("guard_devices").update({ last_at: now, last_ip: ip }).eq("id", seen[0].id); return { isNew: false }; }
    const { count } = await sb.from("guard_devices").select("id", { count: "exact", head: true }).eq("app", GUARD.app).eq("email", email);
    await sb.from("guard_devices").insert({ app: GUARD.app, email, fp, country, ua: ua.slice(0, 300), last_ip: ip });
    if ((count || 0) > 0) {
      const when = new Date().toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
      await notify(`🛡 ${GUARD.app}: כניסה ממכשיר חדש — ${email}`, [
        `כניסה מוצלחת ל-${GUARD.app} ממכשיר שלא ראינו קודם:`, "", `משתמש: ${email}`, `מכשיר: ${fp}`, `IP: ${ip || "?"}`, `מתי: ${when}`, "",
        "אם זה את/ה — אין צורך לעשות דבר.", `אם לא: היכנסו ל-${GUARD.url}/guardian והחליפו סיסמה בחשבון Google מיד.`,
      ].join("\n"));
    }
    return { isNew: true };
  } catch { return { isNew: false }; } // never break a login because of the guard
}

export async function listDevices(sb: any) {
  const { data } = await sb.from("guard_devices").select("id, email, fp, last_ip, first_at, last_at").eq("app", GUARD.app).order("last_at", { ascending: false }).limit(50);
  return data || [];
}
