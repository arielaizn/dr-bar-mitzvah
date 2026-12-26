"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuthActions } from "@convex-dev/auth/react";
import { Btn, Field } from "@/components/ui";

const STEP_PHOTOS = ["procession", "ezrat-israel", "scribe-experience", "kiddush-table"];
const MORNING = [
  { t: "תהלוכה", d: "שופרות, תופים וחופה לבנה משער האשפות" },
  { t: "עלייה לתורה", d: "טקס בכותל, או בעזרת ישראל" },
  { t: "חוויית הסת״ם", d: "כותבים אות בקולמוס, כמו פעם" },
  { t: "הארוחה", d: "מסעדה שנבחרה במיוחד בשבילכם" },
];

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  if (/\d/.test(pw) && s < 3) s = Math.max(s, 2);
  return Math.min(4, pw ? Math.max(1, s) : 0);
}
const LABELS = ["", "חלשה", "סבירה", "טובה", "חזקה"];

export function AuthForm({ mode }: { mode: "signIn" | "signUp" }) {
  const { signIn } = useAuthActions();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  const fromPlan = safeNext.startsWith("/planner");
  const [busy, setBusy] = useState(false);
  const [gBusy, setGBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<{ email?: string; password?: string }>({});
  const [form, setForm] = useState({ email: "", password: "" });
  const sIn = mode === "signIn";
  const [step, setStep] = useState(0);
  // בכל מעבר בין נקודה לנקודה בציר, תמונת הרקע מתחלפת
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setStep((x) => (x + 1) % STEP_PHOTOS.length), 4200);
    return () => clearInterval(t);
  }, []);
  const score = useMemo(() => strength(form.password), [form.password]);
  const googleOn = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "1";

  async function submit(e: FormEvent) {
    e.preventDefault();
    const fe: typeof fieldErr = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) fe.email = "כתבו כתובת אימייל תקינה.";
    if (form.password.length < 8) fe.password = "הסיסמה צריכה להכיל לפחות 8 תווים.";
    setFieldErr(fe);
    if (fe.email || fe.password) { setError("יש שדות שצריך לתקן."); return; }
    setBusy(true);
    setError(null);
    try {
      await signIn("password", { email: form.email, password: form.password, flow: mode });
      router.push(safeNext);
    } catch {
      setError(sIn ? "האימייל או הסיסמה אינם נכונים. אפשר לנסות שוב." : "לא הצלחנו ליצור את החשבון. ייתכן שכבר קיים חשבון עם האימייל הזה. נסו להיכנס.");
    } finally {
      setBusy(false);
    }
  }
  async function google() {
    setGBusy(true);
    try { await signIn("google", { redirectTo: safeNext }); } catch { setError("ההתחברות עם גוגל לא זמינה כרגע."); setGBusy(false); }
  }

  return (
    <div className="auth">
      <section className="auth-stage" aria-label="ד״ר בר מצווה">
        {STEP_PHOTOS.map((id, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={id} className="auth-photo" data-on={step === i} src={`/assets/photos/${id}.webp`} alt="" fetchPriority={i === 0 ? "high" : "low"} />
        ))}
        <div className="auth-shade" />
        <Link href="/" className="auth-brand">ד״ר בר מצווה</Link>
        <div className="auth-quote">
          <p className="auth-kicker">הכותל המערבי · מאז 2008</p>
          <p className="auth-line">חוויית בר מצווה בלתי נשכחת בכותל, לילד ולמשפחתו.</p>
        </div>
        <ol className="auth-morning" aria-label="הבוקר בכותל">
          {MORNING.map((m, i) => (
            <li key={m.t} data-on={step === i} style={{ ["--i" as string]: i }}>
              <span className="auth-dot" aria-hidden />
              <b>{m.t}</b>
              <span>{m.d}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="auth-panel">
        <Link href="/" className="auth-back">חזרה לאתר</Link>
        <div className="auth-card">
          <p className="eyebrow">{sIn ? "ברוכים השבים" : fromPlan ? "שמירת התוכנית · חשבון חינמי" : "קורס חינמי · בלי חובת רכישה"}</p>
          <h1>{sIn ? "נכנסים, וממשיכים לתכנן" : fromPlan ? "שומרים את התוכנית שבניתם" : "מתחילים לתכנן את הבוקר בכותל"}</h1>
          <p className="lead">{sIn ? "התכנון, ההזמנות והקורס מחכים לכם בדיוק איפה שעצרתם." : fromPlan ? "פותחים חשבון בחצי דקה, והבחירות שלכם נשמרות בו ומחכות לכם בכל מכשיר." : "פותחים חשבון בחצי דקה, ומקבלים קורס קצר, לוח תכנון וסדר יום מוכן."}</p>
          {fromPlan ? <p><Link href="/planner#summary">חזרה לתוכנית, בלי להירשם</Link></p> : null}

          {googleOn ? (
            <>
              <button type="button" className="gbtn" onClick={google} disabled={gBusy}>
                <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" /><path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" /></svg>
                {sIn ? "כניסה עם גוגל" : "הרשמה עם גוגל"}
              </button>
              <div className="or"><span>או באימייל</span></div>
            </>
          ) : null}

          <form className="stack auth-form" onSubmit={submit} noValidate>
            {error ? <div className="error-summary" role="alert">{error}</div> : null}
            <Field label="אימייל" error={fieldErr.email}>{(p) => <input {...p} type="email" dir="ltr" autoComplete="email" placeholder="name@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}</Field>
            <Field label="סיסמה" hint={sIn ? undefined : "לפחות 8 תווים. אפשר לשלב אותיות, מספרים וסימנים"} error={fieldErr.password}>{(p) => (
              <div className="pw">
                <input {...p} type={show ? "text" : "password"} dir="ltr" autoComplete={sIn ? "current-password" : "new-password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <button type="button" className="pw-toggle" onClick={() => setShow((s) => !s)} aria-pressed={show}>{show ? "הסתרה" : "הצגה"}</button>
              </div>
            )}</Field>
            {!sIn ? (
              <div className="meter-pw" data-score={score} aria-live="polite">
                <span /><span /><span /><span />
                <em>{score ? `חוזק הסיסמה: ${LABELS[score]}` : ""}</em>
              </div>
            ) : null}
            <Btn type="submit" busy={busy}>{sIn ? "כניסה לחשבון" : "פתיחת חשבון"}</Btn>
          </form>

          <p className="auth-switch">
          </p>
          {!sIn ? <ul className="auth-perks"><li>קורס קצר על הבוקר בכותל</li><li>לוח תכנון וסדר יום מוכן</li><li>מחירים שקופים, כולל מע״מ</li></ul> : null}
          {sIn ? <p className="note-line">שחזור סיסמה בדוא״ל יופעל לאחר חיבור שירות דואר. עד אז אפשר לפנות אלינו דרך פרטי הקשר באתר.</p> : null}
        </div>
      </section>
    </div>
  );
}
