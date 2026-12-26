"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { useRouter } from "next/navigation";
import { api } from "@convex/_generated/api";
import { Btn, Loading, Money, Notice, useFlash } from "./ui";
import { priceLine } from "@convex/lib/pricing";
import { defaultSelections } from "@/lib/pricing-display";
import { SelectionControls } from "./SelectionControls";
import { heCode, heError } from "@/lib/errors";
import { initialSelections, loadDraft, saveDraft } from "@/lib/portal";

type Svc = NonNullable<ReturnType<typeof useQuery<typeof api.catalog.getBySlug>>>;

export function ServicePicker({ svc }: { svc: Svc }) {
  const me = useQuery(api.families.me);
  const setLine = useMutation(api.cart.setLine);
  const requestQuote = useMutation(api.cart.requestQuote);
  const router = useRouter();
  const { flash, node } = useFlash();
  const p = svc.pricing as { model: string; [k: string]: unknown };
  const [sel, setSel] = useState<Record<string, number>>(() => defaultSelections(p));
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState("");
  const [fieldErr, setFieldErr] = useState<string | null>(null);
  const eventId = me?.eventId ?? null;
  const ev = useQuery(api.events.getMine, eventId ? { eventId } : "skip");
  const guests = ev ? ev.adults + ev.children : null;
  // כמות ברירת המחדל לארוחה ולאטרקציה היא מספר האורחים שנשמר באירוע
  useEffect(() => {
    if (guests === null) return;
    if (p.model === "perPersonPlusOnce") setSel({ portions: Math.max(guests, p.minQuantity as number) });
    else if (p.model === "perPerson") setSel({ people: Math.max(guests, (p.minQuantity as number | undefined) ?? 1) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guests, p.model]);
  // אורח: השירות נכנס לאותה תוכנית של התכנון העצמאי, בלי הרשמה
  const [inPlan, setInPlan] = useState(false);
  const [baseSelected, setBaseSelected] = useState(false);
  // טוענים את מה שכבר נבחר בתוכנית, כדי שהדף יציג את אותה אפשרות ואותו סכום. פתיחת הדף לא משנה את התוכנית.
  useEffect(() => {
    const d = loadDraft();
    const on = d.added.includes(`svc:${svc.slug}`);
    setInPlan(on);
    setBaseSelected(p.model === "addonOnce" && d.added.includes(`svc:${p.requires}`));
    const saved = d.sel[svc.slug];
    if (on && saved && Object.values(saved).some((v) => v > 0)) setSel(saved);
    else if (me === null && !Object.values(defaultSelections(p)).some((v) => v > 0)) setSel(initialSelections(p, /^\d+$/.test(d.guests) ? Number(d.guests) : null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [svc.slug, me === null]);
  const quote = priceLine({ slug: svc.slug, title: svc.title, pricing: svc.pricing, priceVersion: svc.priceVersion }, svc.slug, sel, new Set([svc.slug, ...(baseSelected ? [p.requires as string] : [])]), { approvedCentralCities: [] });
  const total = quote.ok && (quote.totalAgorot ?? 0) > 0 ? <span className="pick-total" aria-live="polite"><small>סה״כ לבחירה</small><Money agorot={quote.totalAgorot ?? 0} /></span> : null;
  function addToPlan() {
    const d = loadDraft();
    const key = `svc:${svc.slug}`;
    saveDraft({ ...d, added: d.added.includes(key) ? d.added : [...d.added, key], sel: { ...d.sel, [svc.slug]: Object.values(sel).some((v) => v > 0) ? sel : initialSelections(p, /^\d+$/.test(d.guests) ? Number(d.guests) : null) } });
    setInPlan(true);
    router.push("/planner#summary");
  }
  if (me === undefined) return <Loading />;

  async function add() {
    if (!eventId) return;
    setBusy(true); setFieldErr(null);
    try {
      const r = await setLine({ eventId, serviceSlug: svc.slug, selections: sel });
      if (!r.ok) { setFieldErr(r.errors.map((c) => heCode(c)).join(" ")); flash({ tone: "bad", text: "השירות נשמר בסל עם הערה. בדקו את הפרטים." }); }
      router.push("/cart");
    } catch (e) { flash({ tone: "bad", text: heError(e) }); } finally { setBusy(false); }
  }
  return (
    <div className="card stack">
      <h2>בחירת אפשרויות</h2>
      <SelectionControls p={p} sel={sel} setSel={setSel} />
      {fieldErr ? <div className="error-summary" role="alert">{fieldErr}</div> : null}
      {node}
      {!me ? (
        <div className="stack">
          <div className="row">{total}<Btn onClick={addToPlan} disabled={p.model === "addonOnce" && !baseSelected} icon="cart">{inPlan ? "עדכון בתוכנית" : "הוספה לתוכנית"}</Btn><span className="muted">בלי הרשמה. אפשר לשנות ולהסיר בכל רגע.</span></div>
          {inPlan ? <Notice tone="ok">השירות בתוכנית שלכם. <Link href="/planner#summary">לתוכנית ולעלות</Link></Notice> : null}
          {p.model === "addonOnce" && !baseSelected ? <Link href={`/services/${p.requires}`}>בחרו קודם חבילת צילום</Link> : null}
        </div>
      ) : !eventId ? <Notice>צריך קודם <Link href="/onboarding">לפתוח אירוע</Link>.</Notice> : (
        <div className="row">{total}<Btn busy={busy} onClick={add} icon="cart">הוספה לסל</Btn><span className="muted">המחיר הסופי מחושב בשרת ומוצג בסל.</span>{svc.quoteOnly ? <span className="muted">ייתכן שנתאם איתכם פרטים לפני התשלום.</span> : null}</div>
      )}
    </div>
  );
}
