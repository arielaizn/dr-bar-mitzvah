"use client";
import { useState } from "react";
import { VideoPlayer } from "./VideoPlayer";

/** וידאו מתארח באתר (public/assets/videos), מוצג רק בנגן המותאם. */
export function SiteVideo({ id, title, start }: { id: string; title: string; start?: number }) {
  return <VideoPlayer src={`/assets/videos/${id}.mp4`} poster={`/assets/videos/${id}.webp`} title={title} start={start} />;
}

/** סרט מ־Vimeo בתוך האתר: פוסטר עם כפתור ניגון, והנגן נטען רק בלחיצה. */
export function VimeoFilm({ id, title, poster, vertical }: { id: string; title: string; poster: string; vertical?: boolean }) {
  const [on, setOn] = useState(false);
  return (
    <div className={`vfilm${vertical ? " vertical" : ""}`}>
      {on ? (
        <iframe src={`https://player.vimeo.com/video/${id}?autoplay=1&dnt=1&title=0&byline=0&portrait=0`} title={title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
      ) : (
        <button type="button" className="vfilm-poster" onClick={() => setOn(true)} aria-label={`ניגון: ${title}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poster} alt="" loading="lazy" decoding="async" />
          <span className="film-play" aria-hidden><svg viewBox="0 0 24 24" width="26" height="26"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg></span>
        </button>
      )}
    </div>
  );
}
