// report.ts (src/lib/guardian/report.ts) · created 05.12.2026 06:30 (Asia/Jerusalem) — 🛡 Guardian Kit v1
// One status for the 🛡 page, the nightly self-audit and Sapirim Hub: 🟢 / 🟡 / 🔴 + one Hebrew line + the details.
import { GUARD } from "./config";
import { listBlocks } from "./blocklist";
import { listDevices } from "./devices";
import { compareDays, backupAge } from "./dataWatch";

export type GuardStatus = "ok" | "warn" | "bad";
export type GuardCheck = { id: string; title: string; status: GuardStatus; detail: string; href?: string };

export async function guardChecks(sb: any): Promise<GuardCheck[]> {
  const href = "/guardian";
  const [all, devices, data, age] = await Promise.all([listBlocks(sb, 1), listDevices(sb), compareDays(sb), backupAge(sb)]);
  const blocks = all.filter((b) => !String(b.reason || "").startsWith("TEST")); // test rows never count
  const fresh = devices.filter((d: any) => Date.now() - Date.parse(d.first_at) < 86400000 && devices.some((o: any) => o.email === d.email && o.id !== d.id));
  const bad = data.issues.filter((i) => i.level === "bad"), warn = data.issues.filter((i) => i.level === "warn");
  const row = (i: { tbl: string; was: number; now: number }) => `${i.tbl} ${i.was.toLocaleString()}→${i.now.toLocaleString()}`;
  return [
    { id: "guard_data", title: "🛡 שומר — הנתונים שלמים (ספירת שורות לילית)", href,
      status: bad.length ? "bad" : warn.length ? "warn" : "ok",
      detail: !data.day ? "עוד אין ספירה — תיווצר הלילה" : !data.prev ? `ספירה ראשונה: ${data.tables} טבלאות · ${data.rows.toLocaleString()} שורות` :
        bad.length ? "נעלמו שורות: " + bad.map(row).join(" · ") : warn.length ? "שינוי חריג: " + warn.map(row).join(" · ") : `${data.tables} טבלאות · ${data.rows.toLocaleString()} שורות — בלי ירידות` },
    { id: "guard_blocks", title: "🛡 שומר — חסימות אוטומטיות 24 שעות", href,
      status: blocks.length >= 5 ? "warn" : "ok",
      detail: blocks.length ? `${blocks.length} כתובות נחסמו ל-${GUARD.block.hours} שעות: ` + blocks.slice(0, 5).map((b) => `${b.ip} (${b.reason})`).join(" · ") : "אף כתובת לא נחסמה" },
    { id: "guard_devices", title: "🛡 שומר — כניסות ממכשיר חדש", href,
      status: fresh.length ? "warn" : "ok",
      detail: fresh.length ? fresh.map((d: any) => `${d.email}: ${d.fp}`).join(" · ") + " — אם זה לא אתם, החליפו סיסמת Google" : "אין מכשירים חדשים ב-24 השעות האחרונות" },
    { id: "guard_backup", title: "🛡 שומר — גיבוי ל-Google Drive", href,
      status: age === null ? "warn" : age > GUARD.backup.days ? "bad" : "ok",
      detail: age === null ? "עוד לא נרשם גיבוי (יירשם בגיבוי השבועי הבא)" : age === 0 ? "גיבוי אחרון: היום" : `גיבוי אחרון לפני ${age} ימים` },
  ];
}

export async function guardSummary(sb: any) {
  const checks = await guardChecks(sb);
  const status: GuardStatus = checks.some((c) => c.status === "bad") ? "bad" : checks.some((c) => c.status === "warn") ? "warn" : "ok";
  const line = status === "ok" ? `${GUARD.app}: הכול תקין` : `${GUARD.app}: ` + checks.filter((c) => c.status !== "ok").map((c) => c.detail).join(" · ");
  return { app: GUARD.app, status, line: line.slice(0, 300), checks, href: GUARD.url + "/guardian" };
}
