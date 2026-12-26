"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { ADMIN_TOKEN_KEY, AdminTokenProvider } from "@/lib/admin";
import { Btn, Field, Loading } from "@/components/ui";
import { errorCode, errorDetail } from "@/lib/errors";

const TABS: [string, string][] = [
  ["/admin", "סקירה"], ["/admin/analytics", "אנליטיקות"], ["/admin/leads", "פניות מהאתר"], ["/admin/families", "משפחות"],
  ["/admin/orders", "הזמנות ותשלומים"], ["/admin/requests", "בקשות"], ["/admin/packages", "חבילות ומחירים"], ["/admin/catalog", "שירותים וזמינות"],
  ["/admin/restaurants", "מסעדות"], ["/admin/content", "קורס ותוכן"], ["/admin/settings", "הגדרות ויומן"],
];

/** כניסה בסיסמת מנהל בלבד. אין כאן אימייל ואין קשר לחשבונות המשפחות. */
function Login({ onToken }: { onToken: (t: string) => void }) {
  const login = useAction(api.adminAuth.login);
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!pw) { setErr("הקלידו את סיסמת המנהל."); return; }
    setBusy(true); setErr(null);
    try {
      const { token } = await login({ password: pw });
      onToken(token);
    } catch (e2) {
      const code = errorCode(e2);
      setErr(code === "RATE_LIMITED" ? "יותר מדי ניסיונות שגויים. הכניסה נעולה לרבע שעה."
        : code === "FORBIDDEN" ? "הסיסמה שגויה."
        : errorDetail(e2) === "ADMIN_PASSWORD_NOT_SET" ? "סיסמת המנהל עדיין לא הוגדרה בשרת (ADMIN_PASSWORD)."
        : "הכניסה לא הצליחה כרגע. אפשר לנסות שוב.");
      setPw("");
    } finally { setBusy(false); }
  }
  return (
    <main id="main" className="admin-login" tabIndex={-1}>
      <form className="card stack" onSubmit={submit} noValidate>
        <div className="console-brand"><b>ד״ר בר מצווה</b><span>ממשק ניהול</span></div>
        <h1>כניסת מנהל</h1>
        {err ? <div className="error-summary" role="alert">{err}</div> : null}
        <Field label="סיסמת מנהל">{(p) => <input {...p} type="password" dir="ltr" autoComplete="current-password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} />}</Field>
        <Btn type="submit" busy={busy}>כניסה</Btn>
        <Link href="/">חזרה לאתר</Link>
      </form>
    </main>
  );
}

function Console({ token, onExit, children }: { token: string; onExit: () => void; children: ReactNode }) {
  const path = usePathname();
  const ok = useQuery(api.adminAuth.check, { adminToken: token });
  const logout = useMutation(api.adminAuth.logout);
  const info = useQuery(api.catalog.siteInfo);
  useEffect(() => { if (ok === false) onExit(); }, [ok, onExit]);
  if (ok !== true) return <main id="main" className="admin-login"><Loading label="בודקים את הכניסה…" /></main>;
  const here = TABS.find(([h]) => (h === "/admin" ? path === h : path.startsWith(h)));
  return (
    <AdminTokenProvider token={token}>
      <div className="console">
        <aside className="console-side no-print">
          <div className="console-brand"><b>ד״ר בר מצווה</b><span>ממשק ניהול</span></div>
          <nav aria-label="ניהול">
            {TABS.map(([h, l]) => <Link key={h} href={h} aria-current={here?.[0] === h ? "page" : undefined}>{l}</Link>)}
          </nav>
          <div className="console-foot">
            {info ? <span className={`console-mode ${info.mode === "sandbox" ? "sb" : "live"}`}>{info.mode === "sandbox" ? "סביבת בדיקה" : "תשלום חי"}</span> : null}
            <Link href="/" target="_blank">לאתר, בלשונית חדשה</Link>
            <button type="button" onClick={async () => { await logout({ adminToken: token }).catch(() => {}); onExit(); }}>יציאה</button>
          </div>
        </aside>
        <main id="main" className="console-main" tabIndex={-1}>
          <div className="console-top no-print"><span>{here?.[1] ?? "ניהול"}</span></div>
          <div className="console-body">{children}</div>
        </main>
      </div>
    </AdminTokenProvider>
  );
}

/** ממשק ניהול נפרד מהאתר: בלי הכותרת והתפריט של האתר הציבורי, ובלי מערכת ההתחברות של המשפחות. */
export default function Layout({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null | undefined>(undefined);
  useEffect(() => { try { setToken(localStorage.getItem(ADMIN_TOKEN_KEY)); } catch { setToken(null); } }, []);
  const save = (t: string) => { try { localStorage.setItem(ADMIN_TOKEN_KEY, t); } catch {} setToken(t); };
  const exit = () => { try { localStorage.removeItem(ADMIN_TOKEN_KEY); } catch {} setToken(null); };
  if (token === undefined) return <main id="main" className="admin-login"><Loading /></main>;
  if (token === null) return <Login onToken={save} />;
  return <Console token={token} onExit={exit}>{children}</Console>;
}
