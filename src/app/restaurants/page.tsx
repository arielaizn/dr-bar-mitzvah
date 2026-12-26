"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Loading, Money, Notice, PageHero, PhotoAsset } from "@/components/ui";
import { waLink } from "@/lib/contact";

const FALLBACK = ["restaurant", "kiddush-table", "challah-wine", "guests-toast"];
export const fallbackPhoto = (n: number) => `/assets/photos/${FALLBACK[Math.abs(n) % FALLBACK.length]}.webp`;

export const restaurantWa = (name: string) => waLink(`שלום, הגעתי לקטלוג המסעדות של ד״ר בר מצווה ואשמח לפרטים על ${name} לאירוע בר מצווה.`);

export const CATS: Record<string, string> = { chef: "מסעדות שף", gourmet: "גורמה", grill: "על האש", dairy: "חלבי" };

export default function Page() {
  const list = useQuery(api.restaurants.listPublished);
  const [cat, setCat] = useState<string>("all");
  const [mehadrin, setMehadrin] = useState(false);
  const shown = (list ?? []).filter((r) => (cat === "all" || r.category === cat) && (!mehadrin || r.mehadrin));
  return (
    <div className="stack">
      <PageHero title="מסעדות להמשך החגיגה" lead="מסעדות נבחרות בירושלים ובסביבה, להמשך היום אחרי הכותל. פותחים מסעדה, רואים את המסלולים והמחירים שהתקבלו ממנה, ומתאמים איתנו בוואטסאפ." />
      {list === undefined ? <Loading /> : list.length === 0 ? (
        <div className="card stack"><div style={{ height: 160 }}><PhotoAsset id="restaurant" alt="מסעדה להמחשה שנוצרה ב־AI" /></div><h2>אין עדיין מסעדות מאושרות</h2></div>
      ) : (
        <>
          <div className="row" role="group" aria-label="סינון מסעדות">
            <button type="button" className="chip" aria-pressed={cat === "all"} onClick={() => setCat("all")}>כל המסעדות ({list.length})</button>
            {Object.entries(CATS).map(([k, label]) => (
              <button key={k} type="button" className="chip" aria-pressed={cat === k} onClick={() => setCat(k)}>{label}</button>
            ))}
            <button type="button" className="chip" aria-pressed={mehadrin} onClick={() => setMehadrin(!mehadrin)}>בד״ץ מהדרין</button>
          </div>
          <ul className="rest-grid">
            {shown.map((r) => {
              const img = r.images[0] ? `/assets/restaurants/${r.images[0]}` : fallbackPhoto(r.sortOrder);
              return (
                <li key={r.slug} className="rest-card">
                  <div className={`rest-card-img${r.images[0] ? "" : " ai"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt="" loading="lazy" decoding="async" />
                    {r.mehadrin ? <span className="rest-badge">בד״ץ מהדרין</span> : null}
                  </div>
                  <div className="rest-card-body">
                    <h2>{r.name}</h2>
                    <p className="muted">{[r.category ? CATS[r.category] : "", r.subtitle].filter(Boolean).join(" · ")}</p>
                    <div className="svc-foot">
                      <span className="svc-price">{r.adultFromAgorot !== null ? <><small>החל מ־</small><Money agorot={r.adultFromAgorot} /><small> לסועד</small></> : <small>לפי הצעת מחיר</small>}</span>
                      <span className="tag">{r.menus.length ? `${r.menus.length} מסלולים` : "מחיר לפי פנייה"}</span>
                    </div>
                    <div className="btn-row">
                      <Link className="btn primary sm" href={`/restaurants/${r.slug}`}>{r.menus.length ? "תפריטים ומחירים" : r.menuUrl ? "תפריט ופרטים" : "פרטים ובקשת הצעת מחיר"}<span className="sr-only">: {r.name}</span></Link>
                      <a className="btn secondary sm" href={restaurantWa(r.name)} target="_blank" rel="noopener noreferrer">וואטסאפ<span className="sr-only"> לגבי {r.name} (נפתח בחלון חדש)</span></a>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <Notice>המחירים, התפריטים והכשרות עשויים להשתנות. המחיר והתנאים המחייבים נקבעים באישור פרטני לפני ההזמנה. כל הפניות מגיעות לשירות הלקוחות של ד״ר בר מצווה.</Notice>
        </>
      )}
    </div>
  );
}
