"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "@convex/_generated/api";
import { CS_PHONE, CS_TEL, CS_WHATSAPP, SINCE } from "@/lib/contact";
import { SocialLinks } from "@/components/Social";

/** תפריט קצר: שלושת המסלולים ואודות. הקורס, השירותים והמסעדות נפתחים מתוך פורטל התכנון. */
const MAIN = [
  { href: "/planner", label: "תכנון עצמאי" },
  { href: "/packages", label: "חבילות" },
  { href: "/production", label: "הפקה אישית" },
  { href: "/shabbat-chatan", label: "שבתות חתן" },
  { href: "/academy", label: "קורס חינם" },
  { href: "/about", label: "אודות" },
];
const MORE = [
  { href: "/academy", label: "הקורס" },
  { href: "/services", label: "שירותים" },
  { href: "/restaurants", label: "מסעדות" },
];
const MINE = [
  { href: "/dashboard", label: "לוח המשפחה" },
  { href: "/orders", label: "הזמנות" },
];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const me = useQuery(api.families.me);
  const info = useQuery(api.catalog.siteInfo);
  const { signOut } = useAuthActions();
  const [sheet, setSheet] = useState(false);
  const moreBtn = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const current = (href: string) => ((href === "/planner" ? path === href : path === href || path.startsWith(href + "/")) ? ("page" as const) : undefined);
  const out = async () => {
    await signOut();
    setSheet(false);
    router.push("/");
  };
  const track = useMutation(api.analytics.track);
  // מונה צפיות אנונימי לאנליטיקות של אזור הניהול: נתיב בלבד, בלי מזהה ובלי עוגיות
  useEffect(() => {
    if (path.startsWith("/admin")) return;
    let fresh = false;
    try { fresh = !sessionStorage.getItem("pv-session"); if (fresh) sessionStorage.setItem("pv-session", "1"); } catch {}
    track({ path, newSession: fresh }).catch(() => {});
  }, [path, track]);

  // בלי הגדלה והקטנה של הדף: צביטה במגע ובמשטח מגע, וקיצורי מקלדת
  useEffect(() => {
    const stop = (e: Event) => e.preventDefault();
    const pinch = (e: TouchEvent) => { if (e.touches.length > 1) e.preventDefault(); };
    const wheel = (e: WheelEvent) => { if (e.ctrlKey || e.metaKey) e.preventDefault(); };
    const keys = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && ["+", "=", "-", "_", "0"].includes(e.key)) e.preventDefault(); };
    const opts: AddEventListenerOptions = { passive: false };
    document.addEventListener("gesturestart", stop, opts);
    document.addEventListener("gesturechange", stop, opts);
    document.addEventListener("touchmove", pinch, opts);
    window.addEventListener("wheel", wheel, opts);
    window.addEventListener("keydown", keys);
    return () => {
      document.removeEventListener("gesturestart", stop);
      document.removeEventListener("gesturechange", stop);
      document.removeEventListener("touchmove", pinch);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", keys);
    };
  }, []);

  // הגיליון "עוד": נסגר במעבר עמוד וב־Escape, נועל גלילה, ומחזיר את המיקוד לכפתור שפתח אותו
  useEffect(() => { setSheet(false); }, [path]);
  useEffect(() => {
    if (!sheet) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    sheetRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setSheet(false); };
    window.addEventListener("keydown", esc);
    const btn = moreBtn.current;
    return () => { root.style.overflow = prev; window.removeEventListener("keydown", esc); btn?.focus({ preventScroll: true }); };
  }, [sheet]);

  const bare = path === "/sign-in" || path === "/sign-up" || path === "/admin" || path.startsWith("/admin/");
  const full = path === "/";
  const whatsapp = CS_WHATSAPP;
  const homeHref = me ? "/dashboard" : "/";
  const inMore = [...MORE.map((m) => m.href), "/shabbat-chatan", "/about", "/orders", "/settings", "/production-file", "/cart", "/checkout"].some((h) => path === h || path.startsWith(h + "/"));

  return (
    <>
      <a className="skip" href="#main">דילוג לתוכן</a>
      {bare ? <main id="main" tabIndex={-1}>{children}</main> : (<>
      <header className="site-header">
        <div className="wrap site-bar">
          <Link href={homeHref} className="brand"><BrandMark />ד״ר בר מצווה</Link>
          <nav className="nav" aria-label="ניווט ראשי">
            {[...MAIN, ...(me ? MINE : [])].map((n) => (
              <Link key={n.href} href={n.href} aria-current={current(n.href)}>{n.label}</Link>
            ))}
            {me ? (
              <>
                <Link href="/settings" aria-current={current("/settings")}>פרטי קשר</Link>
                <button className="linklike" onClick={out}>יציאה</button>
              </>
            ) : me === null ? (
              <Link href="/sign-in" className="auth-in">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="12" cy="8" r="3.6" /><path d="M4.5 20c.9-3.6 3.9-5.5 7.5-5.5s6.6 1.9 7.5 5.5" /></svg>
                כניסה
              </Link>
            ) : null}
          </nav>
        </div>
      </header>
      <main id="main" className={full ? "wide" : "wrap"} tabIndex={-1}>{children}</main>

      {/* ניווט אפליקציה בנייד: חמש לשוניות קבועות בתחתית המסך */}
      <nav className="tabbar no-print" aria-label="ניווט באתר">
        <Link className="tab" href={homeHref} aria-current={path === "/" || path === "/dashboard" ? "page" : undefined}>
          <TabIcon d="M4 10.8 12 4.5l8 6.3V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />בית
        </Link>
        <Link className="tab" href="/planner" aria-current={path.startsWith("/planner") ? "page" : undefined}>
          <TabIcon d="M4 6.5 5.6 8 8.3 5.3M4 12.5 5.6 14l2.7-2.7M4 18.5 5.6 20l2.7-2.7M11.5 7h8.5M11.5 13h8.5M11.5 19h8.5" />תכנון
        </Link>
        <Link className="tab" href="/packages" aria-current={current("/packages")}>
          <TabIcon d="M3.8 7.6 12 3.4l8.2 4.2v8.8L12 20.6l-8.2-4.2zM3.8 7.6 12 11.8l8.2-4.2M12 11.8v8.8" />חבילות
        </Link>
        <Link className="tab gold" href="/production" aria-current={current("/production")}>
          <TabIcon d="M12 3.6l2.3 5 5.4.6-4 3.7 1.1 5.4L12 15.6l-4.8 2.7 1.1-5.4-4-3.7 5.4-.6z" />הפקה אישית
        </Link>
        <button ref={moreBtn} type="button" className="tab" aria-expanded={sheet} aria-controls="more-sheet" aria-current={inMore && !sheet ? "page" : undefined} onClick={() => setSheet((s) => !s)}>
          <TabIcon d="M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z" />עוד
        </button>
      </nav>

      {sheet ? (
        <div className="sheet-wrap" onClick={() => setSheet(false)}>
          <div id="more-sheet" ref={sheetRef} className="sheet" role="dialog" aria-modal="true" aria-label="עוד באתר" onClick={(e) => e.stopPropagation()}>
            <span className="sheet-grip" aria-hidden />
            <nav className="sheet-grid" aria-label="עמודים נוספים">
              <Link className="sheet-tile" href="/academy" aria-current={current("/academy")}><TabIcon d="M4 5.5h16v11H4zM10 8.6v4.8l4-2.4zM8 20h8" />הקורס, בחינם</Link>
              <Link className="sheet-tile" href="/shabbat-chatan" aria-current={current("/shabbat-chatan")}><TabIcon d="M8 21h8M12 14v7M6 4h12l-1 5a5 5 0 0 1-10 0z" />שבתות חתן</Link>
              <Link className="sheet-tile" href="/services" aria-current={current("/services")}><TabIcon d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8zM9 8V6.5a3 3 0 0 1 6 0V8" />שירותים</Link>
              <Link className="sheet-tile" href="/restaurants" aria-current={current("/restaurants")}><TabIcon d="M7 3.5v7a2 2 0 0 0 4 0v-7M9 10.5v10M16.5 3.5c-1.7 1.3-2.5 3.6-2.5 6.5h3v10.5" />מסעדות</Link>
              <Link className="sheet-tile" href="/about" aria-current={current("/about")}><TabIcon d="M12 11.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2zM4.8 20c.9-3.7 3.6-5.6 7.2-5.6s6.3 1.9 7.2 5.6" />אודות שבתי</Link>
            </nav>
            <div className="sheet-account">
              {me ? (
                <>
                  <h2>החשבון שלכם</h2>
                  <div className="sheet-links">
                    <Link href="/dashboard">לוח המשפחה</Link>
                    <Link href="/orders">הזמנות</Link>
                    <Link href="/production-file">תיק הפקה</Link>
                    <Link href="/settings">פרטי קשר</Link>
                    <button type="button" className="linklike" onClick={out}>יציאה מהחשבון</button>
                  </div>
                </>
              ) : (
                <div className="btn-row">
                  <Link className="btn primary" href="/sign-in">כניסה לחשבון</Link>
                  <Link className="btn secondary" href="/cart">סיכום ההזמנה</Link>
                </div>
              )}
            </div>
            <div className="sheet-legal">
              <a href={whatsapp} target="_blank" rel="noopener noreferrer">כתבו לנו בוואטסאפ</a>
              <a href={CS_TEL} className="ltr">{CS_PHONE}</a>
              <Link href="/privacy">פרטיות</Link>
              <Link href="/terms">תנאי שימוש</Link>
              <Link href="/accessibility">נגישות</Link>
            </div>
          </div>
        </div>
      ) : null}

      <footer className="site-foot">
        <div className="wrap foot-in">
          <div className="foot-brand">
            <Link href="/" className="foot-logo" aria-label="ד״ר בר מצווה, הפקת בר מצווה בכותל"><img src="/assets/brand/logo-full.png" alt="" width={555} height={612} loading="lazy" decoding="async" /></Link>
            <p>בר מצווה בכותל המערבי וברחבי ירושלים, מאז {SINCE}. צוות ד״ר בר מצווה מלווה את המשפחה מהתכנון ועד הברכה האחרונה ברחבה.</p>
            <SocialLinks />
          </div>
          <nav className="foot-col" aria-label="שלושת המסלולים">
            <h2>המסלולים</h2>
            <Link href="/planner">תכנון עצמאי, בחינם</Link>
            <Link href="/packages">חבילות בר מצווה</Link>
            <Link href="/production">הפקה אישית עם שבתי</Link>
            <Link href="/shabbat-chatan">שבתות חתן</Link>
          </nav>
          <nav className="foot-col" aria-label="עוד באתר">
            <h2>עוד באתר</h2>
            {MORE.map((n) => <Link key={n.href} href={n.href}>{n.label}</Link>)}
            <Link href="/about">אודות</Link>
          </nav>
          <div className="foot-col">
            <h2>מדברים איתנו</h2>
            <a href={CS_TEL}>שירות לקוחות: <span className="ltr">{CS_PHONE}</span></a>
            {info?.contactEmail ? <a href={`mailto:${info.contactEmail}`} className="ltr">{info.contactEmail}</a> : null}
            <a href={whatsapp} target="_blank" rel="noopener noreferrer">כתבו לנו בוואטסאפ</a>
            <Link href="/production#tell">השאירו פרטים לשיחת היכרות</Link>
          </div>
        </div>
        <div className="wrap foot-legal">
          <div className="links">
            <Link href="/privacy">מדיניות פרטיות</Link>
            <Link href="/terms">תנאי שימוש</Link>
            <Link href="/accessibility">הצהרת נגישות</Link>
          </div>
          <p>{info?.businessLegalName ?? "פרטי העסק יפורסמו לאחר אישורם."}</p>
          <p className="illus">חלק מהתמונות באתר הן המחשות שנוצרו ב־AI ואינן תיעוד של צוות או שירות בפועל. תמונות הטקסים, התהלוכה, עזרת ישראל וחוויית הסת״ם הן צילומים מאירועים של ד״ר בר מצווה.</p>
        </div>
      </footer>
      </>)}
    </>
  );
}

function TabIcon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d={d} />
    </svg>
  );
}

/** סימן המותג: צללית ירושלים מתוך הלוגו. */
function BrandMark() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="brand-mark" src="/assets/brand/emblem.png" alt="" width={502} height={376} decoding="async" />;
}
