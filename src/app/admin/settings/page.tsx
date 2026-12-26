"use client";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAdminMutation, useAdminQuery } from "@/lib/admin";
import { Btn, Field, Loading, Notice, useFlash } from "@/components/ui";
import { heError } from "@/lib/errors";

export default function Page() {
  const s = useAdminQuery(api.admin.settings);
  const log = useAdminQuery(api.admin.auditLog);
  const save = useAdminMutation(api.admin.updateSettings);
  const { flash, node } = useFlash();
  const [f, setF] = useState<null | { leadTimeMode: string; holdMinutes: string; ceremonyDuration: string; ezratOpen: string; cities: string; phone: string; email: string; legal: string; policyApproved: boolean; checkoutEnabled: boolean }>(null);
  useEffect(() => {
    if (s && !f) setF({ leadTimeMode: s.leadTimeMode ?? "", holdMinutes: s.holdMinutes?.toString() ?? "", ceremonyDuration: s.ceremonyDurationMinutes?.toString() ?? "", ezratOpen: s.ezratIsraelOpenMinute !== null ? `${String(Math.floor(s.ezratIsraelOpenMinute / 60)).padStart(2, "0")}:${String(s.ezratIsraelOpenMinute % 60).padStart(2, "0")}` : "", cities: s.approvedCentralCities.join(", "), phone: s.contactPhone ?? "", email: s.contactEmail ?? "", legal: s.businessLegalName ?? "", policyApproved: s.policyApproved, checkoutEnabled: s.checkoutEnabled });
  }, [s, f]);
  if (!s || !f || !log) return <Loading />;
  const num = (v: string) => (v === "" ? null : Number(v));
  async function submit() {
    const [h, m] = f!.ezratOpen.split(":").map(Number);
    try {
      await save({ patch: {
        leadTimeMode: (f!.leadTimeMode || null) as "calendarDays7" | "hours168" | null, holdMinutes: num(f!.holdMinutes), ceremonyDurationMinutes: num(f!.ceremonyDuration),
        ezratIsraelOpenMinute: f!.ezratOpen ? h * 60 + m : null, approvedCentralCities: f!.cities.split(",").map((x) => x.trim()).filter(Boolean),
        contactPhone: f!.phone || null, contactEmail: f!.email || null, businessLegalName: f!.legal || null, policyApproved: f!.policyApproved, checkoutEnabled: f!.checkoutEnabled,
      } });
      flash({ tone: "ok", text: "השינויים נשמרו" });
    } catch (e) { flash({ tone: "bad", text: heError(e) }); }
  }
  return (
    <div className="stack">
      <h1>הגדרות עסק</h1>{node}
      <Notice>ערכים ריקים נשארים ״טרם הוחלט״. בייצור, ההזמנה המקוונת נשארת סגורה עד שכל התנאים (מדיניות מאושרת, ספק תשלום, משך שריון, משך טקס, זמן הזמנה מראש) מולאו.</Notice>
      <div className="card stack">
        <Field label="זמן הזמנה מראש">{(p) => <select {...p} value={f.leadTimeMode} onChange={(e) => setF({ ...f, leadTimeMode: e.target.value })}><option value="">טרם הוחלט</option><option value="calendarDays7">7 ימים קלנדריים</option><option value="hours168">168 שעות</option></select>}</Field>
        <div className="grid cols-3">
          <Field label="דקות שריון">{(p) => <input {...p} type="number" value={f.holdMinutes} onChange={(e) => setF({ ...f, holdMinutes: e.target.value })} />}</Field>
          <Field label="משך טקס (דקות)">{(p) => <input {...p} type="number" value={f.ceremonyDuration} onChange={(e) => setF({ ...f, ceremonyDuration: e.target.value })} />}</Field>
          <Field label="פתיחת עזרת ישראל">{(p) => <input {...p} type="time" value={f.ezratOpen} onChange={(e) => setF({ ...f, ezratOpen: e.target.value })} />}</Field>
        </div>
        <Field label="ערי מרכז מאושרות לאוטובוס (מופרדות בפסיק)">{(p) => <input {...p} type="text" value={f.cities} onChange={(e) => setF({ ...f, cities: e.target.value })} />}</Field>
        <div className="grid cols-3">
          <Field label="טלפון ציבורי">{(p) => <input {...p} type="tel" dir="ltr" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />}</Field>
          <Field label="אימייל ציבורי">{(p) => <input {...p} type="email" dir="ltr" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />}</Field>
          <Field label="שם משפטי של העסק">{(p) => <input {...p} type="text" value={f.legal} onChange={(e) => setF({ ...f, legal: e.target.value })} />}</Field>
        </div>
        <label className="check"><input type="checkbox" checked={f.policyApproved} onChange={(e) => setF({ ...f, policyApproved: e.target.checked })} /><span>מדיניות ותנאים אושרו</span></label>
        <label className="check"><input type="checkbox" checked={f.checkoutEnabled} onChange={(e) => setF({ ...f, checkoutEnabled: e.target.checked })} /><span>הזמנה מקוונת פתוחה (production)</span></label>
        <div><Btn onClick={submit}>שמירת הגדרות</Btn></div>
      </div>
      <section className="card stack"><h2>יומן פעולות</h2>
        <div className="table-wrap"><table className="t"><thead><tr><th>זמן</th><th>פעולה</th><th>ישות</th></tr></thead><tbody>
          {log.map((l) => <tr key={l._id}><td>{new Date(l.occurredAt).toLocaleString("he-IL")}</td><td>{l.operation}</td><td className="ltr">{l.entityType}</td></tr>)}
        </tbody></table></div>
      </section>
    </div>
  );
}
