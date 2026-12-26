"use client";
import { use, useState, type FormEvent } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Btn, Field, Loading, Money, Notice, useFlash } from "@/components/ui";
import { heError } from "@/lib/errors";
import { CATS, fallbackPhoto, restaurantWa } from "../page";

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const r = useQuery(api.restaurants.getBySlug, { slug });
  const me = useQuery(api.families.me);
  const request = useMutation(api.restaurants.request);
  const { flash, node } = useFlash();
  const [f, setF] = useState({ date: "", time: "12:00", adults: "", children: "0", childMeals: "0", notes: "" });
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});
  if (r === undefined) return <Loading />;
  if (r === null) return <div className="card"><h1>המסעדה לא נמצאה</h1><Link className="btn secondary sm" href="/restaurants">חזרה למסעדות</Link></div>;
  async function submit(e: FormEvent) {
    e.preventDefault();
    const ve: Record<string, string> = {};
    if (!f.date) ve.date = "בחרו תאריך.";
    if (!Number(f.adults) || Number(f.adults) < 1) ve.adults = "כמות מבוגרים: מספר שלם מ־1.";
    setErrs(ve);
    if (Object.keys(ve).length || !me?.eventId) return;
    setBusy(true);
    try { await request({ eventId: me.eventId, slug, dateLocal: f.date, timeLocal: f.time, adults: Number(f.adults), children: Number(f.children), childMeals: Number(f.childMeals), notes: f.notes }); flash({ tone: "ok", text: "הבקשה נשלחה. זו בקשה בלבד. התשלום וההסכם ישירות מול המסעדה." }); } catch (err) { flash({ tone: "bad", text: heError(err) }); } finally { setBusy(false); }
  }
  const imgs = r.images.length ? r.images.map((i) => `/assets/restaurants/${i}`) : [fallbackPhoto(r.sortOrder)];
  const wa = restaurantWa(r.name);
  // הערות עבודה פנימיות שנשארו בנתונים לא מוצגות ללקוח; במקומן שורה אחת ברורה.
  const INTERNAL = /אימות|לאשר לפני|דרוש אישור|נמסר בנפרד|מופיע ב-?PDF|בכתב יד|המקור שסופק|לא הובהר/;
  const safeNote = (t?: string | null) => !t ? null : INTERNAL.test(t) ? "המחיר והתנאים יאושרו מול המסעדה בבדיקת הזמינות." : t;
  const cleanDesc = (t?: string | null) => !t ? "" : INTERNAL.test(t) ? t.split(/\s[—–-]\s/)[0].replace(/[\s,.;:]+$/, "") + "." : t;
  const allListed = r.menus.length > 0 && r.menus.every((m) => m.sections?.length || m.link);
  return (
    <div className="stack">
      <div className="btn-row"><Link className="btn secondary sm" href="/restaurants">חזרה למסעדות</Link></div>
      <div className="rest-hero">
        <div className="rest-gallery" data-n={Math.min(imgs.length, 3)}>
          {imgs.slice(0, 3).map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt={i === 0 && r.images.length ? `${r.name}: תמונה מהמסעדה` : ""} loading={i === 0 ? "eager" : "lazy"} decoding="async" className={r.images.length ? "real" : "ai"} />
          ))}
        </div>
        <div className="rest-head">
          <p className="eyebrow">{[r.category ? CATS[r.category] : "", r.mehadrin ? "בד״ץ מהדרין" : ""].filter(Boolean).join(" · ")}</p>
          <h1>{r.name}</h1>
          {r.subtitle ? <p className="lead-s">{r.subtitle}</p> : null}
          {cleanDesc(r.description) ? <p className="lead-s">{cleanDesc(r.description)}</p> : null}
          <p className="muted">{r.address}{r.kosherDetails ? `, כשרות: ${r.kosherDetails}` : ""}</p>
          <div className="btn-row">
            <a className="btn primary" href={r.menus.length ? wa : restaurantWa(`${r.name}, בקשה להצעת מחיר`)} target="_blank" rel="noopener noreferrer">{r.menus.length ? "מעוניינים במסעדה? כתבו לנו בוואטסאפ" : "בקשת הצעת מחיר בוואטסאפ"}</a>
            {r.menuUrl ? <a className="btn secondary" href={r.menuUrl} target="_blank" rel="noopener noreferrer">לתפריט המסעדה</a> : null}
            {r.menus.length ? <a className="btn secondary" href="#menus">למסלולים ולמחירים</a> : null}
          </div>
        </div>
      </div>
      {r.menus.length ? (
        <section className="stack" aria-labelledby="menus">
          <h2 id="menus">{allListed ? "התפריטים והמחירים, במלואם" : "המסלולים והמחירים"}</h2>
          {r.menus.map((menu) => (
            <div key={menu.name} className="menu-card">
              <div className="menu-card-head">
                <div>
                  <h3>{menu.name}</h3>
                  {safeNote(menu.notes) ? <p className="muted">{safeNote(menu.notes)}</p> : null}
                  <p className="muted">{[menu.childText ? `ילדים: ${menu.childText}` : "", menu.service && !INTERNAL.test(menu.service) ? `שירות: ${menu.service}` : "שירות: יאושר בבדיקת הזמינות", menu.vat && !INTERNAL.test(menu.vat) ? `מע״מ: ${menu.vat}` : ""].filter(Boolean).join(" · ")}</p>
                </div>
                <div className="menu-price">
                  {menu.adultAgorot ? <span><small>{menu.eveningAgorot ? "צהריים" : "למבוגר"}</small><Money agorot={menu.adultAgorot} /></span> : null}
                  {menu.eveningAgorot ? <span><small>ערב</small><Money agorot={menu.eveningAgorot} /></span> : null}
                </div>
              </div>
              {menu.sections?.length ? (
                <div className="menu-sections">
                  {menu.sections.map((sec) => (
                    <section key={sec.title}>
                      <h4>{sec.title}</h4>
                      <ul>{sec.items.map((it) => <li key={it}>{it}</li>)}</ul>
                    </section>
                  ))}
                </div>
              ) : menu.link ? null : <p className="muted">בקשו מאיתנו את פירוט המנות בוואטסאפ.</p>}
              <div className="btn-row">{menu.link ? <a className="btn primary sm" href={menu.link} target="_blank" rel="noopener noreferrer">לפתיחת התפריט המלא</a> : null}<a className="btn secondary sm" href={restaurantWa(`${r.name}, ${menu.name}`)} target="_blank" rel="noopener noreferrer">מעוניינים בתפריט הזה<span className="sr-only">: {menu.name} (נפתח בחלון חדש)</span></a></div>
            </div>
          ))}
        </section>
      ) : <Notice>למסעדה הזאת עדיין אין מחירון באתר. כתבו לנו את התאריך ומספר הסועדים, ונחזיר לכם הצעת מחיר מהמסעדה.</Notice>}
      {r.benefit ? <Notice>הטבה: {r.benefit}{r.terms ? `, ${r.terms}` : ""}</Notice> : null}
      <Notice>הפרטים מבוססים על התפריטים שהתקבלו מהמסעדות. המחירים, הכשרות והתנאים עשויים להשתנות ויש לאשרם לפני ההזמנה.</Notice>
      {!me?.eventId ? <div className="card stack" id="request"><h2>מתאמים איתנו</h2><p>שירות הלקוחות של ד״ר בר מצווה בודק זמינות ומחיר מול המסעדה ומלווה אתכם עד הסגירה.</p><div className="btn-row"><a className="btn primary" href={wa} target="_blank" rel="noopener noreferrer">כתבו לנו בוואטסאפ</a></div></div> : (
        <form className="card stack" id="request" onSubmit={submit} noValidate>
          <h2>שליחת בקשה למסעדה</h2>
          {node}
          <div className="grid cols-2">
            <Field label="תאריך" error={errs.date}>{(p) => <input {...p} type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />}</Field>
            <Field label="שעה">{(p) => <input {...p} type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} />}</Field>
            <Field label="מבוגרים" error={errs.adults}>{(p) => <input {...p} type="number" min={1} value={f.adults} onChange={(e) => setF({ ...f, adults: e.target.value })} />}</Field>
            <Field label="ילדים">{(p) => <input {...p} type="number" min={0} value={f.children} onChange={(e) => setF({ ...f, children: e.target.value })} />}</Field>
            <Field label="מנות ילדים">{(p) => <input {...p} type="number" min={0} value={f.childMeals} onChange={(e) => setF({ ...f, childMeals: e.target.value })} />}</Field>
          </div>
          <Field label="הערות">{(p) => <textarea {...p} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />}</Field>
          <div><Btn type="submit" busy={busy}>שליחת בקשה למסעדה</Btn></div>
        </form>
      )}
    </div>
  );
}
