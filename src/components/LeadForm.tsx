"use client";
import { useRef, useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Btn, Field } from "./ui";
import { errorCode } from "@/lib/errors";
import { BUDGET_OPTIONS } from "@/lib/offers";

type Props =
  | { track: "package"; packages: { id: string; name: string }[]; packageId: string; onPackageChange: (id: string) => void }
  | { track: "bespoke" };

const newKey = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `k-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`);
const EMPTY = { name: "", phone: "", date: "", dateText: "", noDate: false, guests: "", budget: "", message: "" };

/**
 * טופס פנייה ציבורי (בלי חשבון). שלושה מצבים: התחלתי, שדות שדורשים תיקון, וקליטה מוצלחת.
 * האישור מוצג רק אחרי שהשרת קלט את הפנייה. אם השליחה נכשלה, מה שהוקלד נשאר בטופס ואפשר לנסות שוב.
 */
export function LeadForm(props: Props) {
  const submit = useMutation(api.leads.submit);
  const [f, setF] = useState(EMPTY);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const key = useRef(newKey());
  const doneRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const isPkg = props.track === "package";
  const set = (k: keyof typeof EMPTY, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));

  function validate() {
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = "כתבו את השם שלכם.";
    if (!/^\+?\d{9,15}$/.test(f.phone.replace(/[\s-]/g, ""))) e.phone = "כתבו מספר טלפון תקין, למשל 050-1234567.";
    if (isPkg && !f.noDate && !f.date) e.date = "בחרו תאריך, או סמנו שעדיין אין תאריך.";
    if (f.guests.trim() !== "" && (!/^\d+$/.test(f.guests.trim()) || Number(f.guests) < 1 || Number(f.guests) > 2000)) e.guests = "כתבו מספר אורחים משוער, במספרים.";
    return e;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    const e = validate();
    setErrs(e);
    setFailed(null);
    if (Object.keys(e).length) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setBusy(true);
    try {
      await submit({
        track: props.track,
        packageId: isPkg ? props.packageId : undefined,
        name: f.name,
        phone: f.phone,
        dateLocal: isPkg && !f.noDate ? f.date : undefined,
        dateText: !isPkg && f.dateText.trim() ? f.dateText : undefined,
        noDateYet: isPkg ? f.noDate : !f.dateText.trim(),
        guests: f.guests.trim() ? Number(f.guests) : undefined,
        budget: !isPkg && f.budget ? f.budget : undefined,
        message: !isPkg && f.message.trim() ? f.message : undefined,
        clientKey: key.current,
      });
      setDone(true);
      requestAnimationFrame(() => doneRef.current?.focus());
    } catch (err) {
      const code = errorCode(err);
      setFailed(
        code === "RATE_LIMITED" ? "נשלחו כמה פניות מהמספר הזה בזמן קצר. הפרטים שמילאתם נשארו בטופס, ואפשר לנסות שוב בעוד מעט."
        : code === "VALIDATION" ? "אחד הפרטים לא התקבל. בדקו את השדות ונסו שוב; מה שמילאתם נשאר בטופס."
        : "הפנייה לא נשלחה. הפרטים שמילאתם נשארו בטופס, ואפשר לנסות שוב.",
      );
    } finally { setBusy(false); }
  }

  if (done) {
    return (
      <div className="lead-done" role="status" tabIndex={-1} ref={doneRef}>
        <h3>{isPkg ? "קיבלנו את הפנייה לחבילה שבחרתם" : "קיבלנו את הפנייה"}</h3>
        <p>{isPkg ? "נחזור אליכם לגבי הזמינות והפרטים." : "הצוות יחזור אליכם כדי לתאם שיחת היכרות."}</p>
        <Btn variant="secondary" onClick={() => { key.current = newKey(); setF(EMPTY); setErrs({}); setDone(false); }}>שליחת פנייה נוספת</Btn>
      </div>
    );
  }

  const count = Object.keys(errs).length;
  return (
    <form className="lead-form stack" onSubmit={onSubmit} noValidate ref={formRef}>
      {count ? <div className="error-summary" role="alert">{count === 1 ? "יש שדה אחד שצריך לתקן." : `יש ${count} שדות שצריך לתקן.`}</div> : null}
      {failed ? <div className="error-summary" role="alert">{failed}</div> : null}
      {isPkg ? (
        <fieldset className="stack">
          <legend>החבילה שבחרתם</legend>
          {props.packages.map((p) => (
            <label key={p.id} className="check"><input type="radio" name="lead-package" checked={props.packageId === p.id} onChange={() => props.onPackageChange(p.id)} /><span>{p.name}</span></label>
          ))}
        </fieldset>
      ) : null}
      <div className="grid cols-2">
        <Field label="שם" error={errs.name}>{(p) => <input {...p} type="text" autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} />}</Field>
        <Field label="טלפון" error={errs.phone}>{(p) => <input {...p} type="tel" dir="ltr" autoComplete="tel" inputMode="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} />}</Field>
      </div>
      {isPkg ? (
        <div className="stack">
          <Field label="תאריך האירוע" error={errs.date}>{(p) => <input {...p} type="date" value={f.date} disabled={f.noDate} onChange={(e) => set("date", e.target.value)} />}</Field>
          <label className="check"><input type="checkbox" checked={f.noDate} onChange={(e) => set("noDate", e.target.checked)} /><span>עדיין אין תאריך</span></label>
        </div>
      ) : (
        <Field label="תאריך משוער" hint="אפשר גם חודש או עונה. אם עדיין לא יודעים, השאירו ריק.">{(p) => <input {...p} type="text" value={f.dateText} onChange={(e) => set("dateText", e.target.value)} />}</Field>
      )}
      <Field label="מספר אורחים משוער" error={errs.guests}>{(p) => <input {...p} type="text" inputMode="numeric" value={f.guests} onChange={(e) => set("guests", e.target.value)} />}</Field>
      {!isPkg ? (
        <>
          <Field label="טווח תקציב">{(p) => (
            <select {...p} value={f.budget} onChange={(e) => set("budget", e.target.value)}>
              <option value="">בחרו טווח</option>
              {BUDGET_OPTIONS.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
            </select>
          )}</Field>
          <Field label="מה חשוב לכם ביום הזה?">{(p) => <textarea {...p} maxLength={2000} value={f.message} onChange={(e) => set("message", e.target.value)} />}</Field>
        </>
      ) : null}
      <div className="row">
        <Btn type="submit" busy={busy}>{busy ? "שולחים…" : failed ? "ניסיון נוסף" : isPkg ? "בדקו זמינות" : "שליחת הפנייה"}</Btn>
        <span className="muted">בלי תשלום ובלי התחייבות. נחזור אליכם בטלפון.</span>
      </div>
    </form>
  );
}
