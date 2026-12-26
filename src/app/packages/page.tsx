"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { LeadForm } from "@/components/LeadForm";
import { useOffers, type Pkg } from "@/lib/offers";
import { Loading, PageHero } from "@/components/ui";
import { ils } from "@/lib/format";
import { MyDayStrip } from "@/components/MyDay";

/** ״יד ביד אתכם״: מה הצוות עושה בשטח בכל חבילה (מסמך התיקונים 29.11). */
const HAND_IN_HAND: Record<string, string[]> = {
  basic: [
    "רישום והכוונה לשאטלים.",
    "דייל אישי יקבל את המשפחה בחניון קרתא ויכוון לשאטלים.",
    "נציג יקבל אתכם בארוחת הבוקר וילווה אתכם לאורך יום בר המצווה.",
  ],
  extended: [
    "מפיק שמקבל את המשפחה בתחילת ארוחת הבוקר ומלווה אותה עד לסיום היום בירושלים.",
    "ליווי צמוד וניהול האירוע בפועל.",
    "כתובת מקצועית אחת לאורך כל תקופת התכנון, לרבות בחירת המסעדה והספקים, ובמהלך יום האירוע.",
  ],
};

/** רכיבי החבילה המורחבת שאין בחבילת הבסיס; מודגשים בצבע אחר. */
const EXTRA = new Set([
  "פגישת תכנון אישית עם המשפחה והתאמת מהלך היום לחתן בר המצווה ולאורחים",
  "בניית לו״ז מפורט ותיאום ספקי החבילה ונותני השירות",
  "ניהול התחבורה, האירוח, התהלוכה וטקס העלייה לתורה",
  "מפיק שמקבל את המשפחה בתחילת ארוחת הבוקר ומלווה אותה עד לסיום היום בירושלים",
  "ליווי צמוד וניהול האירוע בפועל",
  "כתובת מקצועית אחת לאורך כל תקופת התכנון, לרבות בחירת המסעדה והספקים, ובמהלך יום האירוע",
  "אוטובוס תיירים מרווח, 50 מקומות, ממרכז הארץ, צמוד למשפחה לאורך כל היום",
  "ארוחת בוקר ישראלית במתחם גן הכותל, סמוך לשער האשפות",
  "שלושה נגנים מקצועיים: תוף ג׳מבה, גיטרה וסקסופון",
  "שלושה שופרות וחופה לבנה לחתן בר המצווה ולהוריו",
  "פייטן מנחה לתהלוכה",
  "טקס הפרחת בלונים עם ברכות ומשאלות",
  "רגע אישי לתפילה ולהטמנת פתק בכותל",
]);
const extra = (text: string) => (EXTRA.has(text) ? "extra" : undefined);

const ROWS: { label: string; get: (p: Pkg) => string }[] = [
  { label: "מה במרכז החבילה", get: (p) => p.compare.core },
  { label: "הגעה והסעה", get: (p) => p.compare.transport },
  { label: "כיבוד וארוחה", get: (p) => p.compare.food },
  { label: "ניהול היום", get: (p) => p.compare.management },
  { label: "מספר משתתפים", get: (p) => `עד ${p.maxGuests}. כמות גדולה יותר מחייבת בדיקה ותמחור נוסף.` },
];

export default function Page() {
  const offers = useOffers();
  const [picked, setChosen] = useState<string | null>(null);
  const formRef = useRef<HTMLElement>(null);
  const pick = (id: string) => {
    setChosen(id);
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      formRef.current?.querySelector<HTMLElement>("input[type=text]")?.focus({ preventScroll: true });
    });
  };
  if (!offers) return <Loading label="טוענים את החבילות…" />;
  const PACKAGES = offers.packages;
  const chosen = picked && PACKAGES.some((p) => p.id === picked) ? picked : PACKAGES[0].id;
  return (
    <div className="pkg-page">
      <PageHero kicker="חבילות מוכנות" title="חבילות בר מצווה למי שמחפש ראש שקט"><MyDayStrip /></PageHero>

      <ol className="pkg-ladder" aria-label="ההבדל בין המסלולים">
        {PACKAGES.map((p) => <li key={p.id} className="on"><b>{p.name}</b><span>אנחנו איתכם יד ביד. {p.compare.management}</span></li>)}
      </ol>

      <ul className="pkg-grid">
        {PACKAGES.map((p) => (
          <li key={p.id} className="pkg">
            <div className="pkg-head">
              <h2>{p.name}</h2>
              <p className="pkg-tag">{p.tagline}</p>
              <p className="pkg-price"><b>{ils(p.priceAgorot)}</b></p>
              <p className="pkg-guests">עד {p.maxGuests} משתתפים</p>
            </div>
            {p.id === "extended" ? <p className="extra-key">מודגש בזהב: מה שלא כלול בחבילת הבסיס</p> : null}
            {HAND_IN_HAND[p.id] ? (
              <div className="pkg-hand">
                <h3>יד ביד אתכם</h3>
                <ul className="ticks">{HAND_IN_HAND[p.id].map((t) => <li key={t} className={extra(t)}>{t}</li>)}</ul>
              </div>
            ) : null}
            <dl className="pkg-rows">
              {ROWS.filter((r) => p.id !== "basic" || r.label !== "כיבוד וארוחה").map((r) => (
                <div key={r.label}><dt>{r.label}</dt><dd className={p.id === "extended" && r.label !== "מספר משתתפים" ? "extra" : undefined}>{r.get(p)}</dd></div>
              ))}
            </dl>
            <button type="button" className="btn primary" onClick={() => pick(p.id)}>בדקו זמינות<span className="sr-only"> ל{p.name}</span></button>
          </li>
        ))}
      </ul>

      {PACKAGES.map((p) => (
        <section key={p.id} className="pkg-detail" aria-labelledby={`d-${p.id}`}>
          <h2 id={`d-${p.id}`}>{p.name}: כל הפרטים</h2>
          <p className="lead-s">{p.summary}</p>
          <details open={p.id === "basic" || p.id === "extended" || undefined}>
            <summary>מה כלול בחבילה</summary>
            {p.id === "extended" ? <p className="extra-key">מודגש בזהב: מה שלא כלול בחבילת הבסיס</p> : null}
            {p.included.map((g) => (
              <div key={g.title} className="stack">
                {p.included.length > 1 ? <h3>{g.title}</h3> : null}
                <ul className="ticks">{g.items.map((i) => <li key={i} className={p.id === "extended" ? extra(i) : undefined}>{i}</li>)}</ul>
              </div>
            ))}
          </details>
          {p.id === "basic" ? (
            <details>
              <summary>מה לא כלול בחבילה</summary>
              <ul className="ticks dots"><li>{p.compare.food}</li><li>{p.compare.media}</li><li>אוטובוס צמוד לכל היום</li></ul>
              <p>{p.responsibility?.note}</p>
            </details>
          ) : null}
          <details>
            <summary>לו״ז לדוגמה</summary>
            <ol className="sched">
              {p.schedule.map((s) => <li key={s.time + s.title}><span className="time">{s.time}</span><div><b>{s.title}</b><p>{s.text}</p></div></li>)}
            </ol>
            <p className="muted">{p.scheduleNote}</p>
          </details>
          {p.responsibility ? (
            <details>
              <summary>חלוקת האחריות</summary>
              <div className="grid cols-2">
                <div className="stack"><h3>באחריותנו</h3><ul className="ticks">{p.responsibility.ours.map((i) => <li key={i}>{i}</li>)}</ul></div>
                <div className="stack"><h3>באחריות המשפחה</h3><ul className="ticks dots">{p.responsibility.family.map((i) => <li key={i}>{i}</li>)}</ul></div>
              </div>
              {p.id !== "basic" ? <p className="muted">{p.responsibility.note}</p> : null}
            </details>
          ) : null}
          <details>
            <summary>תוספות לבחירה</summary>
            <ul className="addons">
              {p.addons.map((a) => <li key={a.title}><div><b>{a.title}</b>{a.text ? <p>{a.text}</p> : null}</div><span className="price">{a.price}</span></li>)}
            </ul>
            <p className="muted">{p.addonsNote}</p>
          </details>
          <details>
            <summary>תנאי סגירה והבהרות</summary>
            <ul className="ticks dots">{[...p.terms, ...p.notes].map((i) => <li key={i}>{i}</li>)}</ul>
          </details>
          <div><button type="button" className="btn secondary" onClick={() => pick(p.id)}>בדקו זמינות ל{p.name}</button></div>
        </section>
      ))}

      <section className="lead-box" id="availability" ref={formRef} aria-labelledby="av-h">
        <div className="stack">
          <h2 id="av-h">בדיקת זמינות</h2>
          <p className="lead-s">משאירים פרטים, ואנחנו בודקים את התאריך וחוזרים אליכם. התאריך נשמר רק אחרי חתימה על ההסכם ותשלום המקדמה.</p>
        </div>
        <LeadForm track="package" packages={PACKAGES} packageId={chosen} onPackageChange={setChosen} />
      </section>
    </div>
  );
}
