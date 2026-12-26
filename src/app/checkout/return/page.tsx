"use client";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { AuthGate } from "@/components/AuthGate";
import { Loading, Notice } from "@/components/ui";

/** Never trusts the URL: it only shows the server-verified order status, which updates live. */
function Body() {
  const id = useSearchParams().get("order");
  const st = useQuery(api.checkout.status, id ? { orderId: id as Id<"orders"> } : "skip");
  if (!id) return <div className="card"><h1>חזרה מהתשלום</h1><p>לא נמצאה הזמנה.</p></div>;
  if (st === undefined) return <Loading label="בודקים את מצב ההזמנה…" />;
  return (
    <div className="stack" style={{ maxWidth: 640 }} aria-live="polite">
      <h1>מצב ההזמנה</h1>
      {st.status === "confirmed" ? <Notice tone="ok" live>ההזמנה אושרה לאחר אימות התשלום.</Notice>
        : st.status === "awaitingPayment" ? <Notice live>אנחנו בודקים את התשלום מול הספק. ההזמנה תאושר לאחר קבלת האימות. אפשר להשאיר את הדף פתוח. הוא מתעדכן לבד.</Notice>
        : st.status === "paymentFailed" ? <Notice tone="bad" live>התשלום לא הצליח. השריון עדיין תקף עד {new Date(st.holdExpiresAt).toLocaleTimeString("he-IL")}; אפשר <Link href="/checkout">לנסות שוב</Link>.</Notice>
        : st.status === "paidNeedsReview" ? <Notice live>התשלום התקבל. אנחנו בודקים מחדש את זמינות השירותים ונעדכן אתכם לגבי אישור ההזמנה.</Notice>
        : st.status === "expired" ? <Notice tone="bad" live>השריון פג. <Link className="btn secondary sm" href="/cart">חזרה לסל</Link></Notice>
        : <Notice live>ההזמנה בוטלה.</Notice>}
      <div className="row"><Link className="btn secondary sm" href={`/orders/${id}`}>לפרטי ההזמנה</Link><Link className="btn secondary sm" href="/dashboard">ללוח המשפחה</Link></div>
    </div>
  );
}
export default function Page() { return <AuthGate><Suspense><Body /></Suspense></AuthGate>; }
