"use client";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAdminMutation, useAdminQuery } from "@/lib/admin";
import type { Id } from "@convex/_generated/dataModel";
import { Btn, Field, Loading, Money, useFlash } from "@/components/ui";
import { heError } from "@/lib/errors";
import { fromPriceAgorot } from "@/lib/pricing-display";

const MISSING: Record<string, string> = { durationMinutes: "משך", capacity: "קיבולת", approvedCentralCities: "ערים מאושרות", minQuantity: "כמות מינימום", ezratIsraelOpeningHours: "שעות עזרת ישראל", ezratIsraelOpeningHoursapproved: "שעות עזרת ישראל" };

export default function Page() {
  const services = useAdminQuery(api.admin.services);
  const resources = useAdminQuery(api.admin.resources);
  const blocks = useAdminQuery(api.admin.dateBlocks);
  const update = useAdminMutation(api.admin.updateService);
  const upsert = useAdminMutation(api.admin.upsertResource);
  const addBlock = useAdminMutation(api.admin.addDateBlock);
  const delBlock = useAdminMutation(api.admin.removeDateBlock);
  const { flash, node } = useFlash();
  const [b, setB] = useState({ date: "", reason: "" });
  const [dur, setDur] = useState<Record<string, string>>({});
  const [cap, setCap] = useState({ slug: "", title: "", capacity: "1" });
  if (!services || !resources || !blocks) return <Loading />;
  const run = (p: Promise<unknown>) => p.then(() => flash({ tone: "ok", text: "השינויים נשמרו" })).catch((e) => flash({ tone: "bad", text: heError(e) }));
  return (
    <div className="stack">
      <h1>קטלוג וזמינות</h1>{node}
      <section className="card stack"><h2>שירותים</h2>
        <div className="table-wrap"><table className="t"><thead><tr><th>שירות</th><th>מחיר מ־</th><th>פרסום</th><th>הזמנה מקוונת</th><th>משך (דק׳)</th><th>חסר</th></tr></thead><tbody>
          {services.map((s) => (
            <tr key={s._id}><td>{s.title}</td><td><Money agorot={fromPriceAgorot(s.pricing) ?? 0} /></td>
              <td><select aria-label={`פרסום ${s.title}`} value={s.publicationStatus} onChange={(e) => run(update({ serviceId: s._id, publicationStatus: e.target.value as "draft", note: "פרסום" }))}><option value="draft">טיוטה</option><option value="published">פורסם</option><option value="archived">בארכיון</option></select></td>
              <td><label className="check"><input type="checkbox" checked={s.bookingEnabled} onChange={(e) => run(update({ serviceId: s._id, bookingEnabled: e.target.checked, note: "הזמנה" }))} /><span>פעיל</span></label></td>
              <td><div className="row"><input type="number" aria-label={`משך ${s.title}`} style={{ width: 90 }} value={dur[s._id] ?? s.durationMinutes ?? ""} onChange={(e) => setDur({ ...dur, [s._id]: e.target.value })} /><Btn variant="ghost" onClick={() => run(update({ serviceId: s._id, durationMinutes: dur[s._id] ? Number(dur[s._id]) : null, note: "משך" }))}>שמירה</Btn></div></td>
              <td>{s.missingConfig.length ? s.missingConfig.map((m) => <span key={m} className="tag warn">{MISSING[m] ?? m}</span> ) : ","}</td></tr>))}
        </tbody></table></div>
        <p className="muted">שינוי מחיר יוצר גרסת מחיר חדשה ואינו משנה הזמנות קיימות. הסרת ״חסר״ מותרת רק לאחר אישור העסק.</p>
      </section>
      <section className="card stack"><h2>משאבים וקיבולת</h2>
        {resources.map((r) => <p key={r._id}>{r.title}, {r.serviceSlug}, קיבולת {r.capacity}, {r.approved ? "מאושר" : r.sandboxOnly ? "sandbox בלבד" : "לא מאושר"}</p>)}
        <div className="grid cols-3">
          <Field label="שירות (slug)">{(p) => <input {...p} type="text" value={cap.slug} onChange={(e) => setCap({ ...cap, slug: e.target.value })} />}</Field>
          <Field label="שם משאב">{(p) => <input {...p} type="text" value={cap.title} onChange={(e) => setCap({ ...cap, title: e.target.value })} />}</Field>
          <Field label="קיבולת מאושרת">{(p) => <input {...p} type="number" min={1} value={cap.capacity} onChange={(e) => setCap({ ...cap, capacity: e.target.value })} />}</Field>
        </div>
        <div><Btn variant="secondary" onClick={() => run(upsert({ title: cap.title, serviceSlug: cap.slug, capacity: Number(cap.capacity), active: true, approved: true }))}>הוספת משאב מאושר</Btn></div>
      </section>
      <section className="card stack"><h2>תאריכים חסומים</h2>
        {blocks.map((x) => <div key={x._id} className="row between"><span>{x.dateLocal}, {x.reason}</span><Btn variant="ghost" onClick={() => run(delBlock({ blockId: x._id as Id<"dateBlocks"> }))}>הסרה</Btn></div>)}
        <div className="grid cols-2"><Field label="תאריך">{(p) => <input {...p} type="date" value={b.date} onChange={(e) => setB({ ...b, date: e.target.value })} />}</Field><Field label="סיבה">{(p) => <input {...p} type="text" value={b.reason} onChange={(e) => setB({ ...b, reason: e.target.value })} />}</Field></div>
        <div><Btn variant="secondary" onClick={() => run(addBlock({ dateLocal: b.date, reason: b.reason }))}>חסימת תאריך</Btn></div>
      </section>
    </div>
  );
}
