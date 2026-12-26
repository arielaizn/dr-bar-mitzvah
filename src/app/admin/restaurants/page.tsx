"use client";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAdminMutation, useAdminQuery } from "@/lib/admin";
import type { Doc } from "@convex/_generated/dataModel";
import { Btn, Field, Loading, useFlash } from "@/components/ui";
import { heError } from "@/lib/errors";

const CATS: Record<string, string> = { chef: "מסעדות שף", gourmet: "גורמה", grill: "על האש", dairy: "חלבי" };
type Menu = NonNullable<Doc<"restaurants">["menus"]>[number];
const shekel = (a?: number) => (a ? String(a / 100) : "");
const agorot = (s: string) => (s.trim() === "" ? undefined : Math.round(Number(s) * 100));

function Editor({ r }: { r: Doc<"restaurants"> }) {
  const save = useAdminMutation(api.admin.updateRestaurant);
  const { flash, node } = useFlash();
  const [f, setF] = useState({
    name: r.name, description: r.description, address: r.address, kosherDetails: r.kosherDetails, websiteUrl: r.websiteUrl ?? "",
    category: r.category ?? "chef", subtitle: r.subtitle ?? "", mehadrin: !!r.mehadrin, published: r.published, priceVerified: !!r.verifiedAt,
    benefit: r.benefit, terms: r.terms,
  });
  const [menus, setMenus] = useState<Menu[]>(r.menus ?? []);
  const [busy, setBusy] = useState(false);
  const upd = (i: number, patch: Partial<Menu>) => setMenus(menus.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  async function submit() {
    setBusy(true);
    try {
      await save({
        restaurantId: r._id, ...f, websiteUrl: f.websiteUrl || undefined, subtitle: f.subtitle || undefined,
        menus: menus.map((m) => ({ ...m, childText: m.childText || undefined, service: m.service || undefined, vat: m.vat || undefined, link: m.link || undefined, notes: m.notes || undefined })),
      });
      flash({ tone: "ok", text: "נשמר" });
    } catch (e) { flash({ tone: "bad", text: heError(e) }); } finally { setBusy(false); }
  }
  return (
    <div className="stack" style={{ paddingBlock: "var(--space-md)" }}>
      {node}
      <div className="grid cols-2">
        <Field label="שם">{(p) => <input {...p} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}</Field>
        <Field label="כתובת או אזור">{(p) => <input {...p} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />}</Field>
        <Field label="קטגוריה">{(p) => <select {...p} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{Object.entries(CATS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>}</Field>
        <Field label="תת קטגוריה">{(p) => <input {...p} value={f.subtitle} onChange={(e) => setF({ ...f, subtitle: e.target.value })} />}</Field>
        <Field label="אתר המסעדה">{(p) => <input {...p} dir="ltr" value={f.websiteUrl} onChange={(e) => setF({ ...f, websiteUrl: e.target.value })} />}</Field>
        <Field label="פרטי כשרות">{(p) => <input {...p} value={f.kosherDetails} onChange={(e) => setF({ ...f, kosherDetails: e.target.value })} />}</Field>
      </div>
      <Field label="תיאור">{(p) => <textarea {...p} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />}</Field>
      <div className="row">
        <label className="check"><input type="checkbox" checked={f.published} onChange={(e) => setF({ ...f, published: e.target.checked })} /><span>מפורסמת באתר</span></label>
        <label className="check"><input type="checkbox" checked={f.priceVerified} onChange={(e) => setF({ ...f, priceVerified: e.target.checked })} /><span>מחירים מאומתים (מוצגים לגולשים)</span></label>
        <label className="check"><input type="checkbox" checked={f.mehadrin} onChange={(e) => setF({ ...f, mehadrin: e.target.checked })} /><span>בד״ץ מהדרין</span></label>
      </div>
      <h3>תפריטים</h3>
      {menus.map((m, i) => (
        <div key={i} className="card stack">
          <div className="grid cols-3">
            <Field label="שם התפריט">{(p) => <input {...p} value={m.name} onChange={(e) => upd(i, { name: e.target.value })} />}</Field>
            <Field label="מחיר צהריים למבוגר (₪)">{(p) => <input {...p} type="number" min={0} value={shekel(m.adultAgorot)} onChange={(e) => upd(i, { adultAgorot: agorot(e.target.value) })} />}</Field>
            <Field label="מחיר ערב (₪)">{(p) => <input {...p} type="number" min={0} value={shekel(m.eveningAgorot)} onChange={(e) => upd(i, { eveningAgorot: agorot(e.target.value) })} />}</Field>
            <Field label="ילדים">{(p) => <input {...p} value={m.childText ?? ""} onChange={(e) => upd(i, { childText: e.target.value })} />}</Field>
            <Field label="שירות">{(p) => <input {...p} value={m.service ?? ""} onChange={(e) => upd(i, { service: e.target.value })} />}</Field>
            <Field label="מע״מ">{(p) => <input {...p} value={m.vat ?? ""} onChange={(e) => upd(i, { vat: e.target.value })} />}</Field>
          </div>
          <Field label="קישור לתפריט">{(p) => <input {...p} dir="ltr" value={m.link ?? ""} onChange={(e) => upd(i, { link: e.target.value })} />}</Field>
          <Field label="הערות">{(p) => <textarea {...p} value={m.notes ?? ""} onChange={(e) => upd(i, { notes: e.target.value })} />}</Field>
          <div><Btn variant="ghost" onClick={() => setMenus(menus.filter((_, j) => j !== i))}>הסרת התפריט</Btn></div>
        </div>
      ))}
      <div className="row">
        <Btn variant="secondary" onClick={() => setMenus([...menus, { name: "תפריט חדש" }])}>הוספת תפריט</Btn>
        <Btn busy={busy} onClick={submit}>שמירת המסעדה</Btn>
      </div>
    </div>
  );
}

export default function Page() {
  const list = useAdminQuery(api.admin.restaurants);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  if (!list) return <Loading />;
  const rows = [...list].sort((a, b) => (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999)).filter((r) => r.name.includes(q.trim()));
  return (
    <div className="stack">
      <h1>מסעדות</h1>
      <p className="muted">{list.length} מסעדות, {list.filter((r) => r.published).length} מפורסמות, {list.filter((r) => r.verifiedAt).length} עם מחירים מאומתים.</p>
      <Field label="חיפוש מסעדה">{(p) => <input {...p} type="search" value={q} onChange={(e) => setQ(e.target.value)} />}</Field>
      <ul className="rest-list">
        {rows.map((r) => (
          <li key={r._id} className="menu-row" style={{ display: "block" }}>
            <button type="button" className="row between" style={{ width: "100%", background: "none", border: 0, padding: 0, cursor: "pointer", font: "inherit", color: "inherit" }} aria-expanded={open === r._id} onClick={() => setOpen(open === r._id ? null : r._id)}>
              <span className="rest-name">{r.name}</span>
              <span className="muted">{r.category ? CATS[r.category] : ""}, {r.published ? "מפורסמת" : "טיוטה"}, {(r.menus ?? []).length} תפריטים</span>
            </button>
            {open === r._id ? <Editor r={r} /> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
