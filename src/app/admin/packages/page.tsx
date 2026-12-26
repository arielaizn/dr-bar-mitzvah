"use client";
import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAdminMutation } from "@/lib/admin";
import { Btn, Field, Loading, Notice, useFlash } from "@/components/ui";
import { heError } from "@/lib/errors";
import type { Offers, Pkg } from "@/lib/offers";

// רשימות נערכות כטקסט: שורה לכל פריט. בשורות עם כמה חלקים מפרידים בקו אנכי |
const lines = (t: string) => t.split("\n").map((x) => x.trim()).filter(Boolean);
const parts = (l: string, k: number) => { const a = l.split("|").map((x) => x.trim()); while (a.length < k) a.push(""); return a; };
const includedToText = (g: Pkg["included"]) => g.map((x) => [`# ${x.title}`, ...x.items].join("\n")).join("\n\n");
function textToIncluded(t: string): Pkg["included"] {
  const out: Pkg["included"] = [];
  for (const l of lines(t)) {
    if (l.startsWith("#")) out.push({ title: l.replace(/^#+\s*/, ""), items: [] });
    else { if (!out.length) out.push({ title: "מה כלול בחבילה", items: [] }); out[out.length - 1].items.push(l); }
  }
  return out;
}
const shekels = (agorot: number) => String(agorot / 100);
const toAgorot = (s: string) => Math.round(Number(s.replace(/[,\s₪]/g, "")) * 100);
// עד מיליון ₪, כמו הבדיקה בשרת
const validMoney = (s: string) => /^\d+(\.\d{1,2})?$/.test(s.replace(/[,\s₪]/g, "")) && toAgorot(s) <= 100_000_000;

type Form = {
  id: string; name: string; tagline: string; summary: string; price: string; maxGuests: string; hours: string;
  core: string; transport: string; food: string; media: string; management: string;
  included: string; schedule: string; scheduleNote: string; ours: string; family: string; respNote: string;
  addons: string; addonsNote: string; terms: string; notes: string;
};
const toForm = (p: Pkg): Form => ({
  id: p.id, name: p.name, tagline: p.tagline, summary: p.summary, price: shekels(p.priceAgorot), maxGuests: String(p.maxGuests), hours: p.hours,
  ...p.compare,
  included: includedToText(p.included),
  schedule: p.schedule.map((s) => `${s.time} | ${s.title} | ${s.text}`).join("\n"), scheduleNote: p.scheduleNote,
  ours: p.responsibility?.ours.join("\n") ?? "", family: p.responsibility?.family.join("\n") ?? "", respNote: p.responsibility?.note ?? "",
  addons: p.addons.map((a) => `${a.title} | ${a.text} | ${a.price}`).join("\n"), addonsNote: p.addonsNote,
  terms: p.terms.join("\n"), notes: p.notes.join("\n"),
});
const fromForm = (f: Form): Pkg => ({
  id: f.id, name: f.name.trim(), tagline: f.tagline.trim(), summary: f.summary.trim(), priceAgorot: toAgorot(f.price), maxGuests: Number(f.maxGuests), hours: f.hours.trim(),
  compare: { core: f.core.trim(), transport: f.transport.trim(), food: f.food.trim(), media: f.media.trim(), management: f.management.trim() },
  included: textToIncluded(f.included),
  schedule: lines(f.schedule).map((l) => { const [time, title, text] = parts(l, 3); return { time, title, text }; }),
  scheduleNote: f.scheduleNote.trim(),
  responsibility: lines(f.ours).length || lines(f.family).length ? { ours: lines(f.ours), family: lines(f.family), note: f.respNote.trim() } : null,
  addons: lines(f.addons).map((l) => { const [title, text, price] = parts(l, 3); return { title, text, price }; }),
  addonsNote: f.addonsNote.trim(), terms: lines(f.terms), notes: lines(f.notes),
});

export default function Page() {
  const offers = useQuery(api.offers.get);
  const save = useAdminMutation(api.offers.adminSave);
  const reset = useAdminMutation(api.offers.adminReset);
  const { flash, node } = useFlash();
  const [forms, setForms] = useState<Form[] | null>(null);
  const [bespoke, setBespoke] = useState("");
  const [priceNote, setPriceNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const load = (o: Offers) => { setForms(o.packages.map(toForm)); setBespoke(shekels(o.bespokeFromAgorot)); setPriceNote(o.priceNote); };
  useEffect(() => { if (offers && !forms) load(offers); }, [offers, forms]);
  if (!offers || !forms) return <Loading />;
  const set = (i: number, k: keyof Form, v: string) => setForms((fs) => fs!.map((f, n) => (n === i ? { ...f, [k]: v } : f)));

  async function submit() {
    const bad = forms!.find((f) => !f.name.trim() || !validMoney(f.price) || !/^\d+$/.test(f.maxGuests) || Number(f.maxGuests) < 1);
    if (bad || !validMoney(bespoke)) { setErr(bad ? `ב״${bad.name || "חבילה ללא שם"}״ צריך שם, מחיר במספרים (עד מיליון ₪) ומספר משתתפים.` : "המחיר של ההפקה האישית צריך להיות מספר, עד מיליון ₪."); return; }
    setErr(null); setBusy(true);
    try {
      await save({ offers: { priceNote: priceNote.trim(), bespokeFromAgorot: toAgorot(bespoke), packages: forms!.map(fromForm) } });
      flash({ tone: "ok", text: "נשמר. המחירים והתכולה מעודכנים בדף הבית, בעמוד החבילות ובטופסי הפנייה." });
    } catch (e) { flash({ tone: "bad", text: heError(e) }); } finally { setBusy(false); }
  }
  async function restore() {
    if (!window.confirm("להחזיר את החבילות לנוסח של הצעות המחיר המקוריות? השינויים שנשמרו כאן יימחקו.")) return;
    setBusy(true);
    try { await reset({}); setForms(null); flash({ tone: "ok", text: "החבילות הוחזרו לנוסח המקורי." }); } catch (e) { flash({ tone: "bad", text: heError(e) }); } finally { setBusy(false); }
  }
  const area = (i: number, k: keyof Form, label: string, hint?: string) => <Field label={label} hint={hint}>{(p) => <textarea {...p} value={forms[i][k]} onChange={(e) => set(i, k, e.target.value)} />}</Field>;
  const text = (i: number, k: keyof Form, label: string, hint?: string) => <Field label={label} hint={hint}>{(p) => <input {...p} type="text" value={forms[i][k]} onChange={(e) => set(i, k, e.target.value)} />}</Field>;

  return (
    <div className="stack pkg-edit">
      <h1>חבילות ומחירים</h1>
      <p className="muted">מכאן מתעדכנים המחיר והתכולה של החבילות בכל האתר: דף הבית, עמוד החבילות וטופס בדיקת הזמינות.</p>
      {node}
      {err ? <div className="error-summary" role="alert">{err}</div> : null}
      <section className="card stack">
        <h2>כללי</h2>
        <div className="grid cols-2">
          <Field label="הפקה אישית, החל מ־ (₪)">{(p) => <input {...p} type="text" inputMode="decimal" dir="ltr" value={bespoke} onChange={(e) => setBespoke(e.target.value)} />}</Field>
          <Field label="הערת המחיר שמוצגת ליד מחיר החבילה">{(p) => <input {...p} type="text" value={priceNote} onChange={(e) => setPriceNote(e.target.value)} />}</Field>
        </div>
      </section>
      {forms.map((f, i) => (
        <section key={f.id} className="card stack">
          <h2>{f.name || "חבילה"}</h2>
          <div className="grid cols-2">
            {text(i, "name", "שם החבילה")}
            <Field label="מחיר (₪)">{(p) => <input {...p} type="text" inputMode="decimal" dir="ltr" value={f.price} onChange={(e) => set(i, "price", e.target.value)} />}</Field>
            {text(i, "tagline", "שורת משנה")}
            <Field label="מספר משתתפים מרבי">{(p) => <input {...p} type="text" inputMode="numeric" dir="ltr" value={f.maxGuests} onChange={(e) => set(i, "maxGuests", e.target.value)} />}</Field>
          </div>
          {area(i, "summary", "תיאור קצר")}
          {text(i, "hours", "שעות")}
          <h3>שורות ההשוואה</h3>
          {text(i, "core", "מה במרכז החבילה")}
          {text(i, "transport", "הגעה והסעה")}
          {text(i, "food", "כיבוד וארוחה")}
          {text(i, "media", "תיעוד ותוכן נוסף")}
          {text(i, "management", "ניהול היום")}
          <h3>הפירוט המלא</h3>
          {area(i, "included", "מה כלול", "שורה לכל פריט. שורה שמתחילה ב־# פותחת קבוצה חדשה עם כותרת.")}
          {area(i, "schedule", "לו״ז לדוגמה", "שורה לכל תחנה: שעה | כותרת | תיאור")}
          {text(i, "scheduleNote", "הערה מתחת ללו״ז")}
          <div className="grid cols-2">
            {area(i, "ours", "באחריותנו", "שורה לכל פריט. אם שתי הרשימות ריקות, החלק לא מוצג.")}
            {area(i, "family", "באחריות המשפחה")}
          </div>
          {text(i, "respNote", "הערה לחלוקת האחריות")}
          {area(i, "addons", "תוספות לבחירה", "שורה לכל תוספת: כותרת | תיאור | מחיר")}
          {text(i, "addonsNote", "הערה מתחת לתוספות")}
          <div className="grid cols-2">
            {area(i, "terms", "תנאי סגירה", "שורה לכל תנאי")}
            {area(i, "notes", "הבהרות חשובות", "שורה לכל הבהרה")}
          </div>
        </section>
      ))}
      <Notice>השמירה מפרסמת מיד באתר. המחירים מוצגים כפי שהוזנו, עם הערת המחיר שלמעלה.</Notice>
      <div className="row">
        <Btn onClick={submit} busy={busy}>שמירה ופרסום</Btn>
        <Btn variant="secondary" onClick={() => load(offers)} disabled={busy}>ביטול השינויים</Btn>
        <Btn variant="ghost" onClick={restore} disabled={busy}>החזרה לנוסח המקורי</Btn>
      </div>
    </div>
  );
}
