"use client";
import { useRef, useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Btn, Field } from "./ui";
import { errorCode } from "@/lib/errors";

const newKey = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `k-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`);

/**
 * סוף המהלך לאורח: שם וטלפון בלבד, והתוכנית נשלחת לצוות לבדיקת זמינות. בלי חשבון ובלי תשלום.
 * הפנייה נקלטת דרך טופס הפניות הציבורי, עם תקציר התוכנית בהודעה.
 */
export function GuestPlanSend({ disabled, date, guests, summary }: { disabled: boolean; date: string; guests: number | null; summary: string }) {
  const submit = useMutation(api.leads.submit);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [errs, setErrs] = useState<{ name?: string; phone?: string }>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const key = useRef(newKey());
  const formRef = useRef<HTMLFormElement>(null);

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    const e: typeof errs = {};
    if (!name.trim()) e.name = "כתבו את השם שלכם.";
    if (!/^\+?\d{9,15}$/.test(phone.replace(/[\s-]/g, ""))) e.phone = "כתבו מספר טלפון תקין, למשל 050-1234567.";
    setErrs(e); setFailed(null);
    if (Object.keys(e).length) { requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()); return; }
    setBusy(true);
    try {
      const okDate = /^\d{4}-\d{2}-\d{2}$/.test(date);
      await submit({ track: "bespoke", name, phone, dateText: okDate ? date : undefined, noDateYet: !okDate, guests: guests ?? undefined, message: summary, clientKey: key.current });
      setDone(true);
    } catch (err) {
      const code = errorCode(err);
      setFailed(code === "RATE_LIMITED" ? "נשלחו כמה פניות מהמספר הזה בזמן קצר. אפשר לנסות שוב בעוד מעט." : code === "VALIDATION" ? "אחד הפרטים לא התקבל. בדקו את השם והטלפון ונסו שוב." : "התוכנית לא נשלחה. הפרטים נשארו כאן, ואפשר לנסות שוב.");
    } finally { setBusy(false); }
  }

  if (done) {
    return (
      <div className="lead-done" role="status">
        <h3>קיבלנו את התוכנית שלכם</h3>
        <p>נבדוק זמינות ונחזור אליכם בטלפון. זו עדיין לא הזמנה, ולא נגבה תשלום.</p>
        <Btn variant="secondary" onClick={() => { key.current = newKey(); setDone(false); }}>עדכנתם את התוכנית? שליחה מחדש</Btn>
      </div>
    );
  }
  return (
    <form className="lead-form stack guest-send" onSubmit={onSubmit} noValidate ref={formRef}>
      <h3>בדיקת זמינות לתוכנית</h3>
      {failed ? <div className="error-summary" role="alert">{failed}</div> : null}
      <Field label="שם" error={errs.name}>{(p) => <input {...p} type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />}</Field>
      <Field label="טלפון" error={errs.phone}>{(p) => <input {...p} type="tel" dir="ltr" autoComplete="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />}</Field>
      <Btn type="submit" busy={busy} disabled={disabled}>{busy ? "שולחים…" : failed ? "ניסיון נוסף" : "שליחה לבדיקת זמינות"}</Btn>
      <p className="muted">בלי הרשמה, בלי תשלום ובלי התחייבות. נחזור אליכם בטלפון.</p>
    </form>
  );
}
