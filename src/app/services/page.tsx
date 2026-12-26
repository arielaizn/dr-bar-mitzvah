"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Loading, Money, PageHero, PhotoAsset } from "@/components/ui";
import { SERVICE_PHOTO } from "@/lib/service-media";
import { fromPriceAgorot } from "@/lib/pricing-display";

const CATS: Record<string, string> = { all: "הכול", ceremony: "טקס ותהלוכה", photo: "צילום ותיעוד", food: "אוכל", transport: "הסעות", decor: "עיצוב וקישוט", planning: "תכנון", experience: "חוויות", logistics: "הסעות ואירוח", media: "צילום ותיעוד" };

export default function Page() {
  const [cat, setCat] = useState("all");
  const services = useQuery(api.catalog.listPublished, {});
  if (services === undefined) return <Loading />;
  const cats = ["all", ...Array.from(new Set(services.map((s) => s.category)))];
  const shown = services.filter((s) => cat === "all" || s.category === cat);
  return (
    <div className="stack">
      <PageHero title="שירותים ליום הבר מצווה" lead="נגנים, צילום, הסעות, ארוחת בוקר וחוויות. אפשר לבחור שירותים ולראות את המחיר בתוכנית שלכם." />
      <div className="chips" role="group" aria-label="סינון לפי קטגוריה">
        
        {cats.map((c) => (
          <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{CATS[c] ?? c}</button>
        ))}
      </div>
      {shown.length === 0 ? <div className="card"><p>השירותים יפורסמו לאחר אישורם.</p></div> : (
        <ul className="svc-list">
          {shown.map((s) => {
            const from = fromPriceAgorot(s.pricing);
            const photo = ["breakfast", "balloons"].includes(s.slug) ? SERVICE_PHOTO[s.slug] : null;
            return (
              <li key={s.slug} className="card svc svc-card">
                <div className="photo">{photo ? <img src={photo.src} alt="" loading="lazy" /> : <PhotoAsset id={s.asset} alt="" />}</div>
                <h2>{s.title}</h2>
                <p className="svc-blurb">{s.description}</p>
                <div className="svc-foot">
                  <span className="svc-price">{from !== null ? <><small>החל מ־</small><Money agorot={from} /></> : null}</span>
                  <Link className="btn primary sm" href={`/services/${s.slug}`}>לבחירת אפשרויות</Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}

    </div>
  );
}
