"use client";
import { useState } from "react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { useAdminMutation, useAdminQuery } from "@/lib/admin";
import { Btn, Loading, useFlash } from "@/components/ui";
import { heError } from "@/lib/errors";
import { budgetLabel } from "@/lib/offers";

const STATUS: Record<string, string> = { new: "חדשה", inProgress: "בטיפול", closed: "סגורה" };
const FILTERS: [string, string][] = [["open", "פתוחות"], ["new", "חדשות"], ["inProgress", "בטיפול"], ["closed", "סגורות"], ["all", "הכול"]];
const when = (t: number) => new Date(t).toLocaleString("he-IL", { dateStyle: "short", timeStyle: "short" });

export default function Page() {
  const leads = useAdminQuery(api.leads.adminList);
  const setLead = useAdminMutation(api.leads.adminSetStatus);
  const { flash, node } = useFlash();
  const [filter, setFilter] = useState("open");
  const [track, setTrack] = useState("all");
  const [note, setNote] = useState<Record<string, string>>({});
  if (!leads) return <Loading />;
  const shown = leads.filter((l) => (filter === "all" || (filter === "open" ? l.status !== "closed" : l.status === filter)) && (track === "all" || l.track === track));
  const run = (id: string, status: "new" | "inProgress" | "closed") =>
    setLead({ leadId: id as Id<"leads">, status, note: note[id]?.trim() || undefined })
      .then(() => { flash({ tone: "ok", text: "הפנייה עודכנה" }); setNote((n) => ({ ...n, [id]: "" })); })
      .catch((e) => flash({ tone: "bad", text: heError(e) }));
  return (
    <div className="stack">
      <h1>פניות מהאתר</h1>
      <p className="muted">בדיקות זמינות לחבילות ופניות להפקה אישית. כל פנייה נשמרת עם המסלול והחבילה שנבחרו.</p>
      {node}
      <div className="chips" role="group" aria-label="סינון לפי מצב">
        {FILTERS.map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>)}
      </div>
      <div className="chips" role="group" aria-label="סינון לפי מסלול">
        {[["all", "כל המסלולים"], ["package", "חבילות"], ["bespoke", "הפקה אישית"]].map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={track === k} onClick={() => setTrack(k)}>{l}</button>)}
      </div>
      {shown.length === 0 ? <div className="card"><p className="muted">אין פניות בסינון הזה.</p></div> : shown.map((l) => (
        <article key={l.id} className="card stack">
          <div className="row between">
            <h2>{l.name}</h2>
            <span className={`tag ${l.status === "new" ? "warn" : l.status === "closed" ? "" : "ok"}`}>{STATUS[l.status]}</span>
          </div>
          <p><b>{l.track === "package" ? `חבילה: ${l.packageName}` : "הפקה אישית"}</b> · <a className="ltr" href={`tel:${l.phone}`}>{l.phone}</a> · <a href={`https://wa.me/${l.phone.replace(/^0/, "972").replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">וואטסאפ</a></p>
          <p className="muted">
            {l.noDateYet ? "עדיין אין תאריך" : `תאריך: ${l.dateLocal ?? l.dateText ?? ""}`}
            {l.guests ? ` · כ־${l.guests} אורחים` : ""}{l.budget ? ` · תקציב: ${budgetLabel(l.budget)}` : ""} · התקבלה {when(l.createdAt)}
          </p>
          {l.message ? <p>{l.message}</p> : null}
          {l.adminNote ? <p className="muted">הערה אחרונה: {l.adminNote}</p> : null}
          <div className="row">
            <div style={{ flex: 1, minWidth: 220 }}><input type="text" aria-label={`הערה לפנייה של ${l.name}`} placeholder="הערה פנימית" value={note[l.id] ?? ""} onChange={(e) => setNote({ ...note, [l.id]: e.target.value })} /></div>
            {l.status !== "inProgress" ? <Btn variant="secondary" onClick={() => run(l.id, "inProgress")}>בטיפול</Btn> : null}
            {l.status !== "closed" ? <Btn variant="ghost" onClick={() => run(l.id, "closed")}>סגירה</Btn> : <Btn variant="ghost" onClick={() => run(l.id, "new")}>פתיחה מחדש</Btn>}
          </div>
        </article>
      ))}
    </div>
  );
}
