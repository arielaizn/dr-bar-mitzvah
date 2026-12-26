"use client";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { CS_PHONE, CS_TEL, CS_WHATSAPP } from "@/lib/contact";

/** פרטי הקשר: טלפון ווואטסאפ של שירות הלקוחות, ודוא״ל אם הוגדר בהגדרות האתר. */
export function ContactLine() {
  const info = useQuery(api.catalog.siteInfo);
  return (
    <>
      {info?.contactEmail ? <>דוא״ל: <a href={`mailto:${info.contactEmail}`} className="ltr">{info.contactEmail}</a>. </> : null}
      שירות לקוחות: <a href={CS_TEL} className="ltr">{CS_PHONE}</a>, או <a href={CS_WHATSAPP} target="_blank" rel="noopener noreferrer">בוואטסאפ</a>.
    </>
  );
}
