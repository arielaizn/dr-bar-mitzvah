"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { GuestCheckout } from "@/components/GuestCheckout";
import { Btn, Icon, Loading, Money, Notice } from "@/components/ui";
import { errorCode, heError, heReason } from "@/lib/errors";

function Body() {
  const me = useQuery(api.families.me);
  const eventId = me?.eventId ?? null;
  const cart = useQuery(api.cart.get, eventId ? { eventId } : "skip");
  const reserve = useMutation(api.checkout.reserve);
  const start = useAction(api.checkout.startPayment);
  const router = useRouter();
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // Idempotency keys are generated once per page visit and reused on retry.
  const checkoutKey = useRef<string>("");
  const attemptKey = useRef<string>("");
  useEffect(() => { checkoutKey.current = `co_${crypto.randomUUID()}`; attemptKey.current = `at_${crypto.randomUUID()}`; }, []);

  if (me === undefined || (eventId && cart === undefined)) return <Loading />;
  if (!eventId || !cart || cart.lines.length === 0) return <GuestCheckout review />;
  const blocked = cart.lines.filter((l) => !l.quote?.ok || !l.availability?.bookable || l.availability?.available === false);
  const changed = cart.lines.some((l) => l.priceChanged);
  const ready = cart.allPriced && blocked.length === 0 && cart.schedule.ok && !changed && cart.rules.checkoutOpen;

  async function pay() {
    if (!eventId || !cart) return;
    setBusy(true); setErr(null);
    try {
      const r = await reserve({ eventId, cartRevision: cart.revision, quoteVersion: cart.versionKey, expectedTotalAgorot: cart.totalAgorot, checkoutKey: checkoutKey.current, acceptTerms: terms });
      const s = await start({ orderId: r.orderId, attemptKey: attemptKey.current });
      window.location.assign(s.redirectUrl);
    } catch (e) {
      setErr(heError(e));
      if (errorCode(e) === "PRICE_CHANGED" || errorCode(e) === "AVAILABILITY_CHANGED") { checkoutKey.current = `co_${crypto.randomUUID()}`; }
      setBusy(false);
    }
  }
  return (
    <div className="stack" style={{ maxWidth: 760 }}>
      <h1>הזמנה ותשלום</h1>
      {cart.rules.mode === "sandbox" ? <Notice><b>sandbox:</b> התשלום כאן הוא סימולציה לבדיקות בלבד. לא יתבצע חיוב אמיתי.</Notice> : null}
      <section className="card stack" aria-labelledby="items">
        <h2 id="items">פריטים</h2>
        <ul className="stack" style={{ listStyle: "none", padding: 0 }}>
          {cart.lines.map((l) => <li key={l.serviceSlug} className="row between"><span>{l.quote?.title}</span>{l.quote?.ok ? <Money agorot={l.quote.totalAgorot ?? 0} /> : <span className="tag warn">לא זמין להזמנה</span>}</li>)}
        </ul>
        <div className="row between"><b>סה״כ כולל מע״מ</b><Money agorot={cart.totalAgorot} /></div>
        <p className="muted">שריון הזמינות ייווצר בלחיצה על ״מעבר לתשלום״ ויישמר {cart.rules.holdMinutes ?? ","} דקות. ההזמנה מאושרת רק לאחר שהתשלום אומת מול הספק.</p>
      </section>
      {!ready ? (
        <Notice tone="bad" live>
          {!cart.rules.checkoutOpen ? "ההזמנה המקוונת עדיין אינה פתוחה." : changed ? "המחיר עודכן מאז שהוספתם את השירות. בדקו את הסיכום המעודכן בסל." : !cart.schedule.ok ? [...cart.schedule.dateReasons, ...cart.schedule.timeReasons].map(heReason).join(" ") : "יש שירותים בסל שדורשים תיאום לפני הזמנה. חזרו לסל."}{" "}
          <Link className="btn secondary sm" href="/cart">חזרה לסל</Link>
        </Notice>
      ) : null}
      <label className="check"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} disabled={!ready} /><span>קראתי ואני מאשר/ת את <Link href="/terms" target="_blank">תנאי ההזמנה</Link></span></label>
      {err ? <div className="error-summary" role="alert">{err}</div> : null}
      <div className="row"><Btn busy={busy} disabled={!ready || !terms} icon="payment" onClick={pay}>מעבר לתשלום</Btn><Link className="btn secondary sm" href="/cart">חזרה לסל</Link></div>
      <button hidden onClick={() => router.refresh()} />
    </div>
  );
}
export default function Page() { return <Body />; }
