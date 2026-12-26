"use client";
import { use, useState, type FormEvent } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { AuthGate } from "@/components/AuthGate";
import { Btn, Field, Loading, Money, Notice, useFlash } from "@/components/ui";
import { errorCode, heError } from "@/lib/errors";
import { dateHe, LOCATION_HE, minuteToTime, ORDER_STATUS_HE } from "@/lib/format";

const CH: Record<string, string> = { cancel: "ביטול", postpone: "דחייה", forceMajeure: "כוח עליון" };
const CHS: Record<string, string> = { open: "נקלטה", inReview: "בבדיקה", approved: "אושרה", declined: "נדחתה" };

function Body({ id }: { id: string }) {
  const order = useQuery(api.orders.getMine, { orderId: id as Id<"orders"> });
  const request = useMutation(api.orders.requestChange);
  const { flash, node } = useFlash();
  const [type, setType] = useState<"cancel" | "postpone" | "forceMajeure">("cancel");
  const [reason, setReason] = useState("");
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  if (order === undefined) return <Loading />;
  if (order === null) return null;
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!reason.trim()) { flash({ tone: "bad", text: "כתבו את סיבת הבקשה." }); return; }
    setBusy(true);
    try { await request({ orderId: id as Id<"orders">, type, reason, proposedDate: type === "postpone" && date ? date : undefined }); setReason(""); flash({ tone: "ok", text: "הבקשה נקלטה ותיבדק. לא מתבצע החזר או שינוי אוטומטי." }); } catch (err) { flash({ tone: "bad", text: heError(err) }); } finally { setBusy(false); }
  }
  return (
    <div className="stack" style={{ maxWidth: 800 }}>
      <Link className="btn secondary sm" href="/orders">חזרה להזמנות</Link>
      <h1>הזמנה, {ORDER_STATUS_HE[order.status]}</h1>
      {order.paymentMode === "sandbox" ? <Notice>הזמנת sandbox לבדיקות. לא הזמנה אמיתית.</Notice> : null}
      <section className="card stack">
        <h2>האירוע</h2>
        <p>{order.event.boyName}, {dateHe(order.event.dateLocal)}, {minuteToTime(order.event.ceremonyStartMinute)}, {LOCATION_HE[order.event.location]}</p>
      </section>
      <section className="card stack">
        <h2>פריטים</h2>
        {order.items.map((i) => (
          <div key={i.title} className="stack"><div className="row between"><b>{i.title}</b><Money agorot={i.totalAgorot} /></div>
            <ul className="muted" style={{ margin: 0 }}>{i.breakdown.map((b) => <li key={b.label}>{b.label}</li>)}{i.included.map((x) => <li key={x}>{x}</li>)}</ul></div>
        ))}
        <div className="row between"><b>סה״כ</b><Money agorot={order.amountAgorot} /></div>
      </section>
      {order.status === "awaitingPayment" || order.status === "paymentFailed" ? <Notice>ההזמנה ממתינה לאימות תשלום. <Link href={`/checkout/return?order=${id}`}>למצב התשלום</Link></Notice> : null}
      {order.changeRequests.length ? (
        <section className="card stack"><h2>בקשות שינוי</h2>
          {order.changeRequests.map((c) => <p key={c.id}>{CH[c.type]}, {CHS[c.status]}{c.decisionNote ? `, ${c.decisionNote}` : ""}</p>)}</section>
      ) : null}
      {order.status === "confirmed" || order.status === "paidNeedsReview" ? (
        <form className="card stack" onSubmit={submit} noValidate>
          <h2>בקשת שינוי</h2>
          <p className="muted">זוהי בקשה בלבד. ההחלטה, וכל החזר, נבדקים ידנית לפי המדיניות המאושרת.</p>
          {node}
          <Field label="סוג הבקשה">{(p) => <select {...p} value={type} onChange={(e) => setType(e.target.value as typeof type)}><option value="cancel">בקשת ביטול</option><option value="postpone">בקשת דחייה</option><option value="forceMajeure">כוח עליון</option></select>}</Field>
          {type === "postpone" ? <Field label="תאריך מוצע">{(p) => <input {...p} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field> : null}
          <Field label="סיבה">{(p) => <textarea {...p} value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
          <div><Btn type="submit" variant="secondary" busy={busy}>שליחת בקשה</Btn></div>
        </form>
      ) : null}
    </div>
  );
}
export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <AuthGate><Body id={id} /></AuthGate>;
}
