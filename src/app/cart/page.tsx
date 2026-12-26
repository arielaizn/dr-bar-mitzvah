"use client";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { GuestCheckout, PaymentAmounts } from "@/components/GuestCheckout";
import { Btn, Icon, LinkBtn, Loading, Money, Notice, PhotoAsset, useFlash } from "@/components/ui";
import { heError, heReason } from "@/lib/errors";
import { dateHe } from "@/lib/format";

const AV: Record<string, string> = {
  QUOTE_REQUIRED: "נדרש תיאום קצר לפני שאפשר להזמין את השירות.",
  MISSING_CONFIG: "נדרש תיאום קצר לפני שאפשר להזמין את השירות.",
  DURATION_MISSING: "נדרש תיאום קצר לפני שאפשר להזמין את השירות.",
  NO_APPROVED_CAPACITY: "נדרש תיאום קצר לפני שאפשר להזמין את השירות.",
  BOOKING_DISABLED: "השירות אינו פתוח להזמנה מקוונת.",
  BASE_SERVICE_NOT_BOOKABLE: "השירות הראשי אינו זמין להזמנה מקוונת.",
  BLOCKED_DATE: "התאריך חסום לשירות הזה.",
  NO_CAPACITY: "השירות אינו זמין במועד שבחרתם. אפשר לבחור מועד אחר או לשלוח בקשה לבדיקה.",
  MIN_TWO_MUSICIANS: "נדרשים לפחות שני נגנים.", MIN_30_PORTIONS: "המינימום להזמנה הוא 30 מנות.", VALIDATION: "בדקו את הכמויות.", ADDON_REQUIRES_BASE: "התוספת דורשת את השירות הראשי בסל.", EXCLUSIVE_OPTION: "יש לבחור אפשרות אחת.", UNKNOWN_SERVICE: "השירות אינו זמין.", RESTAURANT_NOT_CHECKOUT_ITEM: "מסעדות מוזמנות ישירות מול המסעדה.",
};

function Body() {
  const me = useQuery(api.families.me);
  const eventId = me?.eventId ?? null;
  const cart = useQuery(api.cart.get, eventId ? { eventId } : "skip");
  const remove = useMutation(api.cart.removeLine);
  const accept = useMutation(api.cart.acceptPrices);
  const { flash, node } = useFlash();
  if (me === undefined || (eventId && cart === undefined)) return <Loading />;
  if (!eventId || !cart) return <GuestCheckout />;
  const changed = cart.lines.some((l) => l.priceChanged);
  const blockers = cart.lines.filter((l) => !l.quote?.ok || !l.availability?.bookable || l.availability?.available === false);
  const scheduleBad = !cart.schedule.ok;
  const canCheckout = cart.lines.length > 0 && cart.allPriced && blockers.length === 0 && !scheduleBad && !changed && cart.rules.checkoutOpen;
  return (
    <div className="stack">
      <h1>סל</h1>
      {node}
      {cart.lines.length === 0 ? <div className="empty"><PhotoAsset id="kiddush-table" alt="שולחן ערוך, להמחשה" /><div className="stack"><h2>הסל ריק</h2><p className="muted">בחרו נגנים, צילום או ארוחת בוקר, והמחיר המלא יופיע כאן.</p><div><LinkBtn href="/services">לקטלוג השירותים</LinkBtn></div></div></div> : (
        <>
          {changed ? <Notice tone="bad" live>המחיר עודכן מאז שהוספתם את השירות. בדקו את הסיכום המעודכן לפני התשלום. <Btn variant="secondary" onClick={() => accept({ eventId }).catch((e) => flash({ tone: "bad", text: heError(e) }))}>אישור המחירים המעודכנים</Btn></Notice> : null}
          <ul className="stack" style={{ listStyle: "none", padding: 0 }}>
            {cart.lines.map((l) => (
              <li key={l.serviceSlug} className="card stack">
                <div className="row between">
                  <h2><Link href={`/services/${l.serviceSlug}`}>{l.quote?.title ?? l.serviceSlug}</Link></h2>
                  {l.quote?.ok ? <Money agorot={l.quote.totalAgorot ?? 0} /> : <span className="tag warn">לא ניתן לתמחר</span>}
                </div>
                {l.quote?.ok ? <ul className="muted" style={{ margin: 0 }}>{l.quote.breakdown.map((b) => <li key={b.label}>{b.label}</li>)}</ul> : null}
                {l.quote && !l.quote.ok ? <p className="err" style={{ color: "var(--danger)" }}>{l.quote.errors.map((c) => AV[c] ?? c).join(" ")}</p> : null}
                {l.availability && l.quote?.ok && (l.availability.reasons.length || l.availability.available === false) ? <Notice>{[...new Set(l.availability.reasons.map((r) => AV[r] ?? r))].join(" ")}</Notice> : null}
                {l.availability?.available === true ? <span className="tag ok">זמין במועד שנבחר</span> : null}
                <div><Btn variant="ghost" icon="delete" onClick={() => remove({ eventId, serviceSlug: l.serviceSlug }).catch((e) => flash({ tone: "bad", text: heError(e) }))}>הסרה מהסל</Btn></div>
              </li>
            ))}
          </ul>
          <section className="card stack" aria-labelledby="sum">
            <h2 id="sum">סיכום</h2>
            <PaymentAmounts totalAgorot={cart.totalAgorot} />
            {scheduleBad ? <Notice>{cart.schedule.dateReasons.concat(cart.schedule.timeReasons).map(heReason).join(" ")} <Link className="btn secondary sm" href="/planner/details">לעדכון התאריך</Link></Notice> : <p>האירוע: {dateHe(cart.schedule.startUtc ? undefined : undefined) || ""}{cart.schedule.hebrewDate ? `, ${cart.schedule.hebrewDate}` : ""}</p>}
            {!cart.rules.checkoutOpen ? <Notice>ההזמנה המקוונת עדיין אינה פתוחה. אפשר להמשיך לתכנן ולשלוח בקשות הצעה.</Notice> : null}
            {cart.rules.demoFields.length ? <Notice>במצב sandbox חלק מכללי הזמינות הם ערכי הדגמה ({cart.rules.demoFields.join(", ")}), לא מדיניות מאושרת.</Notice> : null}
            <div className="row"><LinkBtn href="/checkout" icon="payment">{canCheckout ? "מעבר לתשלום" : "מעבר לסיכום הזמנה"}</LinkBtn><LinkBtn href="/services" variant="ghost">הוספת שירותים</LinkBtn></div>
          </section>
        </>
      )}
    </div>
  );
}
export default function Page() { return <Body />; }
