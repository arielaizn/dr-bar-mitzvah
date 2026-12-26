"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useAction, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { DEPOSIT_PERCENT, MORNING_PAYMENT_LINK, splitPayment } from "@convex/lib/deposit";
import { priceCart } from "@convex/lib/pricing";
import { heCode, heError } from "@/lib/errors";
import { ils } from "@/lib/format";
import { EMPTY_DRAFT, loadDraft, STATIC_ITEMS } from "@/lib/portal";
import { Btn, Field, Loading, Money, Notice } from "./ui";
import { MyDayStrip } from "./MyDay";

export function PaymentAmounts({ totalAgorot }: { totalAgorot: number }) {
  const { depositAgorot, balanceAgorot } = splitPayment(totalAgorot);
  return (
    <div className="stack">
      <div className="row between"><b>סך ההזמנה</b><Money agorot={totalAgorot} /></div>
      <div className="row between"><b>מקדמה ({DEPOSIT_PERCENT}%)</b><Money agorot={depositAgorot} /></div>
      <div className="row between"><span>יתרה לתשלום ביום האירוע לנציגנו בכותל</span><Money agorot={balanceAgorot} /></div>
    </div>
  );
}

export function GuestCheckout({ review = false }: { review?: boolean }) {
  const services = useQuery(api.catalog.listPublished, {});
  const automaticPayment = useQuery(api.guestCheckout.automaticPayment, review ? {} : "skip");
  const startPayment = useAction(api.guestCheckout.start);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [loaded, setLoaded] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [manualTotal, setManualTotal] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => { setDraft(loadDraft()); setLoaded(true); }, []);
  if (!loaded || services === undefined || (review && automaticPayment === undefined)) return <Loading />;

  const lines = draft.added.filter((key) => key.startsWith("svc:")).map((key) => ({
    serviceSlug: key.slice(4),
    selections: draft.sel[key.slice(4)] ?? {},
  }));
  const quote = priceCart(new Map(services.map((service) => [service.slug, service])), lines, { approvedCentralCities: [] });
  const extras = STATIC_ITEMS.filter((item) => draft.added.includes(item.key) && item.cost === "quote");
  const total = quote.totalAgorot;
  const ready = quote.allPriced && total > 0 && extras.length === 0;
  const { depositAgorot } = splitPayment(total);

  async function pay(event: FormEvent) {
    event.preventDefault();
    if (!ready || !accepted || busy) return;
    setBusy(true);
    setError("");
    setManualTotal(null);
    try {
      const payment = await startPayment({ lines, expectedTotalAgorot: total, client: automaticPayment ? { name, email } : undefined });
      if (payment) window.location.assign(payment.url);
      else setManualTotal(total);
    } catch (err) {
      setError(heError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack" style={{ maxWidth: 760 }}>
      <h1>סיכום ההזמנה</h1>
      <MyDayStrip />
      {lines.length === 0 && extras.length === 0 ? <Notice>עדיין לא נבחרו שירותים בתשלום.</Notice> : (
        <section className="card stack" aria-labelledby="checkout-items">
          <h2 id="checkout-items">השירותים שבחרתם</h2>
          <ul className="checkout-items">
            {quote.lines.map((line) => (
              <li key={line.serviceSlug}>
                <div className="row between">
                  <span>{line.ok ? line.title : services.find((s) => s.slug === line.serviceSlug)?.title ?? "שירות שאינו זמין"}</span>
                  {line.ok ? <Money agorot={line.totalAgorot ?? 0} /> : <span className="muted">{heCode(line.errors[0])}</span>}
                </div>
                {line.breakdown.length > 0 ? <small className="muted">{line.breakdown.map((item) => item.label).join(" · ")}</small> : null}
              </li>
            ))}
            {extras.map((extra) => <li className="row between" key={extra.key}><span>{extra.title}</span><span className="muted">לפי הצעת מחיר</span></li>)}
          </ul>
          {ready ? <PaymentAmounts totalAgorot={total} /> : (
            <div className="row between"><strong>סך הפריטים שתומחרו</strong><Money agorot={total} /></div>
          )}
        </section>
      )}
      {ready && review ? (
        <form className="card stack" onSubmit={pay}>
          <h2>תשלום מקדמה</h2>
          <p>אחרי אישור זמינות מהצוות אפשר לשלם באשראי או בביט דרך Morning.</p>
          {automaticPayment ? (
            <>
              <Field label="שם למשלם/ת">{(props) => <input {...props} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" maxLength={100} required />}</Field>
              <Field label="אימייל לקבלה">{(props) => <input {...props} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" maxLength={200} required />}</Field>
            </>
          ) : null}
          <label className="check"><input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} /><span>קיבלתי אישור זמינות מהצוות וקראתי את <Link href="/terms" target="_blank">תנאי ההזמנה</Link>.</span></label>
          {error ? <Notice tone="bad" live>{error}</Notice> : null}
          {manualTotal === total && accepted ? (
            <div className="stack">
              <p>בקישור התשלום הזינו את סכום המקדמה <strong>{ils(depositAgorot)}</strong>.</p>
              <a className="btn primary" href={MORNING_PAYMENT_LINK} target="_blank" rel="noopener noreferrer">פתיחת קישור התשלום באשראי או בביט</a>
            </div>
          ) : <Btn type="submit" busy={busy} disabled={!accepted} icon="payment">מעבר לתשלום המקדמה</Btn>}
        </form>
      ) : ready ? <Link className="btn primary" href="/checkout/plan">לתשלום מקדמה</Link> : null}
      <div><Link className="btn secondary" href="/planner#summary">לתוכנית ולבדיקת זמינות</Link></div>
    </div>
  );
}
