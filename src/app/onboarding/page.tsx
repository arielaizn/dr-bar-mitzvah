"use client";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { AuthGate } from "@/components/AuthGate";
import { Btn, Field, Loading, PhotoAsset } from "@/components/ui";
import { heError } from "@/lib/errors";
import { timeToMinute } from "@/lib/format";

const PREFILL_KEY = "portal-prefill-v1";
const KEY = "onboarding-draft-v1"; // form draft only (no orders / plans); the saved plan lives in Convex

function Form() {
  const me = useQuery(api.families.me);
  const ensure = useMutation(api.families.ensureForCurrentUser);
  const createEvent = useMutation(api.events.createDraft);
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [f, setF] = useState({
    familyName: "", contactName: "", contactPhone: "", acceptTerms: false, acceptPrivacy: false, acceptMarketing: false,
    boyName: "", adults: "20", children: "10", location: "undecided" as "kotel" | "ezratIsrael" | "undecided", date: "", time: "", departureCity: "",
  });
  useEffect(() => {
    try { const d = sessionStorage.getItem(KEY); if (d) setF((x) => ({ ...x, ...JSON.parse(d), acceptTerms: false, acceptPrivacy: false })); } catch {}
    // תאריך ומספר אורחים שהוזנו בפורטל התכנון לפני ההרשמה
    try { const d = sessionStorage.getItem(PREFILL_KEY); if (d) { const { date, adults } = JSON.parse(d) as { date?: string; adults?: string }; setF((x) => ({ ...x, ...(date ? { date } : {}), ...(adults ? { adults, children: "0" } : {}) })); } } catch {}
  }, []);
  useEffect(() => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ ...f, acceptTerms: false, acceptPrivacy: false })); } catch {}
  }, [f]);
  useEffect(() => { if (me?.family && me.eventId) router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard"); }, [me, router, next]);
  useEffect(() => { if (me?.family && !me.eventId) setStep(2); }, [me?.family, me?.eventId]);
  const set = (k: keyof typeof f, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));

  function validate1() {
    const e: Record<string, string> = {};
    if (!f.familyName.trim()) e.familyName = "כתבו את שם המשפחה.";
    if (!f.contactName.trim()) e.contactName = "כתבו שם איש קשר.";
    if (!/^[0-9+\-\s()]{7,20}$/.test(f.contactPhone)) e.contactPhone = "כתבו מספר טלפון תקין.";
    if (!f.acceptTerms) e.acceptTerms = "יש לאשר את תנאי השימוש.";
    if (!f.acceptPrivacy) e.acceptPrivacy = "יש לאשר את מדיניות הפרטיות.";
    return e;
  }
  function validate2() {
    const e: Record<string, string> = {};
    if (!f.boyName.trim()) e.boyName = "כתבו את שם הבר מצווה.";
    if (!Number.isInteger(Number(f.adults)) || Number(f.adults) < 1) e.adults = "כמות מבוגרים: מספר שלם מ־1.";
    if (!Number.isInteger(Number(f.children)) || Number(f.children) < 0) e.children = "כמות ילדים: מספר שלם מ־0.";
    return e;
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    const ve = step === 1 && !me?.family ? validate1() : validate2();
    setErrs(ve);
    if (Object.keys(ve).length) { setError("יש שדות שצריך לתקן."); return; }
    setError(null);
    if (step === 1 && !me?.family) {
      setBusy(true);
      try {
        await ensure({ familyName: f.familyName, contactName: f.contactName, contactPhone: f.contactPhone, acceptTerms: f.acceptTerms, acceptPrivacy: f.acceptPrivacy, acceptMarketing: f.acceptMarketing });
        setStep(2);
      } catch (err) { setError(heError(err)); } finally { setBusy(false); }
      return;
    }
    setBusy(true);
    try {
      await createEvent({
        boyName: f.boyName, adults: Number(f.adults), children: Number(f.children), location: f.location,
        dateLocal: f.date || undefined, ceremonyStartMinute: f.time ? timeToMinute(f.time) : undefined, departureCity: f.departureCity || undefined,
      });
      try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(PREFILL_KEY); } catch {}
      router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
    } catch (err) { setError(heError(err)); } finally { setBusy(false); }
  }
  if (me === undefined) return <Loading />;
  const needFamily = !me?.family;
  return (
    <div className="split">
    <aside className="split-aside">
      <p className="eyebrow">שלב {needFamily ? 1 : 2} מתוך 2</p>
      <h1>{needFamily ? "פתיחת משפחה" : "פרטי האירוע"}</h1>
      <p className="lead">{needFamily ? "כמה פרטים כדי שנוכל לשמור את התכנון שלכם." : "שם, מספר אורחים ומקום. זה מספיק כדי להתחיל."}</p>
      <ol className="steps">
        <li data-on={needFamily}><b>המשפחה</b><span>איש קשר ואישור תנאים</span></li>
        <li data-on={!needFamily}><b>האירוע</b><span>הבר מצווה, האורחים והמקום</span></li>
        <li><b>הלוח</b><span>תכנון הבוקר, שלב אחרי שלב</span></li>
      </ol>
      <p className="muted">הכול נשמר, אפשר להמשיך גם אחר כך.</p>
      <PhotoAsset id="family-group" alt="משפחה, להמחשה" />
    </aside>
    <form className="card stack" onSubmit={submit} noValidate>
      {error ? <div className="error-summary" role="alert">{error}</div> : null}
      {needFamily ? (
        <>
          <Field label="שם המשפחה" error={errs.familyName}>{(p) => <input {...p} type="text" autoComplete="family-name" value={f.familyName} onChange={(e) => set("familyName", e.target.value)} />}</Field>
          <Field label="שם איש הקשר" error={errs.contactName}>{(p) => <input {...p} type="text" autoComplete="name" value={f.contactName} onChange={(e) => set("contactName", e.target.value)} />}</Field>
          <Field label="טלפון" error={errs.contactPhone}>{(p) => <input {...p} type="tel" dir="ltr" autoComplete="tel" value={f.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} />}</Field>
          <label className="check"><input type="checkbox" checked={f.acceptTerms} onChange={(e) => set("acceptTerms", e.target.checked)} /><span>אני מאשר/ת את <a href="/terms" target="_blank">תנאי השימוש</a>{errs.acceptTerms ? <b className="err" style={{ color: "var(--danger)" }}>. {errs.acceptTerms}</b> : null}</span></label>
          <label className="check"><input type="checkbox" checked={f.acceptPrivacy} onChange={(e) => set("acceptPrivacy", e.target.checked)} /><span>אני מאשר/ת את <a href="/privacy" target="_blank">מדיניות הפרטיות</a>{errs.acceptPrivacy ? <b style={{ color: "var(--danger)" }}>. {errs.acceptPrivacy}</b> : null}</span></label>
          <label className="check"><input type="checkbox" checked={f.acceptMarketing} onChange={(e) => set("acceptMarketing", e.target.checked)} /><span>אשמח לקבל עדכונים (אופציונלי)</span></label>
        </>
      ) : (
        <>
          <Field label="שם הבר מצווה" error={errs.boyName}>{(p) => <input {...p} type="text" value={f.boyName} onChange={(e) => set("boyName", e.target.value)} />}</Field>
          <div className="grid cols-2">
            <Field label="מבוגרים" error={errs.adults}>{(p) => <input {...p} type="number" min={1} inputMode="numeric" value={f.adults} onChange={(e) => set("adults", e.target.value)} />}</Field>
            <Field label="ילדים" error={errs.children}>{(p) => <input {...p} type="number" min={0} inputMode="numeric" value={f.children} onChange={(e) => set("children", e.target.value)} />}</Field>
          </div>
          <Field label="מקום הטקס">{(p) => (
            <select {...p} value={f.location} onChange={(e) => set("location", e.target.value)}>
              <option value="undecided">טרם הוחלט</option><option value="kotel">רחבת הכותל המערבי</option><option value="ezratIsrael">עזרת ישראל, ללא הפרדה בין גברים לנשים</option>
            </select>)}</Field>
          <div className="grid cols-2">
            <Field label="תאריך (אופציונלי)" hint="ניתן לקיים עלייה לתורה בימי שני וחמישי ובראש חודש בלבד (בהם מוציאים ספר תורה)">{(p) => <input {...p} type="date" value={f.date} onChange={(e) => set("date", e.target.value)} />}</Field>
            <Field label="שעת הטקס (אופציונלי)" hint="בכותל ניתן לקיים טקס עד השעה 14:00, ובעזרת ישראל עד לשעת השקיעה">{(p) => <input {...p} type="time" value={f.time} onChange={(e) => set("time", e.target.value)} />}</Field>
          </div>
          <Field label="עיר יציאה (לאוטובוס)" hint="נדרש רק אם תרצו הסעה">{(p) => <input {...p} type="text" value={f.departureCity} onChange={(e) => set("departureCity", e.target.value)} />}</Field>
        </>
      )}
      <Btn type="submit" busy={busy}>שמירה והמשך</Btn>
    </form>
    </div>
  );
}
export default function Page() { return <AuthGate needFamily={false}><Suspense><Form /></Suspense></AuthGate>; }
