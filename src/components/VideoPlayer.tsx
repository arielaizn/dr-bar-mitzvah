"use client";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
const fmt = (s: number) => {
  if (!Number.isFinite(s)) return "0:00";
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, "0")}`;
};

const I = {
  play: <path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z" />,
  pause: <path d="M7 4.5h3.2v15H7zm6.8 0H17v15h-3.2z" />,
  vol: <path d="M4 9.5v5h3.6l4.4 3.7V5.8L7.6 9.5H4zm11.2-1.3a5 5 0 0 1 0 7.6l-1.2-1.4a3.1 3.1 0 0 0 0-4.8l1.2-1.4zm2.2-2.4a8 8 0 0 1 0 12.4l-1.2-1.5a6.1 6.1 0 0 0 0-9.4l1.2-1.5z" />,
  mute: <path d="M4 9.5v5h3.6l4.4 3.7V5.8L7.6 9.5H4zm12.4.6 1.4-1.4 1.7 1.7 1.7-1.7 1.4 1.4-1.7 1.7 1.7 1.7-1.4 1.4-1.7-1.7-1.7 1.7-1.4-1.4 1.7-1.7-1.7-1.7z" />,
  full: <path d="M4 4h6v2H6v4H4V4zm10 0h6v6h-2V6h-4V4zM4 14h2v4h4v2H4v-6zm14 0h2v6h-6v-2h4v-4z" />,
  exit: <path d="M8 4h2v6H4V8h4V4zm6 0h2v4h4v2h-6V4zM4 14h6v6H8v-4H4v-2zm10 0h6v2h-4v4h-2v-6z" />,
  back: <path d="M12 5V2L7 6.5 12 11V8a6 6 0 1 1-6 6H4a8 8 0 1 0 8-9zm-1.6 5.6h-1v4.8h1v-4.8zm1.9 0h-2v.9h1v3.9h1v-4.8z" />,
};
const Ico = ({ n }: { n: keyof typeof I }) => <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden>{I[n]}</svg>;

/** נגן וידאו מותאם אישית. הקבצים מתארחים באתר עצמו; אין שום הטמעה חיצונית. */
export function VideoPlayer({ src, poster, title, start = 0 }: { src: string; poster?: string; title: string; start?: number }) {
  const wrap = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const hideT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const [buf, setBuf] = useState(0);
  const [vol, setVol] = useState(1);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [menu, setMenu] = useState(false);
  const [full, setFull] = useState(false);
  const [ui, setUi] = useState(true);
  const [scrub, setScrub] = useState<number | null>(null);
  const [wait, setWait] = useState(false);

  const poke = useCallback(() => {
    setUi(true);
    if (hideT.current) clearTimeout(hideT.current);
    hideT.current = setTimeout(() => setUi(false), 2600);
  }, []);
  useEffect(() => () => { if (hideT.current) clearTimeout(hideT.current); }, []);
  useEffect(() => {
    const h = () => setFull(document.fullscreenElement === wrap.current);
    document.addEventListener("fullscreenchange", h);
    return () => document.removeEventListener("fullscreenchange", h);
  }, []);

  const toggle = useCallback(() => {
    const v = vid.current; if (!v) return;
    if (v.paused) { void v.play(); } else v.pause();
  }, []);
  const seekTo = (t: number) => { const v = vid.current; if (v && dur) v.currentTime = Math.max(0, Math.min(dur, t)); };
  const skip = (d: number) => seekTo((vid.current?.currentTime ?? 0) + d);
  const toggleFull = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void wrap.current?.requestFullscreen?.(); };

  const ratioFrom = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  };
  const onKey = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("[data-nokey]")) return;
    const k = e.key;
    if (k === " " || k === "k") { e.preventDefault(); toggle(); }
    else if (k === "ArrowRight") { e.preventDefault(); skip(5); }
    else if (k === "ArrowLeft") { e.preventDefault(); skip(-5); }
    else if (k === "m") setMuted((m) => !m);
    else if (k === "f") toggleFull();
    else return;
    poke();
  };

  const shown = scrub ?? cur;
  const pct = dur ? (shown / dur) * 100 : 0;

  return (
    <div
      ref={wrap}
      className="vp"
      data-ui={ui || !playing ? "on" : "off"}
      data-full={full}
      dir="ltr"
      onMouseMove={poke}
      onTouchStart={poke}
      onKeyDown={onKey}
      onContextMenu={(e) => e.preventDefault()}
    >
      <video
        ref={vid}
        src={src}
        poster={poster}
        preload="metadata"
        playsInline
        controlsList="nodownload noremoteplayback"
        disableRemotePlayback
        aria-label={title}
        onClick={toggle}
        onLoadedMetadata={(e) => { setDur(e.currentTarget.duration); if (start) e.currentTarget.currentTime = start; }}
        onTimeUpdate={(e) => { setCur(e.currentTarget.currentTime); const b = e.currentTarget.buffered; if (b.length) setBuf(b.end(b.length - 1)); }}
        onProgress={(e) => { const b = e.currentTarget.buffered; if (b.length) setBuf(b.end(b.length - 1)); }}
        onPlay={() => { setPlaying(true); setStarted(true); poke(); }}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setUi(true); }}
        onWaiting={() => setWait(true)}
        onPlaying={() => setWait(false)}
        onVolumeChange={(e) => { setVol(e.currentTarget.volume); setMuted(e.currentTarget.muted); }}
      />
      {wait && playing ? <span className="vp-spin" aria-hidden /> : null}
      {!started || !playing ? (
        <button type="button" className="vp-big" onClick={toggle} aria-label={`הפעלת הסרטון: ${title}`} data-started={started}>
          <svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor" aria-hidden>{I.play}</svg>
        </button>
      ) : null}

      <div className="vp-bar" data-nokey>
        <div
          className="vp-track"
          role="slider"
          tabIndex={0}
          aria-label="התקדמות הסרטון"
          aria-valuemin={0}
          aria-valuemax={Math.round(dur)}
          aria-valuenow={Math.round(cur)}
          aria-valuetext={`${fmt(cur)} מתוך ${fmt(dur)}`}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setScrub(ratioFrom(e) * dur); }}
          onPointerMove={(e) => { if (scrub !== null) setScrub(ratioFrom(e) * dur); }}
          onPointerUp={(e) => { if (scrub !== null) { seekTo(ratioFrom(e) * dur); setScrub(null); } }}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") { e.preventDefault(); e.stopPropagation(); skip(5); }
            else if (e.key === "ArrowLeft") { e.preventDefault(); e.stopPropagation(); skip(-5); }
            else if (e.key === "Home") seekTo(0);
            else if (e.key === "End") seekTo(dur);
          }}
        >
          <span className="vp-buf" style={{ width: `${dur ? (buf / dur) * 100 : 0}%` }} />
          <span className="vp-fill" style={{ width: `${pct}%` }} />
          <span className="vp-knob" style={{ left: `${pct}%` }} />
        </div>
        <div className="vp-row">
          <button type="button" className="vp-btn" onClick={toggle} aria-label={playing ? "השהיה" : "הפעלה"}><Ico n={playing ? "pause" : "play"} /></button>
          <button type="button" className="vp-btn" onClick={() => skip(-10)} aria-label="חזרה 10 שניות"><Ico n="back" /></button>
          <span className="vp-time">{fmt(shown)} <i>/</i> {fmt(dur)}</span>
          <span className="vp-gap" />
          <div className="vp-vol">
            <button type="button" className="vp-btn" onClick={() => { const v = vid.current; if (v) v.muted = !v.muted; }} aria-label={muted || vol === 0 ? "ביטול השתקה" : "השתקה"}><Ico n={muted || vol === 0 ? "mute" : "vol"} /></button>
            <input type="range" min={0} max={1} step={0.05} value={muted ? 0 : vol} aria-label="עוצמת קול" onChange={(e) => { const v = vid.current; if (v) { v.volume = Number(e.target.value); v.muted = Number(e.target.value) === 0; } }} />
          </div>
          <div className="vp-speed">
            <button type="button" className="vp-btn txt" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>{rate}×</button>
            {menu ? (
              <ul role="menu" className="vp-menu">
                {SPEEDS.map((r) => (
                  <li key={r} role="none"><button type="button" role="menuitemradio" aria-checked={rate === r} onClick={() => { setRate(r); if (vid.current) vid.current.playbackRate = r; setMenu(false); }}>{r}×</button></li>
                ))}
              </ul>
            ) : null}
          </div>
          <button type="button" className="vp-btn" onClick={toggleFull} aria-label={full ? "יציאה ממסך מלא" : "מסך מלא"}><Ico n={full ? "exit" : "full"} /></button>
        </div>
      </div>
    </div>
  );
}
