"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { VideoPlayer } from "@/components/VideoPlayer";
import { Btn, Loading, Notice, useFlash } from "@/components/ui";
import { heError } from "@/lib/errors";
import { useCourseProgress } from "@/lib/course-progress";
import { lessonVideoSrc } from "@/lib/course-audio";
export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const lesson = useQuery(api.course.lesson, { slug });
  const all = useQuery(api.course.list);
  const at = all ? all.findIndex((l) => l.slug === slug) : -1;
  const next = all && at >= 0 ? all[at + 1] : undefined;
  const me = useQuery(api.families.me);
  const complete = useMutation(api.course.complete);
  const progress = useCourseProgress();
  const { flash, node } = useFlash();
  const [busy, setBusy] = useState(false);
  if (lesson === undefined) return <Loading />;
  if (lesson === null) return <div className="card"><h1>השיעור עדיין בהכנה</h1><p>נציג אותו כאן לאחר שהחומר יאושר.</p><Link className="btn secondary sm" href="/academy">חזרה לקורס</Link></div>;
  const embed = lesson.video ? (lesson.video.provider === "youtube" ? `https://www.youtube-nocookie.com/embed/${lesson.video.id}` : `https://player.vimeo.com/video/${lesson.video.id}`) : null;
  return (
    <article className="stack">
      <Link className="btn secondary sm" href="/academy">חזרה לקורס</Link>
      <h1>{lesson.title}</h1>
      <p className="muted">{lesson.module}</p>
      {lesson.file?.url ? (
        <div style={{ maxWidth: 960 }}><VideoPlayer src={lessonVideoSrc(slug, lesson.file.url)} poster={lesson.file.poster ?? undefined} title={lesson.title} /></div>
      ) : embed ? (
        <div style={{ aspectRatio: "16 / 9", maxWidth: 840 }}>
          <iframe src={embed} title={lesson.title} style={{ width: "100%", height: "100%", border: 0, borderRadius: 12 }} allow="encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        </div>
      ) : <Notice>השיעור עדיין בהכנה. נציג אותו כאן לאחר שהחומר יאושר.</Notice>}
      {lesson.summary && !lesson.summary.startsWith("שיעור וידאו מתוך") ? <p>{lesson.summary}</p> : null}
      {lesson.downloads.length ? (
        <ul>{lesson.downloads.map((d) => (d.url ? <li key={d.title}><a href={d.url}>הורדת קובץ: {d.title}</a></li> : <li key={d.title}>{d.title} (זמין לאחר כניסה)</li>))}</ul>
      ) : null}
      {node}
      {next ? (
        <Link className="lesson-next" href={`/academy/${next.slug}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {next.poster ? <img src={next.poster} alt="" loading="lazy" decoding="async" /> : <span />}
          <span><small>השיעור הבא</small><b>{next.title}</b></span>
        </Link>
      ) : all && at === all.length - 1 ? (
        <Link className="lesson-next" href="/planner">
          <span />
          <span><small>סיימתם את הקורס</small><b>ממשיכים לבנות את היום בפורטל התכנון</b></span>
        </Link>
      ) : null}
      <div className="row">
          <Btn busy={busy} disabled={lesson.completed || progress.completed.includes(slug)} icon="success" onClick={async () => {
            if (!me?.family) { progress.complete(slug); return; }
            setBusy(true);
            try { await complete({ slug, addTask: true }); flash({ tone: "ok", text: "השיעור סומן כהושלם" + (lesson.taskTemplate ? " והמשימה נוספה לתכנון" : "") }); } catch (e) { flash({ tone: "bad", text: heError(e) }); } finally { setBusy(false); }
          }}>{lesson.completed || progress.completed.includes(slug) ? "הושלם" : "סימון כהושלם"}</Btn>
        </div>

    </article>
  );
}
