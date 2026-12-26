"use client";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Loading, PageHero } from "@/components/ui";
import { SiteVideo, VimeoFilm } from "@/components/Media";
import { useCourseProgress } from "@/lib/course-progress";
import { EVENT_FILMS, KOTEL_FILM } from "@/lib/service-media";

type Lesson = NonNullable<ReturnType<typeof useQuery<typeof api.course.list>>>[number];

export default function Page() {
  const lessons = useQuery(api.course.list);
  const { completed } = useCourseProgress();

  // היחידות לפי סדר ההופעה, וכל שיעור תחת היחידה שלו
  const units: { name: string; items: Lesson[] }[] = [];
  for (const l of lessons ?? []) {
    const u = units.find((x) => x.name === l.module);
    if (u) u.items.push(l); else units.push({ name: l.module, items: [l] });
  }
  const done = (lessons ?? []).filter((l) => l.completed || completed.includes(l.slug)).length;
  const total = lessons?.length ?? 0;

  return (
    <div className="course">
      <PageHero
        title="קורס בר מצווה, בחינם"
        lead="שיעורי וידאו קצרים עם שבתי, מהצעד הראשון ועד היום שאחרי. כל שיעור מסתיים בתוצר שנכנס לתכנון המשפחתי."
      >
        {total ? (
          <div className="course-progress">
            <span>השלמתם {done} מתוך {total} שיעורים</span>
            <span className="meter" aria-hidden><span style={{ width: `${Math.round((done / total) * 100)}%` }} /></span>
          </div>
        ) : null}
      </PageHero>

      {lessons === undefined ? <Loading label="טוענים את השיעורים…" /> : lessons.length === 0 ? (
        <div className="card"><h2>השיעורים עדיין בהכנה</h2><p>נציג אותם כאן לאחר שהחומר יאושר.</p></div>
      ) : (
        units.map((u, ui) => (
          <section key={u.name} className="course-unit" aria-labelledby={`unit-${ui}`}>
            <header className="course-unit-head">
              <h2 id={`unit-${ui}`}>{u.name}</h2>
              <span className="muted">{u.items.length === 1 ? "שיעור אחד" : `${u.items.length} שיעורים`}</span>
            </header>
            <ul className="course-grid">
              {u.items.map((l) => (
                <li key={l.slug}>
                  <Link className="lesson" href={`/academy/${l.slug}`}>
                    <span className="lesson-poster">
                      {l.poster ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={l.poster} alt="" loading="lazy" decoding="async" />
                      ) : null}
                      <span className="lesson-play" aria-hidden><svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg></span>
                      {l.durationSeconds ? <span className="lesson-len">{Math.max(1, Math.round(l.durationSeconds / 60))} דק׳</span> : null}
                      {l.completed || completed.includes(l.slug) ? <span className="lesson-done">נצפה</span> : null}
                    </span>
                    <span className="lesson-title">{l.title}</span>
                    {l.summary && !l.summary.startsWith("שיעור וידאו מתוך") ? <span className="lesson-sum">{l.summary}</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
      <section className="course-films" aria-labelledby="cf-h">
        <header className="course-unit-head"><h2 id="cf-h">רואים את המקום לפני שמתכננים</h2></header>
        <div className="course-films-grid">
          <figure><SiteVideo id="4byTQp_VjDc" title="סרטון: טקס בעזרת ישראל" /><figcaption>עזרת ישראל: טקס משפחתי ללא הפרדה</figcaption></figure>
          <figure><VimeoFilm {...KOTEL_FILM} /><figcaption>בר מצווה ברחבת הכותל</figcaption></figure>
        </div>
        <h3 className="course-films-sub">אירוע כוכב או אירוע תחנות? ההבדל, בסרטונים</h3>
        <div className="course-films-grid">
          <figure><VimeoFilm {...EVENT_FILMS.star} /><figcaption>אירוע כוכב: החגיגה כולה במתחם אחד</figcaption></figure>
          <figure><VimeoFilm {...EVENT_FILMS.stations} /><figcaption>אירוע תחנות: טקס בתוך יום של טיול וחוויה</figcaption></figure>
        </div>
        <p className="muted"><Link href="/production">לפרטים על אירועי כוכב ותחנות בהפקה אישית</Link></p>
      </section>
    </div>
  );
}
