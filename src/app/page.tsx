"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SiteVideo } from "@/components/Media";
import { ABOUT_VIDEO } from "@/lib/service-media";
import { useOffers } from "@/lib/offers";
import { ils } from "@/lib/format";
import { useReveal } from "@/lib/useReveal";
import { HeroFilm, MyDayBar, useMyDay } from "@/components/MyDay";

const PATHS = [
  {
    id: "self", href: "/planner", no: "01", kicker: "המסלול העצמאי", title: "תכנון עצמאי",
    price: "free", cta: "מתחילים לתכנן",
    text: "בונים את היום שלכם, בקצב שלכם.",
    img: "scribe-experience", alt: "נער בר מצווה כותב אותיות בקולמוס בחוויית הסת״ם",
  },
  {
    id: "packages", href: "/packages", no: "02", kicker: "חבילות מוכנות", title: "חבילות בר מצווה",
    price: "packages", cta: "מגלים את החבילות",
    text: "בוחרים חבילה ויוצאים לדרך.",
    img: "procession", alt: "תהלוכת בר מצווה בעיר העתיקה: נגנים, שופרות וחופה לבנה",
  },
  {
    id: "bespoke", href: "/production", no: "03", kicker: "הפקה אישית עם שבתי", title: "הפקה אישית",
    price: "bespoke", cta: "מתכננים עם שבתי",
    text: "שבתי מתכנן ומפיק הכל עבורכם.",
    img: "ezrat-israel", alt: "טקס עלייה לתורה משפחתי בעזרת ישראל",
  },
];

const MORNING = [
  { time: "09:30", title: "תהלוכה מוזיקלית", text: "תהלוכת נגנים משער האשפות ועד הכניסה לכותל, עם שופרות, שירים וריקודים.", image: "morning-procession", alt: "תהלוכת נגנים ומשפחה בדרך לכותל" },
  { time: "10:00", title: "התארגנות לטקס", text: "הכוונת המשפחה והכנת חתן בר המצווה להנחת תפילין ולקריאה בתורה.", image: "morning-preparation", alt: "המשפחה מתארגנת לטקס ברחבת הכותל" },
  { time: "10:10", title: "טקס עלייה לתורה", text: "הנחת תפילין, קריאה בתורה, שירים, תפילות וברכות.", image: "morning-torah", alt: "טקס העלייה לתורה בכותל" },
  { time: "11:00", title: "ברכות ותמונות משפחתיות", text: "זמן משפחתי לברכות, חיבוקים ותמונות ברחבת הכותל.", image: "morning-family", alt: "ברכות ותמונות של משפחת חתן בר המצווה" },
];

const FAQ = [
  { q: "האם התכנון באתר עולה כסף?", a: "לא. פורטל התכנון והקורס פתוחים ללא עלות, גם בלי הרשמה. משלמים רק על שירותים שבוחרים להזמין." },
  { q: "מה ההבדל בין שלושת המסלולים?", a: "בתכנון העצמאי אתם מפיקים את היום בעצמכם. בחבילות אנחנו איתכם יד ביד, במחיר קבוע מראש. בהפקה האישית שבתי מתכנן ומנהל את האירוע עבורכם." },
  { q: "מה מקבלים ללא עלות כשמתכננים לבד?", a: "רב שמנחה את הטקס בכותל ומסייע בעלייה לתורה, אפשרות לארגון שאטלים מחניון ממילא, ושיחת ייעוץ עם ד״ר בר מצווה. הכל מופיע בראש פורטל התכנון." },
  { q: "איך מזמינים מסעדה?", a: "בעמוד המסעדות רואים את כל התפריטים והמחירים, ומתאמים איתנו בוואטסאפ. שירות הלקוחות בודק את הזמינות והמחיר מול המסעדה." },
];

export default function Home() {
  useReveal([]);
  const { day, save } = useMyDay();
  const offers = useOffers();
  const full = offers?.packages.find((p) => p.id === "extended");
  // המחיר מגיע מהשרת; עד שנטען נשמר מקום לשורה כדי שהכרטיס לא יקפוץ
  const price = (p: string) => p === "free" ? "תכנון בחינם" : p === "packages" ? (offers ? `החל מ־${ils(Math.min(...offers.packages.map((x) => x.priceAgorot)))}` : " ") : p === "bespoke" ? (offers ? `החל מ־${ils(offers.bespokeFromAgorot)}` : " ") : p;

  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const items = Array.from(listRef.current?.querySelectorAll<HTMLElement>("li[data-i]") ?? []);
    if (!items.length || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) setActive(Number((en.target as HTMLElement).dataset.i));
    }, { rootMargin: "-46% 0px -46% 0px", threshold: 0 });
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  const now = MORNING[Math.min(active, MORNING.length - 1)];

  return (
    <>
      <section className="journey" aria-labelledby="h1">
        <div className="journey-sky" aria-hidden />
        <HeroFilm />
        <div className="wrap journey-in">
          <div className="journey-head">
            <p className="journey-welcome">ברוכים הבאים לדוקטור בר מצווה</p>
            <h1 id="h1">{day?.name ? <>המסע לבר מצווה של <strong className="journey-child">{day.name}</strong></> : <>המסע לבר המצווה שלכם</>}<span className="jhl">מתחיל כאן</span></h1>
            <p className="journey-sub">מהפקה עצמאית בחינם ועד חוויה אישית עם מפיק</p>
            <MyDayBar day={day} save={save} />
            <p className="journey-invite">בחרו את המסלול שלכם</p>
          </div>
          <svg className="journey-branch" viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden focusable="false">
            <path className="jb-arm jb-trunk" d="M500 0 V40" pathLength={1} />
            <path className="jb-arm jb-1" d="M500 40 C500 92 833 58 833 120" pathLength={1} />
            <path className="jb-arm jb-2" d="M500 40 V120" pathLength={1} />
            <path className="jb-arm jb-3" d="M500 40 C500 92 167 58 167 120" pathLength={1} />
            <circle className="jb-node" cx="833" cy="117" r="3.4" />
            <circle className="jb-node" cx="500" cy="117" r="3.4" />
            <circle className="jb-node" cx="167" cy="117" r="3.4" />
          </svg>
          <ul className="path-grid">
            {PATHS.map((p, i) => (
              <li key={p.id} className={`path path-${p.id}${p.id === "bespoke" ? " gold" : ""}`} style={{ ["--i" as string]: i }}>
                <Link className="path-link" href={p.href} aria-label={`${p.title}, ${p.cta}`}>
                  <span className="path-media">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/assets/photos/${p.img}.webp`} alt={p.alt} fetchPriority="high" decoding="async" />
                    <span className="path-scrim" aria-hidden />
                    <span className="path-no" aria-hidden>{p.no}</span>
                  </span>
                  <span className="path-body">
                    <span className="path-kicker">{p.kicker}</span>
                    <span className="path-title">{p.title}</span>
                    <span className="path-price">{price(p.price)}</span>
                    <span className="path-text">{p.text}</span>
                    <span className="path-cta">
                      {p.cta}
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6" /></svg>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap" aria-labelledby="course-h">
        <div className="course-band">
          <Link className="course-band-img" href="/academy" tabIndex={-1} aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/course/course-banner.webp" alt="" width={1942} height={809} loading="lazy" decoding="async" />
          </Link>
          <div className="course-band-copy">
            <p className="course-band-tag">ללא עלות ובלי הרשמה</p>
            <h2 id="course-h">קורס בר מצווה עם שבתי</h2>
            <p>שיעורי וידאו קצרים, מהצעד הראשון ועד היום שאחרי. כך מגיעים לבר המצווה מוכנים.</p>
            <Link className="btn primary big" href="/academy">לצפייה בקורס</Link>
          </div>
        </div>
      </section>

      <section className="mo" aria-labelledby="mo-h">
        <div className="wrap mo-in">
          <div className="mo-stage" aria-hidden>
            {MORNING.map((s, i) => {
              return (
                <figure key={s.time + s.title} className="mo-shot" data-kind="photo" data-on={i === active}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/assets/revisions/${s.image}.webp`} alt="" loading={i < 2 ? "eager" : "lazy"} decoding="async" />
                </figure>
              );
            })}
            <span className="mo-pool" />
            <span className="mo-clock">{now?.time}</span>
            <span className="mo-step">{now?.title}</span>
          </div>

          <div className="mo-copy">
            <div className="mo-head">
              <h2 id="mo-h">הבוקר בכותל, לפי הסדר</h2>
              <p>מהתהלוכה ועד הברכות ברחבה. השעות לדוגמה ומותאמות לכל משפחה.</p>
            </div>
            <ol className="mo-list" ref={listRef}>
              {MORNING.map((s, i) => {
                  return (
                  <li key={s.time + s.title} data-i={i} data-on={i === active} data-peak={s.image === "morning-torah" || undefined}>
                    <span className="mo-time">{s.time}</span>
                    <div className="mo-text">
                      <h3>{s.title}</h3>
                      <p>{s.text}</p>
                    </div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="mo-thumb" data-kind="photo" src={`/assets/revisions/${s.image}.webp`} alt={s.alt} loading="lazy" decoding="async" />
                  </li>
                );
              })}
            </ol>
            {full ? (
              <details className="mo-more">
                <summary className="btn secondary">לצפייה בלו״ז המורחב</summary>
                <p>יום מלא, כמו בחבילת {full.name.replace(/^חבילת /, "")}:</p>
                <ol className="sched">
                  {full.schedule.map((s) => <li key={s.time + s.title}><span className="time">{s.time}</span><div><b>{s.title}</b><p>{s.text}</p></div></li>)}
                </ol>
                <p className="muted">{full.scheduleNote}</p>
              </details>
            ) : null}
          </div>
        </div>
      </section>

      <section className="story2" aria-labelledby="story-h">
        <div className="wrap story2-in">
          <div className="story2-copy reveal">
            <h2 id="story-h">צוות דוקטור בר מצווה ילווה אתכם</h2>
            <p className="story2-lead">שבתי איזנשטט הקים את דוקטור בר מצווה בשנת 2008, אחרי שראה כמה אירוע בר מצווה אחד מלווה נער לאורך כל חייו.</p>
            <blockquote className="story2-quote">
              <p>חוויית בר מצווה בלתי נשכחת בכותל, לילד ולמשפחתו.</p>
              <footer>המשפט ששבתי כתב כשפתח את העסק</footer>
            </blockquote>
            <div className="btn-row">
              <Link className="btn secondary" href="/about">הסיפור המלא</Link>
              <Link className="btn ghost" href="/academy">לקורס החינמי</Link>
            </div>
          </div>
          <div className="story2-video reveal" style={{ ["--d" as string]: 2 }}>
            <SiteVideo id={ABOUT_VIDEO.id} start={ABOUT_VIDEO.start} title="סרטון: צוות ד״ר בר מצווה ביום בר מצווה בכותל" />
          </div>
        </div>
      </section>

      <section className="wrap faq" aria-labelledby="faq">
        <div className="faq-head">
          <h2 id="faq">שאלות שמשפחות שואלות</h2>
          <p>לא מצאתם תשובה? <Link href="/production#tell">השאירו פרטים</Link> ונחזור אליכם.</p>
        </div>
        <div>
          {FAQ.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="cp" aria-labelledby="cp-h">
        <div className="wrap cp-in">
          <h2 id="cp-h">מאיפה מתחילים?</h2>
          <ul className="cp-list">
            {PATHS.map((p) => (
              <li key={p.id} className={p.id === "bespoke" ? "gold" : undefined}>
                <Link href={p.href} className="cp-item">
                  <span className="cp-dot" aria-hidden />
                  <span className="cp-title">{p.title}</span>
                  <span className="cp-price">{price(p.price)}</span>
                  <span className="cp-cta">{p.cta}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
