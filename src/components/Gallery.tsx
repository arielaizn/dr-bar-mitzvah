"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { GalleryItem } from "@/lib/galleries";

const mmss = (s?: number) => (s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}` : "");
const posterOf = (it: GalleryItem) => (it.type === "image" ? it.thumb : it.poster);

/** גלריית תמונות: פסיפס, 12 ראשונות ואז "להצגת כולן"; לחיצה פותחת צפייה במסך מלא. */
export function PhotoGallery({ items, initial = 12, label }: { items: GalleryItem[]; initial?: number; label: string }) {
  const [all, setAll] = useState(items.length <= initial + 3);
  const [open, setOpen] = useState<number | null>(null);
  const shown = all ? items : items.slice(0, initial);
  return (
    <div className="gal-wrap">
      <ul className="gal" aria-label={label}>
        {shown.map((it, i) => (
          <li key={posterOf(it)}>
            <button type="button" className="gal-tile" onClick={() => setOpen(i)} aria-label={`הגדלת תמונה ${i + 1} מתוך ${items.length}${it.caption ? `: ${it.caption}` : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={posterOf(it)} alt={it.alt} width={it.w} height={it.h} loading="lazy" decoding="async" />
              {it.caption ? <span className="gal-cap">{it.caption}</span> : null}
            </button>
          </li>
        ))}
      </ul>
      {!all ? <button type="button" className="btn secondary gal-more" onClick={() => setAll(true)}>להצגת כל {items.length} התמונות</button> : null}
      {open !== null ? <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} label={label} /> : null}
    </div>
  );
}

/** ספריית סרטים: כרטיסי פוסטר עם שם ומשך; הסרט מתנגן בתוך האתר. */
export function FilmGallery({ items, label }: { items: GalleryItem[]; label: string }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <ul className="films" aria-label={label}>
        {items.map((it, i) => (
          <li key={posterOf(it)}>
            <button type="button" className="film" onClick={() => setOpen(i)}>
              <span className="film-poster">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={posterOf(it)} alt="" loading="lazy" decoding="async" />
                <span className="film-play" aria-hidden><svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg></span>
                {"duration" in it && it.duration ? <span className="film-len">{mmss(it.duration)}</span> : null}
              </span>
              <span className="film-title">{it.caption ?? it.alt}</span>
            </button>
          </li>
        ))}
      </ul>
      {open !== null ? <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} label={label} /> : null}
    </>
  );
}

/** כפתור שפותח גלריה במסך מלא (ליד מוצר בפורטל התכנון). */
export function GalleryButton({ items, label, className = "btn ghost sm" }: { items: GalleryItem[]; label: string; className?: string }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!items.length) return null;
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(0)}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="3.5" y="5" width="17" height="14" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="M20.5 16l-5-5-8 8" /></svg>
        {label} ({items.length})
      </button>
      {open !== null ? <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} label={label} /> : null}
    </>
  );
}

function Lightbox({ items, index, onIndex, onClose, label }: { items: GalleryItem[]; index: number; onIndex: (i: number) => void; onClose: () => void; label: string }) {
  const it = items[index];
  const closeRef = useRef<HTMLButtonElement>(null);
  const startX = useRef<number | null>(null);
  const go = useCallback((d: number) => onIndex((index + d + items.length) % items.length), [index, items.length, onIndex]);

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => { root.style.overflow = prev; back?.focus?.({ preventScroll: true }); };
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") go(1);   // בעברית "הבא" נמצא משמאל
      else if (e.key === "ArrowRight") go(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, onClose]);
  // טעינה מוקדמת של התמונות השכנות
  useEffect(() => {
    for (const d of [1, -1]) {
      const n = items[(index + d + items.length) % items.length];
      if (n?.type === "image") { const im = new Image(); im.src = n.src; }
    }
  }, [index, items]);

  const ratio = it.w / it.h;
  const box = { aspectRatio: `${it.w} / ${it.h}`, width: `min(94vw, calc(80svh * ${ratio.toFixed(4)}))` };
  const many = items.length > 1;

  return createPortal(
    <div className="lb" role="dialog" aria-modal="true" aria-label={label} onClick={onClose}
      onPointerDown={(e) => { startX.current = e.clientX; }}
      onPointerUp={(e) => { if (startX.current === null || !many) return; const dx = e.clientX - startX.current; startX.current = null; if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1); }}>
      <div className="lb-top" onClick={(e) => e.stopPropagation()}>
        {many ? <span className="lb-count" aria-live="polite">{index + 1} / {items.length}</span> : <span />}
        <button ref={closeRef} type="button" className="lb-btn" onClick={onClose} aria-label="סגירה">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      <figure className="lb-stage" onClick={(e) => e.stopPropagation()}>
        <div className="lb-media" style={box}>
          {it.type === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={it.src} src={it.src} alt={it.alt} />
          ) : it.type === "video" ? (
            <video key={it.src} src={it.src} poster={it.poster} controls autoPlay playsInline preload="metadata" aria-label={it.alt} />
          ) : (
            <iframe key={it.id} src={`https://player.vimeo.com/video/${it.id}?${it.hash ? `h=${it.hash}&` : ""}autoplay=1&dnt=1&title=0&byline=0&portrait=0`} title={it.alt} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
          )}
        </div>
        {it.caption ? <figcaption className="lb-cap">{it.caption}</figcaption> : null}
      </figure>
      {many ? (
        <>
          <button type="button" className="lb-btn lb-prev" onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="הקודם">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
          </button>
          <button type="button" className="lb-btn lb-next" onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="הבא">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
          </button>
        </>
      ) : null}
    </div>,
    document.body,
  );
}
