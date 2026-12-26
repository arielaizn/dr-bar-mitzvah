"use client";
import Link from "next/link";
import { useId, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { ils } from "@/lib/format";

export type IconName = string;
export function Icon({ name, tone = "white", size = 24 }: { name: IconName; tone?: "ink" | "white"; size?: 24 | 32 | 48 }) {
  // decorative; the visible text label carries the meaning
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/assets/icons/icon-${name}-${tone}.svg`} width={size} height={size} alt="" aria-hidden="true" />;
}

type Variant = "primary" | "secondary" | "ghost" | "danger";
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; busy?: boolean; icon?: IconName };

export function Btn({ variant = "primary", busy, icon, children, disabled, className = "", ...rest }: BtnProps) {
  void icon;
  return (
    <button {...rest} type={rest.type ?? "button"} className={`btn ${variant} ${className}`} disabled={disabled || busy} aria-busy={busy || undefined}>
      {children}
    </button>
  );
}

export function LinkBtn({ href, variant = "primary", icon, size, children }: { href: string; variant?: Variant; icon?: IconName; size?: "big"; children: ReactNode }) {
  void icon;
  return (
    <Link href={href} className={`btn ${variant}${size ? ` ${size}` : ""}`}>
      {children}
    </Link>
  );
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string | null; children: (p: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode }) {
  const id = useId();
  const desc = [hint ? `${id}-h` : "", error ? `${id}-e` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, "aria-describedby": desc, "aria-invalid": error ? true : undefined })}
      {hint ? <span className="hint" id={`${id}-h`}>{hint}</span> : null}
      {error ? <span className="err" id={`${id}-e`}>{error}</span> : null}
    </div>
  );
}

export function Notice({ tone = "info", children, live = false }: { tone?: "info" | "ok" | "bad"; children: ReactNode; live?: boolean }) {
  return (
    <div className={`notice ${tone === "info" ? "" : tone}`} role={live ? (tone === "bad" ? "alert" : "status") : undefined}>
      {children}
    </div>
  );
}

export function Money({ agorot }: { agorot: number }) {
  return <span className="price">{ils(agorot)}</span>;
}

export function Loading({ label = "טוענים את הפרטים שלכם…" }: { label?: string }) {
  return (
    <p role="status" className="muted">
      {label}
    </p>
  );
}

/** תמונות אמיתיות של ד״ר בר מצווה (לא איורי AI). */
export const REAL_PHOTOS = ["procession", "ezrat-israel", "ezrat-map", "scribe-experience", "sod-hakotel"];
export const isRealPhoto = (id: string) => REAL_PHOTOS.includes(id);
/** איורים על רקע לבן (לא שקוף): מוצגים על משטח בהיר כדי שהלבן ייבלע. */
export const WHITE_BG_PHOTOS = ["bouquet", "challah-wine", "kiddush-table", "tallit-bag"];
export function PhotoAsset({ id, alt }: { id: string; alt: string }) {
  const cls = isRealPhoto(id) ? "real" : WHITE_BG_PHOTOS.includes(id) ? "on-white" : "cutout";
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/assets/photos/${id}.webp`} alt={alt} loading="lazy" decoding="async" className={cls} />;
}

/** פתיח לעמוד פנימי: רצועת לילה עם כותרת, ושביל אור שיורד ממנה אל התוכן. */
export function PageHero({ title, lead, kicker, tone, children }: { title: ReactNode; lead?: ReactNode; kicker?: string; tone?: "gold"; children?: ReactNode }) {
  return (
    <header className={`phero${tone === "gold" ? " gold" : ""}`}>
      <div className="phero-in">
        {kicker ? <p className="phero-kicker">{kicker}</p> : null}
        <h1>{title}</h1>
        {lead ? <p className="phero-lead">{lead}</p> : null}
        {children ? <div className="phero-extra">{children}</div> : null}
      </div>
      <span className="phero-path" aria-hidden />
    </header>
  );
}

/** Announces success/failure to assistive tech; keep mounted. */
export function useFlash() {
  const [msg, setMsg] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const node = <div aria-live="polite" aria-atomic="true">{msg ? <Notice tone={msg.tone} live>{msg.text}</Notice> : null}</div>;
  return { flash: setMsg, node };
}
