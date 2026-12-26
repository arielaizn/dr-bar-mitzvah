"use client";
import { useState } from "react";
import { api } from "@convex/_generated/api";
import { useAdminQuery } from "@/lib/admin";
import { Loading, Money } from "@/components/ui";
import { dateHe, LOCATION_HE } from "@/lib/format";

export default function Page() {
  const rows = useAdminQuery(api.admin.families);
  const [q, setQ] = useState("");
  if (!rows) return <Loading />;
  const t = q.trim();
  const shown = t ? rows.filter((f) => [f.name, f.contactName, f.contactPhone, f.contactEmail, f.event?.boyName ?? ""].some((x) => x.includes(t))) : rows;
  return (
    <div className="stack">
      <h1>משפחות</h1>
      <p className="muted">{rows.length} משפחות רשומות. לכל משפחה: איש קשר, האירוע, מה שבסל וההזמנות.</p>
      <div style={{ maxWidth: 420 }}><input type="text" aria-label="חיפוש לפי שם, טלפון או אימייל" placeholder="חיפוש לפי שם, טלפון או אימייל" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {shown.length === 0 ? <div className="card"><p className="muted">לא נמצאו משפחות.</p></div> : (
        <div className="table-wrap card">
          <table className="t">
            <thead><tr><th>משפחה</th><th>איש קשר</th><th>האירוע</th><th>בסל</th><th>הזמנות</th><th>נרשמו</th></tr></thead>
            <tbody>
              {shown.map((f) => (
                <tr key={f.id}>
                  <td><b>{f.name}</b></td>
                  <td>{f.contactName}<br /><a className="ltr" href={`tel:${f.contactPhone}`}>{f.contactPhone}</a><br /><a className="ltr" href={`mailto:${f.contactEmail}`}>{f.contactEmail}</a></td>
                  <td>{f.event ? <>{f.event.boyName}<br />{f.event.dateLocal ? dateHe(f.event.dateLocal) : "תאריך טרם נבחר"}<br />{LOCATION_HE[f.event.location]} · {f.event.guests} אורחים</> : <span className="muted">עוד לא נפתח אירוע</span>}</td>
                  <td>{f.cartLines ? <>{f.cartLines} שירותים<br /><Money agorot={f.cartAgorot} /></> : "ריק"}</td>
                  <td>{f.orders ? `${f.confirmedOrders} מאושרות מתוך ${f.orders}` : "אין"}</td>
                  <td>{new Date(f.createdAt).toLocaleDateString("he-IL")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
