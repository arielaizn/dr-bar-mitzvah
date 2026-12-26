"use client";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAdminMutation, useAdminQuery } from "@/lib/admin";
import type { Id } from "@convex/_generated/dataModel";
import { Btn, Loading, useFlash } from "@/components/ui";
import { heError } from "@/lib/errors";

export default function Page() {
  const changes = useAdminQuery(api.admin.changes);
  const quotes = useAdminQuery(api.admin.quoteRequests);
  const rests = useAdminQuery(api.admin.restaurantRequests);
  const decide = useAdminMutation(api.admin.decideChange);
  const answer = useAdminMutation(api.admin.answerQuote);
  const decideR = useAdminMutation(api.admin.decideRestaurantRequest);
  const { flash, node } = useFlash();
  const [note, setNote] = useState<Record<string, string>>({});
  if (!changes || !quotes || !rests) return <Loading />;
  const n = (id: string) => note[id] ?? "";
  const field = (id: string) => <input type="text" aria-label="הערה" value={n(id)} onChange={(e) => setNote({ ...note, [id]: e.target.value })} />;
  const run = (p: Promise<unknown>) => p.then(() => flash({ tone: "ok", text: "השינויים נשמרו" })).catch((e) => flash({ tone: "bad", text: heError(e) }));
  return (
    <div className="stack">
      <h1>בקשות</h1>{node}
      <section className="card stack"><h2>בקשות שינוי (ביטול/דחייה)</h2>
        {changes.length === 0 ? <p className="muted">אין בקשות.</p> : changes.map((c) => (
          <div key={c.id} className="stack" style={{ borderBottom: "1px solid var(--line)", paddingBottom: 12 }}>
            <p><b>{c.type}</b>, {c.status}, {c.reason}{c.proposedDate ? `, תאריך מוצע ${c.proposedDate}` : ""}</p>
            {c.status === "open" || c.status === "inReview" ? <>{field(c.id)}<div className="row">
              <Btn variant="secondary" onClick={() => run(decide({ requestId: c.id as Id<"changeRequests">, decision: "inReview", note: n(c.id) || "בבדיקה" }))}>בבדיקה</Btn>
              <Btn onClick={() => run(decide({ requestId: c.id as Id<"changeRequests">, decision: "approved", note: n(c.id) || "אושר" }))}>אישור</Btn>
              <Btn variant="danger" onClick={() => run(decide({ requestId: c.id as Id<"changeRequests">, decision: "declined", note: n(c.id) || "נדחה" }))}>דחייה</Btn></div>
              <p className="muted">אישור אינו מפעיל החזר אוטומטי.</p></> : <p className="muted">{c.decisionNote}</p>}
          </div>))}
      </section>
      <section className="card stack"><h2>בקשות הצעת מחיר</h2>
        {quotes.length === 0 ? <p className="muted">אין בקשות.</p> : quotes.map((q) => (
          <div key={q.id} className="stack" style={{ borderBottom: "1px solid var(--line)", paddingBottom: 12 }}>
            <p><b>{q.service}</b>, {q.family}, <span className="ltr">{q.phone}</span>, {q.status}</p><p className="muted">{q.notes}</p>
            {q.status === "open" ? <>{field(q.id)}<div className="row"><Btn variant="secondary" onClick={() => run(answer({ requestId: q.id as Id<"quoteRequests">, status: "answered", note: n(q.id) }))}>נענתה</Btn><Btn variant="ghost" onClick={() => run(answer({ requestId: q.id as Id<"quoteRequests">, status: "closed", note: n(q.id) }))}>סגירה</Btn></div></> : null}
          </div>))}
      </section>
      <section className="card stack"><h2>בקשות מסעדה</h2>
        {rests.length === 0 ? <p className="muted">אין בקשות.</p> : rests.map((r) => (
          <div key={r.id} className="stack" style={{ borderBottom: "1px solid var(--line)", paddingBottom: 12 }}>
            <p><b>{r.restaurant}</b>, {r.family}, <span className="ltr">{r.phone}</span>, {r.dateLocal} {r.timeLocal}, {r.adults}+{r.children}, {r.status}</p>
            {r.status === "submitted" || r.status === "awaitingRestaurant" || r.status === "needsDetails" ? <>{field(r.id)}<div className="row">
              <Btn variant="secondary" onClick={() => run(decideR({ requestId: r.id as Id<"restaurantRequests">, status: "awaitingRestaurant", note: n(r.id) }))}>הועבר למסעדה</Btn>
              <Btn onClick={() => run(decideR({ requestId: r.id as Id<"restaurantRequests">, status: "approved", note: n(r.id) }))}>אושר</Btn>
              <Btn variant="danger" onClick={() => run(decideR({ requestId: r.id as Id<"restaurantRequests">, status: "declined", note: n(r.id) }))}>נדחה</Btn></div></> : null}
          </div>))}
      </section>
    </div>
  );
}
