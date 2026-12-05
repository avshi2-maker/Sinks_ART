// authToken.ts (src/lib/authToken.ts) · created 05.12.2026 08:10 (Asia/Jerusalem) — Marble Art CRM 🛡 Guardian
// The login cookie used to hold the password itself. Now it holds a one-way hash of it (SHA-256, Web Crypto → edge-safe),
// so a leaked cookie never reveals the password. Everyone logs in once more after this deploy.
export async function authToken(password: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('marble-art-crm-v1:' + password));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
