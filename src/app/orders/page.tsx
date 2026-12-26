"use client";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { AuthGate } from "@/components/AuthGate";
import { Loading, Money } from "@/components/ui";
import { dateHe, ORDER_STATUS_HE } from "@/lib/format";

function Body() {
  const orders = useQuery(api.orders.listMine);
  if (orders === undefined) return <Loading />;
  return (
    <div className="stack">
      <h1>הזמנות</h1>
      {orders.length === 0 ? <div className="card"><p>אין עדיין הזמנות.</p><Link className="btn secondary sm" href="/services">לקטלוג השירותים</Link></div> : (
        <ul className="stack" style={{ listStyle: "none", padding: 0 }}>
          {orders.map((o) => (
            <li key={o.id} className="card row between">
              <div><Link href={`/orders/${o.id}`}>הזמנה לתאריך {dateHe(o.dateLocal)}</Link><div className="muted">{new Date(o.createdAt).toLocaleDateString("he-IL")} {o.paymentMode === "sandbox" ? "· sandbox" : ""}</div></div>
              <div className="row"><span className={`tag ${o.status === "confirmed" ? "ok" : o.status === "paymentFailed" || o.status === "cancelled" || o.status === "expired" ? "bad" : "warn"}`}>{ORDER_STATUS_HE[o.status]}</span><Money agorot={o.amountAgorot} /></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
export default function Page() { return <AuthGate><Body /></AuthGate>; }
