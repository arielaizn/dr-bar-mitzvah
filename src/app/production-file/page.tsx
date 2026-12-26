"use client";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { AuthGate } from "@/components/AuthGate";
import { Btn, Loading, Notice } from "@/components/ui";
import { dateHe, LOCATION_HE, minuteToTime, ORDER_STATUS_HE } from "@/lib/format";
import { ils } from "@/lib/format";

function Body() {
  const me = useQuery(api.families.me);
  const data = useQuery(api.planner.get, me?.eventId ? { eventId: me.eventId } : "skip");
  const orders = useQuery(api.orders.listMine);
  const rr = useQuery(api.restaurants.mine);
  if (me === undefined || (me?.eventId && data === undefined)) return <Loading />;
  if (!data) return <div className="card"><p>אין עדיין אירוע לתיק הפקה.</p></div>;
  const e = data.event;
  const missing: string[] = [];
  if (!e.dateLocal) missing.push("תאריך");
  if (e.ceremonyStartMinute === undefined) missing.push("שעת טקס");
  if (e.location === "undecided") missing.push("מקום הטקס");
  if (!data.plan.contacts.length) missing.push("אנשי קשר");
  const items = [...data.timeline].sort((a, b) => (a.offsetMinutes ?? 9999) - (b.offsetMinutes ?? 9999));
  return (
    <div className="stack">
      <div className="row between no-print"><h1>תיק הפקה</h1><Btn icon="print" onClick={() => window.print()}>הדפסת תיק הפקה</Btn></div>
      {missing.length ? <Notice>מידע חלקי. חסר: {missing.join(", ")}.</Notice> : null}
      <section className="card stack"><h2>האירוע</h2>
        <p>{e.boyName}, {e.dateLocal ? dateHe(e.dateLocal) : "תאריך טרם נבחר"}, {e.ceremonyStartMinute !== undefined ? <span className="ltr">{minuteToTime(e.ceremonyStartMinute)}</span> : "שעה טרם נבחרה"}, {LOCATION_HE[e.location]}</p>
        <p>{e.adults} מבוגרים, {e.children} ילדים</p>{e.specialNeeds ? <p>צרכים מיוחדים: {e.specialNeeds}</p> : null}</section>
      <section className="card stack"><h2>סדר יום</h2>
        {items.length ? <ol>{items.map((i) => <li key={i._id}>{i.title}{e.ceremonyStartMinute !== undefined && i.offsetMinutes !== undefined ? <>, <span className="ltr">{minuteToTime(((e.ceremonyStartMinute + i.offsetMinutes) % 1440 + 1440) % 1440)}</span></> : ", זמן להערכה"}{i.durationMinutes ? `, ${i.durationMinutes} דק׳` : ""}</li>)}</ol> : <p className="muted">טרם הוגדר.</p>}</section>
      <section className="card stack"><h2>שירותים שהוזמנו</h2>
        {orders && orders.length ? <ul>{orders.map((o) => <li key={o.id}>{ORDER_STATUS_HE[o.status]}, {ils(o.amountAgorot)}{o.paymentMode === "sandbox" ? " (sandbox)" : ""}</li>)}</ul> : <p className="muted">אין עדיין הזמנות.</p>}</section>
      <section className="card stack"><h2>מסעדות (בקשות)</h2>
        {rr && rr.length ? <ul>{rr.map((r) => <li key={r.id}>{r.restaurant}, {dateHe(r.dateLocal)}, {r.status}</li>)}</ul> : <p className="muted">אין בקשות.</p>}</section>
      <section className="card stack"><h2>ציוד ומשימות</h2>
        <ul>{data.tasks.map((t) => <li key={t._id}>{t.completedAt ? "הושלם: " : "פתוח: "}{t.title}</li>)}</ul></section>
      <section className="card stack"><h2>אנשי קשר</h2>
        {data.plan.contacts.length ? <ul>{data.plan.contacts.map((c) => <li key={c.name}>{c.name}, {c.role} {c.phone ? <span className="ltr">{c.phone}</span> : null}</li>)}</ul> : <p className="muted">טרם הוגדרו.</p>}</section>
    </div>
  );
}
export default function Page() { return <AuthGate><Body /></AuthGate>; }
