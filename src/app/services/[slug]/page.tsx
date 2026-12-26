"use client";
import { use } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { isRealPhoto, Loading, PhotoAsset } from "@/components/ui";
import { SiteVideo } from "@/components/Media";
import { breakfastFilms, BREAKFAST_NOTE, SERVICE_MEDIA, SERVICE_PHOTO } from "@/lib/service-media";
import { ServicePicker } from "@/components/ServicePicker";
import { FilmGallery, PhotoGallery } from "@/components/Gallery";

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const svc = useQuery(api.catalog.getBySlug, { slug });
  if (svc === undefined) return <Loading />;
  if (svc === null) return <div className="card"><h1>השירות לא נמצא</h1><Link className="btn secondary sm" href="/services">חזרה לשירותים</Link></div>;
  const media = SERVICE_MEDIA[svc.slug];
  const revisionPhoto = ["breakfast", "balloons"].includes(slug) ? SERVICE_PHOTO[slug] : undefined;
  return (
    <div className="svc-detail">
      <div className="svc-main">
        <Link className="btn secondary sm" href="/services">חזרה לשירותים</Link>
        <div className="svc-hero">{revisionPhoto ? <img src={revisionPhoto.src} alt={revisionPhoto.alt} /> : <PhotoAsset id={svc.asset} alt={isRealPhoto(svc.asset) ? svc.title : "המחשה שנוצרה ב־AI"} />}</div>
        {revisionPhoto || isRealPhoto(svc.asset) ? null : <span className="illus">תמונה להמחשה שנוצרה ב־AI</span>}
        <h1>{svc.title}</h1>
        <p className="lead-s">{svc.description}</p>
        {svc.included.length ? <><h2>מה כלול</h2><ul className="ticks">{svc.included.map((i) => <li key={i}>{i}</li>)}</ul></> : null}
        {svc.conditions.length ? <><h2>סייגים</h2><ul className="ticks dots">{svc.conditions.map((i) => <li key={i}>{i}</li>)}</ul></> : null}
        {media?.extraImage ? <div className="svc-hero map"><PhotoAsset id={media.extraImage.id} alt={media.extraImage.alt} /></div> : null}
        {media?.youtube ? <SiteVideo id={media.youtube} title={`סרטון: ${svc.title}`} /> : null}
        {media?.gallery?.length ? <section className="svc-gallery" aria-label={media.galleryLabel ?? "תמונות"}><h2>{media.galleryLabel ?? "תמונות"}</h2><PhotoGallery items={media.gallery} label={media.galleryLabel ?? "תמונות"} initial={9} /></section> : null}
        {slug === "breakfast" ? <section className="svc-gallery" aria-labelledby="breakfast-films"><h2 id="breakfast-films">סרטונים מארוחות בוקר</h2><p className="muted">{BREAKFAST_NOTE}</p><FilmGallery items={breakfastFilms} label="סרטון ארוחת בוקר" /></section> : null}
      </div>
      <aside className="svc-side"><ServicePicker svc={svc} /></aside>
    </div>
  );
}
