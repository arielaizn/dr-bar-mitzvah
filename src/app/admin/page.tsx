"use client";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAdminMutation, useAdminQuery } from "@/lib/admin";
import { Loading, Money, Notice } from "@/components/ui";

const STATUS: Record<string, string> = { awaitingPayment: "ממתינה לתשלום", confirmed: "מאושרת", paidNeedsReview: "תשלום לבדיקה", expired: "פגה", cancelled: "בוטלה", draft: "טיוטה" };
const OP: Record<string, string> = { "restaurant.update": "עדכון מסעדה", "restaurant.upsert": "עדכון מסעדה", "service.update": "עדכון שירות", "admin.bootstrap": "יצירת מנהל", "restaurantRequest.decide": "טיפול בבקשת מסעדה" };
const when = (t: number) => new Date(t).toLocaleString("he-IL", { dateStyle: "short", timeStyle: "short" });

export default function Page() {
  const o = useAdminQuery(api.admin.overview);
  const d = useAdminQuery(api.admin.dashboard);
  const info = useQuery(api.catalog.siteInfo);
  if (!o || !d) return <Loading />;
  const todo: [string, number, string][] = [
    ["פניות חדשות מהאתר", o.newLeads, "/admin/leads"], ["תשלומים לבדיקה", o.paidNeedsReview, "/admin/orders"], ["ניסיונות תשלום לא ברורים", o.unknownPayments, "/admin/orders"],
    ["בקשות שינוי פתוחות", o.openChanges, "/admin/requests"], ["בקשות הצעת מחיר", o.openQuotes, "/admin/requests"], ["בקשות מסעדה", o.openRestaurantRequests, "/admin/requests"],
  ];
  const open = todo.reduce((s, [, n]) => s + n, 0);
  return (
    <div className="stack">
      <section className="pagehead">
        <p className="eyebrow">ניהול</p>
        <h1>{open ? `${open} דברים מחכים לכם` : "הכול מטופל"}</h1>
      </section>
      {info && !info.checkoutOpen ? <Notice>ההזמנה המקוונת סגורה: {info.checkoutClosedReasons.length ? info.checkoutClosedReasons.join(", ") : "אין סיבה מוגדרת"}</Notice> : null}

      <div className="kpis">
        <div><b className="price"><Money agorot={d.confirmedRevenueAgorot} /></b><span>הכנסות מתשלומים אמיתיים{d.sandboxConfirmed ? ` (בנוסף ${d.sandboxConfirmed} הזמנות בדיקה, שלא נספרות)` : ""}</span></div>
        <div><b>{o.confirmed}</b><span>הזמנות מאושרות (מספר)</span></div>
        <div><b>{d.families}</b><span>משפחות רשומות</span></div>
        <div><b>{d.restaurantsPublished}/{d.restaurantsTotal}</b><span>מסעדות מפורסמות</span></div>
        <div><b>{d.servicesPublished}/{d.servicesTotal}</b><span>שירותים מפורסמים</span></div>
        <div><b>{d.servicesNeedConfig}</b><span>שירותים שחסרה להם הגדרה</span></div>
      </div>

      <div className="grid cols-2">
        <section className="stack" aria-labelledby="todo">
          <h2 id="todo">מחכה לטיפול</h2>
          <ul className="rest-list">
            {todo.map(([l, n, h]) => (
              <li key={l}><Link href={h} className="rest-row"><span>{l}</span><span className="rest-price"><b>{n}</b></span></Link></li>
            ))}
          </ul>
        </section>
        <section className="stack" aria-labelledby="ro">
          <h2 id="ro">הזמנות אחרונות</h2>
          {d.recentOrders.length === 0 ? <p className="muted">עדיין אין הזמנות.</p> : (
            <ul className="rest-list">
              {d.recentOrders.map((x) => (
                <li key={x.id}><Link href="/admin/orders" className="rest-row"><span>{x.family || "משפחה"}<br /><span className="muted">{STATUS[x.status] ?? x.status}, {when(x.at)}</span></span><span className="rest-price"><Money agorot={x.amountAgorot} /></span></Link></li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="stack" aria-labelledby="act">
        <h2 id="act">פעילות אחרונה</h2>
        {d.activity.length === 0 ? <p className="muted">אין פעילות.</p> : (
          <ul className="rest-list">
            {d.activity.map((a) => <li key={a.id} className="menu-row"><span>{OP[a.operation] ?? a.operation}</span><span className="muted">{when(a.at)}</span></li>)}
          </ul>
        )}
      </section>
    </div>
  );
}
