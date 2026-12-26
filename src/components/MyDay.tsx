"use client";
import { useEffect, useRef, useState } from "react";

/** ההתאמה האישית של דף הבית: שם חתן בר המצווה ותאריך האירוע. נשמר רק במכשיר של המשפחה. */
export type MyDay = { name: string; date: string };
const KEY = "bm-my-day";

export const TORAH_DATE_HINT = "ניתן לקיים עלייה לתורה בימי שני וחמישי וראש חודש בלבד.";
const CHANGE_EVENT = "bm-my-day-change";

export function useMyDay() {
  const [day, setDay] = useState<MyDay | null>(null);
  useEffect(() => {
    const read = () => {
      try {
        const raw = localStorage.getItem(KEY);
        const value = raw ? (JSON.parse(raw) as Partial<MyDay>) : null;
        const name = typeof value?.name === "string" ? value.name.trim().slice(0, 30) : "";
        const date = typeof value?.date === "string" ? value.date : "";
        setDay(name || date ? { name, date } : null);
      } catch {}
    };
    read();
    window.addEventListener(CHANGE_EVENT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(CHANGE_EVENT, read);
      window.removeEventListener("storage", read);
    };
  }, []);
  const save = (value: MyDay | null) => {
    setDay(value);
    try {
      if (value) localStorage.setItem(KEY, JSON.stringify(value));
      else localStorage.removeItem(KEY);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch {}
  };
  return { day, save };
}

type Facts = { days: number; greg: string; heb: string; parsha: string | null };

/** תאריך עברי ופרשת השבוע (לפי מנהג ארץ ישראל) לתאריך האירוע. הספרייה נטענת רק כשיש תאריך. */
function useFacts(date: string): Facts | null {
  const [facts, setFacts] = useState<Facts | null>(null);
  useEffect(() => {
    setFacts(null);
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (!m) return;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (Number.isNaN(d.getTime())) return;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const days = Math.round((d.getTime() - today.getTime()) / 86400000);
    const greg = new Intl.DateTimeFormat("he-IL", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
    let dead = false;
    import("@hebcal/core").then(({ HDate, HebrewCalendar, Locale }) => {
      if (dead) return;
      const hd = new HDate(d);
      const sedra = HebrewCalendar.getSedra(hd.getFullYear(), true).lookup(hd);
      const parsha = sedra.chag ? null : sedra.parsha.map((p) => (Locale.gettext(p, "he") ?? p).replace(/[֑-ׇ]/g, "")).join("־");
      setFacts({ days, greg, heb: hd.renderGematriya(true), parsha });
    }).catch(() => { if (!dead) setFacts({ days, greg, heb: "", parsha: null }); });
    return () => { dead = true; };
  }, [date]);
  return facts;
}

const countdown = (n: number) => n > 1 ? `עוד ${n} ימים` : n === 1 ? "מחר" : n === 0 ? "היום" : null;

export function MyDayBar({ day, save, showName }: { day: MyDay | null; save: (v: MyDay | null) => void; showName?: boolean }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const first = useRef<HTMLInputElement>(null);
  const facts = useFacts(day?.date ?? "");
  useEffect(() => { if (open) first.current?.focus(); }, [open]);
  const edit = () => { setName(day?.name ?? ""); setDate(day?.date ?? ""); setOpen(true); };
  const minDate = (() => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`; })();

  if (open) {
    return (
      <form className="myday-form" onSubmit={(e) => { e.preventDefault(); const n = name.trim(); save(n || date ? { name: n.slice(0, 30), date } : null); setOpen(false); }}>
        <label>
          <span>שם חתן בר המצווה</span>
          <input ref={first} value={name} onChange={(e) => setName(e.target.value)} maxLength={30} autoComplete="off" placeholder="למשל: נועם" />
        </label>
        <label>
          <span>תאריך האירוע, אם כבר נקבע</span>
          <input type="date" value={date} min={minDate} onChange={(e) => setDate(e.target.value)} /><small className="myday-date-help">{TORAH_DATE_HINT}</small>
        </label>
        <div className="myday-actions">
          <button type="submit" className="btn primary sm">שמירה</button>
          <button type="button" className="btn ghost sm" onClick={() => setOpen(false)}>ביטול</button>
          {day ? <button type="button" className="linklike" onClick={() => { save(null); setOpen(false); }}>הסרה</button> : null}
        </div>
        <p className="myday-note">הפרטים נשמרים רק במכשיר הזה ולא נשלחים אלינו.</p>
      </form>
    );
  }

  if (!day) {
    return (
      <button type="button" className="myday-open" onClick={edit}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3.6l2.3 5 5.4.6-4 3.7 1.1 5.4L12 15.6l-4.8 2.7 1.1-5.4-4-3.7 5.4-.6z" /></svg>
        של מי בר המצווה? התאימו את האתר אליכם
      </button>
    );
  }

  const cd = facts ? countdown(facts.days) : null;
  return (
    <div className="myday" aria-live="polite">
      {day.date && facts ? (
        <ul className="myday-facts">
          {showName && day.name ? <li className="myday-name">בר המצווה של {day.name}</li> : null}
          {cd ? <li className="myday-count">{cd}</li> : null}
          <li>{facts.greg}</li>
          {facts.heb ? <li>{facts.heb}</li> : null}
          {facts.parsha ? <li>פרשת {facts.parsha}</li> : null}
        </ul>
      ) : !day.date ? (
        <p className="myday-hint">{showName && day.name ? <b>בר המצווה של {day.name}. </b> : null}הוסיפו תאריך ונראה לכם את התאריך העברי, הפרשה והספירה לאחור.</p>
      ) : <ul className="myday-facts"><li>&nbsp;</li></ul>}
      <button type="button" className="linklike myday-edit" onClick={edit}>{day.date ? "עריכה" : "הוספת תאריך"}</button>
    </div>
  );
}

/** סרט הפתיח: תהלוכה בעיר העתיקה, שקט ובלולאה. נעצר מחוץ למסך, ולא מתנגן כשהמשתמש ביקש פחות תנועה. */
export function HeroFilm() {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { v.pause(); v.removeAttribute("autoplay"); return; }
    v.muted = true;
    const play = () => { v.play().catch(() => {}); };
    if (!("IntersectionObserver" in window)) { play(); return; }
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) play(); else v.pause(); }, { threshold: 0.05 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <div className="journey-film" aria-hidden>
      <video ref={ref} autoPlay muted loop playsInline preload="metadata" poster="/assets/hero/procession.webp" tabIndex={-1} disablePictureInPicture>
        <source src="/assets/hero/procession.mp4" type="video/mp4" />
      </video>
    </div>
  );
}

/** רצועת ההתאמה האישית לעמודים הפנימיים: אותו שם ואותו תאריך שנשמרו בדף הבית. */
export function MyDayStrip() {
  const { day, save } = useMyDay();
  return <div className="myday-strip"><MyDayBar day={day} save={save} showName /></div>;
}
