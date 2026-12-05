// config.ts (src/lib/guardian/config.ts) · created 05.12.2026 07:20 (Asia/Jerusalem) — 🛡 Guardian Kit v1.1 · Marble Art CRM (Sinks_ART) — wiring only: the nightly count + hourly blocks run from the Silitex cron on the same database
// THE ONLY FILE THAT CHANGES PER APP. This Supabase is SHARED: Silitex + Sapirim Hub (sh_) + IWC (iwc_) + Marble Art (art_) + Artfloor (af_) —
// the nightly row count here protects all of them. Edge-safe (middleware imports it): notify uses Resend over fetch.
export const GUARD = {
  app: "MarbleArt",
  url: "https://crm.marble-art.co.il",
  events: { table: "guard_events", ip: "ip", kind: "kind", at: "at", loginFail: "login_fail", skipKinds: ["alert", "form_submit"] },
  block: { hourHits: 20, loginFails: 5, hours: 24 },
  allowIps: (process.env.GUARD_ALLOW_IPS || "").split(",").map((s) => s.trim()).filter(Boolean),
  schemas: ["public"],
  core: [
    // Silitex
    "public.leads", "public.activities", "public.projects", "public.orders", "public.form_submissions", "public.threads", "public.silitex_contacts", "public.sales_meetings", "public.meetings", "public.price_list", "public.kb_docs",
    // Sapirim Hub
    "public.sh_tasks", "public.sh_messages", "public.sh_customers", "public.sh_ideas", "public.sh_comms",
    // IWC
    "public.iwc_members", "public.iwc_applications", "public.iwc_registrations", "public.iwc_contacts", "public.iwc_committees",
    // Marble Art
    "public.art_customers", "public.art_leads", "public.art_projects", "public.art_quotes", "public.art_rfqs", "public.art_production_orders", "public.art_customer_communications",
    // Artfloor
    "public.af_quotes", "public.af_work_orders", "public.af_docs",
  ],
  ignore: ["public.guard_events", "public.sh_security_events", "public.iwc_guard_events", "public.app_health", "public.scan_jobs", "public.kb_chunks", "public.iwc_login_codes", "public.hub_tokens",
    "public.sh_search_seen", "public.sh_search_rows", "public.sh_search_runs", "public.sh_keyword_candidates", "public.sh_scrape", "public.sh_push_subs", "public.wa_unmatched", "public.agent_items", "public.af_doc_pages"],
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
