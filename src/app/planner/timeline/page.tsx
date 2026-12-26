"use client";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { AuthGate } from "@/components/AuthGate";
import { Btn, Field, Icon, Loading, Notice, useFlash } from "@/components/ui";
import { heError } from "@/lib/errors";
import { minuteToTime } from "@/lib/format";

function clock(startMinute: number | undefined, offset: number | undefined) {
  if (startMinute === undefined || offset === undefined) return null;
  const m = startMinute + offset;
  return minuteToTime(((m % 1440) + 1440) % 1440);
}

function Body() {
  const me = useQuery(api.families.me);
  const eventId = me?.eventId ?? null;
  const data = useQuery(api.planner.get, eventId ? { eventId } : "skip");
  const upsert = useMutation(api.planner.upsertTimelineItem);
  const remove = useMutation(api.planner.removeTimelineItem);
  const seed = useMutation(api.planner.seedTimeline);
  const { flash, node } = useFlash();
  const [t, setT] = useState({ title: "", offset: "", duration: "" });
  if (me === undefined || (eventId && data === undefined)) return <Loading />;
  if (!eventId || !data) return <p>צריך קודם לפתוח אירוע.</p>;
  const start = data.event.ceremonyStartMinute;
  const items = [...data.timeline].sort((a, b) => (a.offsetMinutes ?? 9999) - (b.offsetMinutes ?? 9999) || a.order - b.order);
  // overlap detection among items with both offset and duration
  const timed = items.filter((i) => i.offsetMinutes !== undefined && i.durationMinutes);
  const overlaps = new Set<string>();
  for (let i = 0; i < timed.length; i++) for (let j = i + 1; j < timed.length; j++) {
    const a = timed[i], b = timed[j];
    if (a.offsetMinutes! < b.offsetMinutes! + b.durationMinutes! && b.offsetMinutes! < a.offsetMinutes! + a.durationMinutes!) { overlaps.add(a._id); overlaps.add(b._id); }
  }
  async function add(e: FormEvent) {
    e.preventDefault();
    try {
      await upsert({ eventId: eventId!, title: t.title, offsetMinutes: t.offset === "" ? undefined : Number(t.offset), durationMinutes: t.duration === "" ? undefined : Number(t.duration) });
      setT({ title: "", offset: "", duration: "" });
      flash({ tone: "ok", text: "השינויים נשמרו" });
    } catch (err) { flash({ tone: "bad", text: heError(err) }); }
  }
  return (
    <div className="stack">
      <div className="row between"><h1>סדר יום</h1><Btn variant="secondary" icon="print" onClick={() => window.print()}>הדפסה</Btn></div>
      {node}
      {start === undefined ? <Notice>שעת הטקס טרם נבחרה, לכן מוצגים מרווחים יחסיים בלבד.</Notice> : null}
      {items.length === 0 ? <div className="card stack"><p>אין עדיין פריטים בסדר היום.</p><div><Btn onClick={() => seed({ eventId }).catch((e) => flash({ tone: "bad", text: heError(e) }))}>הוספת עוגנים מוצעים</Btn></div></div> : (
        <ol className="stack" style={{ listStyle: "none", padding: 0 }}>
          {items.map((i) => (
            <li key={i._id} className="card row between">
              <div>
                <b>{i.title}</b>{" "}
                {overlaps.has(i._id) ? <span className="tag bad">חפיפה</span> : null}
                <div className="muted">
                  {clock(start, i.offsetMinutes) ? <span className="ltr">{clock(start, i.offsetMinutes)}</span> : i.offsetMinutes !== undefined ? `${i.offsetMinutes} דקות מהטקס` : "זמן להערכה, לתיאום"}
                  {i.durationMinutes ? `, ${i.durationMinutes} דקות` : ", משך לא הוגדר"}
                </div>
              </div>
              <button className="btn ghost" onClick={() => remove({ itemId: i._id }).catch((e) => flash({ tone: "bad", text: heError(e) }))}>מחיקה<span className="sr-only"> {i.title}</span></button>
            </li>
          ))}
        </ol>
      )}
      <form className="card stack no-print" onSubmit={add}>
        <h2>הוספת פריט</h2>
        <Field label="שם הפריט">{(p) => <input {...p} type="text" value={t.title} onChange={(e) => setT({ ...t, title: e.target.value })} />}</Field>
        <div className="grid cols-2">
          <Field label="דקות מתחילת הטקס" hint="שלילי = לפני הטקס">{(p) => <input {...p} type="number" value={t.offset} onChange={(e) => setT({ ...t, offset: e.target.value })} />}</Field>
          <Field label="משך בדקות">{(p) => <input {...p} type="number" min={0} value={t.duration} onChange={(e) => setT({ ...t, duration: e.target.value })} />}</Field>
        </div>
        <div><Btn type="submit" variant="secondary" icon="plus">הוספה לתכנון</Btn></div>
      </form>
    </div>
  );
}
export default function Page() { return <AuthGate><Body /></AuthGate>; }
