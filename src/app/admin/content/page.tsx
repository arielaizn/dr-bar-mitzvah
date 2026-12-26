"use client";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAdminMutation, useAdminQuery } from "@/lib/admin";
import { Btn, Field, Loading, useFlash } from "@/components/ui";
import { heError } from "@/lib/errors";

export default function Page() {
  const course = useAdminQuery(api.admin.courseAdmin);
  const restaurants = useAdminQuery(api.admin.restaurants);
  const publish = useAdminMutation(api.admin.publishLesson);
  const upsertR = useAdminMutation(api.admin.upsertRestaurant);
  const { flash, node } = useFlash();
  const [video, setVideo] = useState<Record<string, string>>({});
  const [r, setR] = useState({ name: "", description: "", address: "", kosher: "", benefit: "", terms: "", adult: "", verified: false, published: false });
  if (!course || !restaurants) return <Loading />;
  const run = (p: Promise<unknown>) => p.then(() => flash({ tone: "ok", text: "השינויים נשמרו" })).catch((e) => flash({ tone: "bad", text: heError(e) }));
  return (
    <div className="stack">
      <h1>תוכן</h1>{node}
      <section className="card stack"><h2>שיעורים</h2>
        <p className="muted">פרסום מחייב סימון ״התוכן נבדק״ (ללא מידע מיושן, מחירים ישנים או הבטחות מסחריות). שיעור בלי וידאו מוצג כ״בהכנה״.</p>
        {course.flatMap((m) => m.lessons).map((l) => (
          <div key={l._id} className="stack" style={{ borderBottom: "1px solid var(--line)", paddingBottom: 12 }}>
            <p><b>{l.title}</b>, {l.published ? "פורסם" : "טיוטה"}, {l.videoSource ? "יש וידאו" : "אין וידאו"}</p>
            <div className="row">
              <input type="text" aria-label={`מזהה YouTube ל־${l.title}`} dir="ltr" placeholder="YouTube video id" value={video[l._id] ?? ""} onChange={(e) => setVideo({ ...video, [l._id]: e.target.value })} />
              <Btn variant="secondary" onClick={() => run(publish({ lessonId: l._id, publish: l.published, contentReviewed: l.contentReviewed, video: video[l._id] ? { provider: "youtube", id: video[l._id] } : undefined, embedAllowed: true }))}>שמירת וידאו</Btn>
              {l.published ? <Btn variant="ghost" onClick={() => run(publish({ lessonId: l._id, publish: false, contentReviewed: l.contentReviewed }))}>הסרה מפרסום</Btn>
                : <Btn onClick={() => run(publish({ lessonId: l._id, publish: true, contentReviewed: true }))}>התוכן נבדק. פרסום</Btn>}
            </div>
          </div>))}
      </section>
      <section className="card stack"><h2>מסעדות</h2>
        {restaurants.map((x) => <p key={x._id}>{x.name}, {x.published ? "פורסם" : "טיוטה"}, {x.verifiedAt ? "מחיר מאומת" : "מחיר לא מאומת"}</p>)}
        <p className="muted">אין להזין מחירים או פרטים שלא אומתו מול המסעדה.</p>
        <div className="grid cols-2">
          <Field label="שם">{(p) => <input {...p} type="text" value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} />}</Field>
          <Field label="כתובת">{(p) => <input {...p} type="text" value={r.address} onChange={(e) => setR({ ...r, address: e.target.value })} />}</Field>
          <Field label="כשרות">{(p) => <input {...p} type="text" value={r.kosher} onChange={(e) => setR({ ...r, kosher: e.target.value })} />}</Field>
          <Field label="מחיר מבוגר (₪, רק אם אומת)">{(p) => <input {...p} type="number" value={r.adult} onChange={(e) => setR({ ...r, adult: e.target.value })} />}</Field>
        </div>
        <Field label="תיאור">{(p) => <textarea {...p} value={r.description} onChange={(e) => setR({ ...r, description: e.target.value })} />}</Field>
        <Field label="הטבה">{(p) => <input {...p} type="text" value={r.benefit} onChange={(e) => setR({ ...r, benefit: e.target.value })} />}</Field>
        <label className="check"><input type="checkbox" checked={r.verified} onChange={(e) => setR({ ...r, verified: e.target.checked })} /><span>המחירים אומתו מול המסעדה</span></label>
        <label className="check"><input type="checkbox" checked={r.published} onChange={(e) => setR({ ...r, published: e.target.checked })} /><span>פרסום באתר</span></label>
        <div><Btn onClick={() => run(upsertR({ name: r.name, description: r.description, address: r.address, kosherDetails: r.kosher, benefit: r.benefit, terms: r.terms, adultFromAgorot: r.adult ? Math.round(Number(r.adult) * 100) : undefined, priceVerified: r.verified, published: r.published }))}>שמירת מסעדה</Btn></div>
      </section>
    </div>
  );
}
