"use client";
import { useState } from "react";
import { api } from "@convex/_generated/api";
import { useAdminQuery } from "@/lib/admin";
import { Loading } from "@/components/ui";
import { ils } from "@/lib/format";

const PAGE_HE: Record<string, string> = {
  "/": "דף הבית", "/planner": "פורטל התכנון", "/packages": "חבילות", "/production": "הפקה אישית", "/about": "אודות", "/academy": "הקורס",
  "/services": "שירותים", "/restaurants": "מסעדות", "/sign-up": "הרשמה", "/sign-in": "כניסה", "/cart": "סל", "/checkout": "תשלום", "/dashboard": "לוח המשפחה", other: "עמודים אחרים",
};
const dm = (day: string) => `${Number(day.slice(8))}.${Number(day.slice(5, 7))}`;
const n = (x: number) => x.toLocaleString("he-IL");
// אחוז מוצג רק כשיש לו משמעות: ספירת הביקורים התחילה מאוחר יותר מהנתונים האחרים, ולכן ייתכנו יותר פניות מביקורים
const pct = (a: number, b: number) => (b > 0 && a <= b ? `${((a / b) * 100).toFixed(1)}%` : "אין מספיק נתונים");

/** עמודות לפי יום, סדרה אחת. ריחוף או מיקוד על עמודה מציגים את היום והערך בשורה שמעל התרשים. */
function DayBars({ title, data, unit }: { title: string; data: { day: string; value: number }[]; unit: string }) {
  const [at, setAt] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((s, d) => s + d.value, 0);
  const cur = at !== null ? data[at] : null;
  return (
    <section className="card stack chart">
      <div className="row between">
        <h2>{title}</h2>
        <button type="button" className="btn ghost" aria-pressed={table} onClick={() => setTable((t) => !t)}>{table ? "תרשים" : "טבלה"}</button>
      </div>
      <p className="chart-read" aria-live="polite">{cur ? <><b>{n(cur.value)}</b> {unit} ב־{dm(cur.day)}</> : <><b>{n(total)}</b> {unit} בתקופה · שיא יומי {n(max === 1 && total === 0 ? 0 : max)}</>}</p>
      {table ? (
        <div className="table-wrap"><table className="t"><thead><tr><th>יום</th><th>{unit}</th></tr></thead><tbody>{data.map((d) => <tr key={d.day}><td>{dm(d.day)}</td><td>{n(d.value)}</td></tr>)}</tbody></table></div>
      ) : (
        <>
          <div className="bars" role="img" aria-label={`${title}: ${n(total)} ${unit} בתקופה`} onMouseLeave={() => setAt(null)}>
            {data.map((d, i) => (
              <button key={d.day} type="button" className="bar" data-on={at === i} aria-label={`${dm(d.day)}: ${n(d.value)} ${unit}`} onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)}>
                <span style={{ height: `${d.value === 0 ? 0 : Math.max(2, (d.value / max) * 100)}%` }} />
              </button>
            ))}
          </div>
          <div className="bars-axis" aria-hidden><span>{dm(data[0].day)}</span><span>{dm(data[Math.floor(data.length / 2)].day)}</span><span>{dm(data[data.length - 1].day)}</span></div>
        </>
      )}
    </section>
  );
}

function Rank({ title, rows, empty }: { title: string; rows: { label: string; value: number }[]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="card stack">
      <h2>{title}</h2>
      {rows.length === 0 ? <p className="muted">{empty}</p> : (
        <ul className="rank">
          {rows.map((r) => (
            <li key={r.label}>
              <span className="rank-label">{r.label}</span>
              <span className="rank-bar" aria-hidden><i style={{ width: `${(r.value / max) * 100}%` }} /></span>
              <b>{n(r.value)}</b>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Page() {
  const [days, setDays] = useState(30);
  const a = useAdminQuery(api.analytics.adminGet, { days });
  return (
    <div className="stack">
      <div className="row between">
        <h1>אנליטיקות</h1>
        <div className="chips" role="group" aria-label="טווח זמן">
          {[7, 30, 90].map((d) => <button key={d} type="button" className="chip" aria-pressed={days === d} onClick={() => setDays(d)}>{d} ימים</button>)}
        </div>
      </div>
      {!a ? <Loading /> : (
        <>
          <div className="kpis">
            <div><b>{n(a.totals.sessions)}</b><span>ביקורים</span></div>
            <div><b>{n(a.totals.views)}</b><span>צפיות בעמודים</span></div>
            <div><b>{n(a.totals.leads)}</b><span>פניות מהאתר ({a.totals.newLeads} ממתינות)</span></div>
            <div><b>{n(a.totals.signups)}</b><span>משפחות שנרשמו</span></div>
            <div><b>{n(a.totals.confirmedOrders)}</b><span>הזמנות מאושרות</span></div>
            <div><b className="price">{ils(a.totals.revenueAgorot)}</b><span>הכנסות מהזמנות מאושרות</span></div>
          </div>

          <section className="card stack">
            <h2>מהביקור ועד ההזמנה</h2>
            <table className="t">
              <thead><tr><th>שלב</th><th>כמות</th><th>מתוך הביקורים</th></tr></thead>
              <tbody>
                <tr><td>ביקורים באתר</td><td>{n(a.totals.sessions)}</td><td></td></tr>
                <tr><td>פניות לחבילה או להפקה אישית</td><td>{n(a.totals.leads)}</td><td>{pct(a.totals.leads, a.totals.sessions)}</td></tr>
                <tr><td>הרשמות (שמירת תוכנית או קורס)</td><td>{n(a.totals.signups)}</td><td>{pct(a.totals.signups, a.totals.sessions)}</td></tr>
                <tr><td>סלים עם שירותים שעודכנו בתקופה</td><td>{n(a.totals.cartsWithItems)}</td><td>{pct(a.totals.cartsWithItems, a.totals.sessions)}</td></tr>
                <tr><td>בקשות זמינות למסעדות</td><td>{n(a.totals.restaurantRequests)}</td><td>{pct(a.totals.restaurantRequests, a.totals.sessions)}</td></tr>
                <tr><td>הזמנות מאושרות</td><td>{n(a.totals.confirmedOrders)}</td><td>{pct(a.totals.confirmedOrders, a.totals.sessions)}</td></tr>
              </tbody>
            </table>
          </section>

          <div className="grid cols-2">
            <DayBars title="ביקורים לפי יום" unit="ביקורים" data={a.series.map((d) => ({ day: d.day, value: d.sessions }))} />
            <DayBars title="צפיות בעמודים לפי יום" unit="צפיות" data={a.series.map((d) => ({ day: d.day, value: d.views }))} />
            <DayBars title="פניות לפי יום" unit="פניות" data={a.series.map((d) => ({ day: d.day, value: d.leads }))} />
            <DayBars title="הרשמות לפי יום" unit="הרשמות" data={a.series.map((d) => ({ day: d.day, value: d.signups }))} />
          </div>

          <div className="grid cols-2">
            <Rank title="העמודים הנצפים ביותר" rows={a.topPages.map((r) => ({ ...r, label: PAGE_HE[r.label] ?? r.label }))} empty="עוד לא נרשמו צפיות בתקופה." />
            <Rank title="פניות לפי מסלול" rows={a.leadKinds} empty="אין פניות בתקופה." />
            <Rank title="שירותים בסלים של משפחות" rows={a.servicesInCarts} empty="אין שירותים בסלים." />
            <Rank title="בקשות זמינות לפי מסעדה" rows={a.restaurants} empty="אין בקשות בתקופה." />
          </div>
          {a.totals.sandboxOrders ? <p className="muted">בתקופה יש {a.totals.sandboxOrders} הזמנות של סביבת הבדיקה. הן לא נספרות כהזמנות מאושרות ולא נכנסות להכנסות.</p> : null}
          <p className="muted">ביקור נספר פעם אחת לכל לשונית דפדפן. הספירה אנונימית: נשמר רק העמוד והיום, בלי פרטים מזהים ובלי עוגיות. הספירה החלה ביום שבו הותקן אזור הניהול החדש.</p>
        </>
      )}
    </div>
  );
}
