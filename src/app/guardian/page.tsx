'use client';
// page.tsx (src/app/guardian/page.tsx) · created 05.12.2026 08:20 (Asia/Jerusalem) — Marble Art CRM 🛡 Guardian Kit v1.1
// 🛡 שומר: status line · 24h knocks on Marble Art · automatic blocks (shared with every app on this database, with release) · devices that
// logged in · nightly row count of the whole shared database (runs from the Silitex cron) · backup age.
import { useEffect, useState } from 'react';

const IC: Record<string, string> = { ok: '🟢', warn: '🟡', bad: '🔴' };
const KIND: Record<string, string> = { api_unauth: 'API בלי כניסה', login_fail: 'סיסמה שגויה' };
const when = (s: string | null) => (s ? new Date(s).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const dmy = (s: string | null) => (s ? s.slice(0, 10).split('-').reverse().join('/') : '—');
const tone = (s: string) => (s === 'bad' ? 'border-red-300 bg-red-50' : s === 'warn' ? 'border-amber-300 bg-amber-50' : 'border-green-200 bg-green-50');
const card = 'bg-white border border-stone-200 rounded-xl p-3 flex flex-col gap-2';
const th = 'text-right font-semibold p-1 border-b border-stone-200';
const td = 'p-1 border-b border-stone-100 align-top';
const btn = 'px-4 py-2 rounded-lg bg-stone-800 text-white text-sm min-h-10 disabled:opacity-50';
const ghost = 'px-3 py-1 rounded-lg border border-stone-300 bg-white text-sm';

export default function GuardianPage() {
  const [d, setD] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const load = () => fetch('/api/guardian').then((r) => r.json()).then(setD).catch(() => {});
  useEffect(() => { load(); }, []);
  const post = async (body: object) => { setBusy(true); await fetch('/api/guardian', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); setBusy(false); load(); };
  const s = d?.summary;
  const active = (b: any) => !b.unblocked_at && Date.parse(b.until) > Date.now();
  const text = s ? [s.line, '', ...s.checks.map((c: any) => `${IC[c.status]} ${c.title}: ${c.detail}`)].join('\n') : '';
  return (
    <main dir="rtl" className="max-w-4xl mx-auto px-4 py-6 flex flex-col gap-3 text-sm">
      <div><h1 className="text-2xl font-semibold text-stone-800">🛡 שומר</h1><p className="text-stone-500">ה-Firewall של Vercel עוצר בדלת, השומר מסתכל פנימה: חסימות אוטומטיות, מכשירים שנכנסו, ספירת נתונים לילית וגיל הגיבוי.</p></div>
      {!d && <div className={card}>טוען…</div>}
      {s && <div className={`rounded-xl border p-3 text-base font-semibold ${tone(s.status)}`}>{IC[s.status]} {s.line}</div>}
      <div className="flex gap-2 flex-wrap items-center">
        <button type="button" onClick={() => post({ run: true })} disabled={busy} className={btn}>{busy ? 'בודק…' : '🔄 בדוק חסימות עכשיו'}</button>
        <span className="text-stone-500">רץ לבד: חסימות כל שעה · ספירת נתונים כל לילה ב-04:00 · מייל רק כשיש משהו</span>
      </div>
      {s && <div className="grid gap-2 md:grid-cols-2">{s.checks.map((c: any) => (
        <div key={c.id} className={`rounded-xl border p-3 ${tone(c.status)}`}><b>{IC[c.status]} {c.title}</b><div className="mt-1">{c.detail}</div></div>
      ))}</div>}
      {d && <section className={card}>
        <b>🚪 דפיקות על Marble Art ב-24 השעות האחרונות</b>
        <div className="flex gap-2 flex-wrap">{Object.keys(d.knocks || {}).length ? Object.entries(d.knocks).map(([k, n]) => <span key={k} className="rounded-full border border-stone-300 px-3 py-1">{KIND[k] || k}: <b>{String(n)}</b></span>) : <span className="text-stone-500">שקט — אף דפיקה.</span>}</div>
      </section>}
      {d && <section className={card}>
        <b>🚫 חסימות אוטומטיות (30 יום · משותפות לכל האפליקציות על המסד)</b>
        {!d.blocks.length ? <div className="text-stone-500">אף כתובת לא נחסמה.</div> : (
          <table className="w-full"><thead><tr><th className={th}>IP</th><th className={th}>למה</th><th className={th}>מתי</th><th className={th}>עד</th><th className={th}></th></tr></thead><tbody>
            {d.blocks.map((b: any) => <tr key={b.ip}><td className={td}>{b.ip}</td><td className={td}>{b.reason}</td><td className={td}>{when(b.created_at)}</td><td className={td}>{active(b) ? when(b.until) : b.unblocked_at ? 'שוחרר' : 'הסתיים'}</td>
              <td className={td}>{active(b) && <button type="button" onClick={() => post({ unblock: b.ip })} disabled={busy} className={ghost}>שחרר</button>}</td></tr>)}
          </tbody></table>)}
      </section>}
      {d && <section className={card}>
        <b>📱 מכשירים שנכנסו ל-Marble Art</b>
        {!d.devices.length ? <div className="text-stone-500">יירשם בכניסה הבאה.</div> : (
          <table className="w-full"><thead><tr><th className={th}>מכשיר</th><th className={th}>ראשונה</th><th className={th}>אחרונה</th></tr></thead><tbody>
            {d.devices.map((x: any) => <tr key={x.id}><td className={td}>{x.fp}</td><td className={td}>{when(x.first_at)}</td><td className={td}>{when(x.last_at)}</td></tr>)}
          </tbody></table>)}
      </section>}
      {d && <section className={card}>
        <b>🧮 שלמות הנתונים — כל המסד המשותף (Marble Art · Artfloor · Silitex · Hub · IWC)</b>
        <div>ספירה אחרונה: {dmy(d.data.day)} · קודמת: {dmy(d.data.prev)} · {d.data.tables} טבלאות · {Number(d.data.rows || 0).toLocaleString()} שורות</div>
        {d.data.issues.length ? d.data.issues.map((i: any) => <div key={i.tbl} className={i.level === 'bad' ? 'text-red-700 font-semibold' : 'text-amber-700'}>{IC[i.level]} {i.tbl}: {Number(i.was).toLocaleString()} → {Number(i.now).toLocaleString()}</div>) : <div className="text-stone-500">אין ירידות או קפיצות חריגות.</div>}
      </section>}
    </main>
  );
}
