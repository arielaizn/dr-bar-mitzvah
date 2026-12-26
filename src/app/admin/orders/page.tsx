"use client";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAdminMutation, useAdminQuery } from "@/lib/admin";
import type { Id } from "@convex/_generated/dataModel";
import { Btn, Field, Loading, Money, useFlash } from "@/components/ui";
import { heError } from "@/lib/errors";
import { ORDER_STATUS_HE } from "@/lib/format";

export default function Page() {
  const [status, setStatus] = useState("");
  const orders = useAdminQuery(api.admin.orders, status ? { status } : {});
  const resolve = useAdminMutation(api.admin.resolveReview);
  const { flash, node } = useFlash();
  const [note, setNote] = useState<Record<string, string>>({});
  if (!orders) return <Loading />;
  return (
    <div className="stack">
      <h1>הזמנות ותשלומים</h1>
      {node}
      <Field label="סינון לפי מצב">{(p) => <select {...p} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">הכול</option>{Object.entries(ORDER_STATUS_HE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</Field>
      <div className="table-wrap"><table className="t"><thead><tr><th>משפחה</th><th>תאריך</th><th>מצב</th><th>סכום</th><th>טיפול</th></tr></thead><tbody>
        {orders.map((o) => (
          <tr key={o.id}>
            <td>{o.family}<div className="muted ltr">{o.contactPhone}</div></td><td>{o.dateLocal}</td>
            <td>{ORDER_STATUS_HE[o.status]}{o.paymentMode === "sandbox" ? ", sandbox" : ""}{o.reviewNote ? <div className="muted">{o.reviewNote}</div> : null}</td>
            <td><Money agorot={o.amountAgorot} /></td>
            <td>{o.status === "paidNeedsReview" ? (
              <div className="stack">
                <input type="text" aria-label="הערת טיפול" value={note[o.id] ?? ""} onChange={(e) => setNote({ ...note, [o.id]: e.target.value })} />
                <div className="row">
                  <Btn variant="secondary" onClick={() => resolve({ orderId: o.id as Id<"orders">, decision: "confirm", note: note[o.id] ?? "" }).then(() => flash({ tone: "ok", text: "ההזמנה אושרה" })).catch((e) => flash({ tone: "bad", text: heError(e) }))}>אישור הזמנה</Btn>
                  <Btn variant="danger" onClick={() => resolve({ orderId: o.id as Id<"orders">, decision: "refundNeeded", note: note[o.id] ?? "" }).then(() => flash({ tone: "ok", text: "סומן להחזר ידני" })).catch((e) => flash({ tone: "bad", text: heError(e) }))}>סימון להחזר</Btn>
                </div>
              </div>) : null}</td>
          </tr>))}
      </tbody></table></div>
      {orders.length === 0 ? <p className="muted">אין הזמנות.</p> : null}
    </div>
  );
}
