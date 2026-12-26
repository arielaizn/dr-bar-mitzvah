"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { AuthGate } from "@/components/AuthGate";
import { Btn, Field, Icon, Loading, Money, Notice, useFlash } from "@/components/ui";
import { errorCode, heError, heReason } from "@/lib/errors";
import { minuteToTime, timeToMinute } from "@/lib/format";
import { BRING_LIST } from "@/lib/service-media";
import { CS_WHATSAPP } from "@/lib/contact";

function Body() {
  const me = useQuery(api.families.me);
  const eventId = me?.eventId ?? null;
  const data = useQuery(api.planner.get, eventId ? { eventId } : "skip");
  const cart = useQuery(api.cart.get, eventId ? { eventId } : "skip");
  const wa = CS_WHATSAPP;
  const updateEvent = useMutation(api.events.update);
  const savePlan = useMutation(api.planner.save);
  const addTask = useMutation(api.planner.addTask);
  const setDone = useMutation(api.planner.setTaskDone);
  const delTask = useMutation(api.planner.deleteTask);
  const { flash, node } = useFlash();
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState<null | { boyName: string; adults: string; children: string; location: "kotel" | "ezratIsrael" | "undecided"; date: string; time: string; departureCity: string; specialNeeds: string; goals: string; notes: string }>(null);
  const [newTask, setNewTask] = useState("");
  const [revs, setRevs] = useState({ event: 0, plan: 0 });
  const [conflict, setConflict] = useState(false);

  useEffect(() => {
    if (!data || f) return;
    const e = data.event;
    setF({
      boyName: e.boyName, adults: String(e.adults), children: String(e.children), location: e.location, date: e.dateLocal ?? "", time: minuteToTime(e.ceremonyStartMinute),
      departureCity: e.departureCity ?? "", specialNeeds: e.specialNeeds ?? "", goals: e.goals ?? "",
      notes: data.plan.notes,
    });
    setRevs({ event: e.revision, plan: data.plan.revision });
  }, [data, f]);

  if (me === undefined || (eventId && data === undefined)) return <Loading />;
  if (!eventId || !data || !f) return <div className="card stack"><h1>תכנון</h1><p>בואו נתחיל מהפרטים של האירוע.</p><Link className="btn primary sm" href="/onboarding">פתיחת אירוע</Link></div>;
  const set = (k: keyof typeof f, v: string) => setF((x) => (x ? { ...x, [k]: v } : x));
  const schedule = cart?.schedule;

  async function save(ev: FormEvent) {
    ev.preventDefault();
    if (!f || !eventId) return;
    setBusy(true);
    try {
      const r1 = await updateEvent({
        eventId, expectedRevision: revs.event,
        patch: {
          boyName: f.boyName, adults: Number(f.adults), children: Number(f.children), location: f.location,
          dateLocal: f.date || null, ceremonyStartMinute: f.time ? (timeToMinute(f.time) ?? null) : null,
          departureCity: f.departureCity, specialNeeds: f.specialNeeds, goals: f.goals,
        },
      });
      const r2 = await savePlan({ eventId, expectedRevision: revs.plan, changes: { notes: f.notes } });
      setRevs({ event: r1.revision, plan: r2.revision });
      setConflict(false);
      flash({ tone: "ok", text: "השינויים נשמרו" });
    } catch (err) {
      if (errorCode(err) === "REVISION_CONFLICT") setConflict(true);
      flash({ tone: "bad", text: errorCode(err) === "VALIDATION" && String((err as { data?: { detail?: string } }).data?.detail) === "CHANGE_REQUEST_REQUIRED" ? "לאחר הזמנה, שינוי תאריך או מקום מתבצע דרך בקשת שינוי בעמוד ההזמנה." : heError(err) });
    } finally { setBusy(false); }
  }
  const reload = () => { setF(null); setConflict(false); };
  const onAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTask.trim() || !eventId) return;
    try { await addTask({ eventId, title: newTask, kind: "task" }); setNewTask(""); } catch (err) { flash({ tone: "bad", text: heError(err) }); }
  };

  return (
    <div className="stack">
      <div className="row between"><h1>תכנון האירוע</h1><div className="row"><Link className="btn secondary sm" href="/planner">לפורטל התכנון</Link><Link className="btn secondary sm" href="/planner/timeline">סדר יום</Link></div></div>
      {node}
      {conflict ? <Notice tone="bad" live>{heError({ data: { code: "REVISION_CONFLICT" } })} <Btn variant="secondary" onClick={reload}>טעינה מחדש</Btn></Notice> : null}
      <div className="planner-grid">
      <form className="card stack" onSubmit={save} noValidate>
        <h2>פרטי האירוע</h2>
        <Field label="שם הבר מצווה">{(p) => <input {...p} type="text" value={f.boyName} onChange={(e) => set("boyName", e.target.value)} />}</Field>
        <div className="grid cols-2">
          <Field label="מבוגרים">{(p) => <input {...p} type="number" min={1} value={f.adults} onChange={(e) => set("adults", e.target.value)} />}</Field>
          <Field label="ילדים">{(p) => <input {...p} type="number" min={0} value={f.children} onChange={(e) => set("children", e.target.value)} />}</Field>
        </div>
        <p className="note-line">בשמירה, מספר המנות בארוחת הבוקר ומספר המשתתפים באטרקציה שבסל מתעדכנים אוטומטית לפי מספר האורחים.</p>
        <Field label="מקום הטקס">{(p) => (
          <select {...p} value={f.location} onChange={(e) => set("location", e.target.value as typeof f.location)}>
            <option value="undecided">טרם הוחלט</option><option value="kotel">רחבת הכותל המערבי</option><option value="ezratIsrael">עזרת ישראל, ללא הפרדה בין גברים לנשים</option>
          </select>)}</Field>
        <div className="grid cols-2">
          <Field label="תאריך" hint="ניתן לקיים עלייה לתורה בימי שני וחמישי ובראש חודש בלבד (בהם מוציאים ספר תורה)">{(p) => <input {...p} type="date" value={f.date} onChange={(e) => set("date", e.target.value)} />}</Field>
          <Field label="שעת הטקס" hint="בכותל ניתן לקיים טקס עלייה לתורה עד השעה 14:00, ובמתחם עזרת ישראל עד לשעת השקיעה">{(p) => <input {...p} type="time" value={f.time} onChange={(e) => set("time", e.target.value)} />}</Field>
        </div>
        {schedule && (f.date || schedule.dateReasons.length) ? (
          schedule.ok ? (
            <Notice tone="ok">התאריך והשעה מתאימים{schedule.hebrewDate ? `, ${schedule.hebrewDate}` : ""}{schedule.holidays.length ? `, ${schedule.holidays.join(", ")}` : ""}.</Notice>
          ) : (
            <Notice><ul style={{ margin: 0, paddingInlineStart: 18 }}>{[...schedule.dateReasons, ...schedule.timeReasons].map((r) => <li key={r}>{heReason(r)}</li>)}</ul></Notice>
          )
        ) : null}
        <Field label="עיר יציאה (להסעה)">{(p) => <input {...p} type="text" value={f.departureCity} onChange={(e) => set("departureCity", e.target.value)} />}</Field>
        <Field label="צרכים מיוחדים">{(p) => <textarea {...p} value={f.specialNeeds} onChange={(e) => set("specialNeeds", e.target.value)} />}</Field>
        <Field label="איך אתם מדמיינים את יום הבר מצווה שלכם?">{(p) => <textarea {...p} value={f.goals} onChange={(e) => set("goals", e.target.value)} />}</Field>
        <h2>הערות</h2>
        <Field label="הערות">{(p) => <textarea {...p} value={f.notes} onChange={(e) => set("notes", e.target.value)} />}</Field>
        <div className="row"><Btn type="submit" busy={busy} icon="success">שמירת שינויים</Btn></div>
      </form>

      <div className="stack">
      <section className="card stack" aria-labelledby="bring">
        <h2 id="bring">מה להביא איתכם</h2>
        <ul className="plain-list">{BRING_LIST.must.map((i) => <li key={i}>{i}</li>)}</ul>
        <h3>דברים קטנים שעושים הבדל גדול</h3>
        <ul className="plain-list">{BRING_LIST.small.map((i) => <li key={i}>{i}</li>)}</ul>
      </section>

      {wa ? <section className="card stack"><h2>שאלות?</h2><p><a href={wa} target="_blank" rel="noopener noreferrer">כתבו לנו בוואטסאפ</a></p></section> : null}

      <section className="card stack" aria-labelledby="tasks">
        <h2 id="tasks">משימות וציוד</h2>
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }} className="stack">
          {data.tasks.map((t) => (
            <li key={t._id} className="row between">
              <label className="check">
                <input type="checkbox" checked={!!t.completedAt} onChange={(e) => setDone({ taskId: t._id as Id<"tasks">, done: e.target.checked }).catch((err) => flash({ tone: "bad", text: heError(err) }))} />
                <span style={t.completedAt ? { textDecoration: "line-through", color: "var(--ink2)" } : undefined}>{t.title} {t.kind === "equipment" ? <span className="tag">ציוד</span> : null}</span>
              </label>
              <button className="btn ghost" onClick={() => delTask({ taskId: t._id }).catch((err) => flash({ tone: "bad", text: heError(err) }))}>מחיקה<span className="sr-only"> {t.title}</span></button>
            </li>
          ))}
        </ul>
        <form className="row" onSubmit={onAdd}>
          <div style={{ flex: 1, minWidth: 220 }}><Field label="משימה חדשה">{(p) => <input {...p} type="text" value={newTask} onChange={(e) => setNewTask(e.target.value)} />}</Field></div>
          <Btn type="submit" variant="secondary" icon="plus">הוספה לתכנון</Btn>
        </form>
      </section>
      </div>
      </div>
    </div>
  );
}
export default function Page() { return <AuthGate><Body /></AuthGate>; }
