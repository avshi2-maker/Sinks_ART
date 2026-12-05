// config.ts (src/lib/guardian/config.ts) · created 05.12.2026 09:40 (Asia/Jerusalem) — 🛡 Guardian Kit v1.1 · Marble Art CRM (Sinks_ART)
// THE ONLY FILE THAT CHANGES PER APP. Marble Art has its OWN Supabase (givcxgzhfoetujhrjgvc, not the shared Sapirim DB):
// own guard_* tables (SQL: supabase_guardian_kit_v1.sql, pasted once in the Supabase SQL editor), own hourly + nightly cron (/api/cron/guardian),
// own weekly Google Drive backup via the Hub (/api/backup-export). Edge-safe (middleware imports it): notify uses Resend over fetch.
export const GUARD = {
  app: "MarbleArt",
  url: "https://crm.marble-art.co.il",
  events: { table: "guard_events", ip: "ip", kind: "kind", at: "at", loginFail: "login_fail", skipKinds: ["alert"] },
  block: { hourHits: 20, loginFails: 5, hours: 24 },
  allowIps: (process.env.GUARD_ALLOW_IPS || "").split(",").map((s) => s.trim()).filter(Boolean),
  schemas: ["public"],
  core: ["public.customers", "public.customer_contacts", "public.customer_communications", "public.leads", "public.projects", "public.quotes", "public.quote_lines",
    "public.production_orders", "public.rfqs", "public.rfq_requests", "public.rfq_responses", "public.supplier_offers", "public.suppliers", "public.sites", "public.site_tasks",
    "public.site_visits", "public.case_studies", "public.sinks", "public.sink_images", "public.tasks", "public.job_pipeline", "public.trabelsi_orders"],
  ignore: ["public.guard_events", "public.app_health", "public.index_log", "public.media_analyses", "public.po_counter"],
  drop: { pct: 2, min: 10 },
  jump: { pct: 60, min: 200 },
  backup: { healthKey: "backup", days: 8 }, // stamped by /api/backup-export (Hub weekly → Google Drive)
  lang: "he" as const,
};

export async function notify(subject: string, text: string): Promise<void> {
  const key = process.env.RESEND_API_KEY; if (!key) return;
  await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ from: "Marble Art CRM 🛡 <onboarding@resend.dev>", to: [process.env.LEAD_ALERT_EMAIL || "avshi@sapirim.com"], subject, text }) }).catch(() => {});
}
