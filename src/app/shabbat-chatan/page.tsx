import type { Metadata } from "next";
import { PageHero } from "@/components/ui";
import { BILHA_PHONE, BILHA_TEL, BILHA_WHATSAPP } from "@/lib/contact";

export const metadata: Metadata = { title: "שבתות חתן" };

export default function Page() {
  return (
    <div className="stack">
      <PageHero title="שבתות חתן" lead="אנחנו מפיקים שבתות חתן במלונות או בווילות מיוחדות, בירושלים וברחבי הארץ." />
      <section className="card stack" aria-labelledby="bilha-h">
        <h2 id="bilha-h">מדברים עם בלהה</h2>
        <p>מחלקת שבתות החתן בניהולה של בלהה.</p>
        <div className="btn-row">
          <a className="btn primary" href={BILHA_WHATSAPP} target="_blank" rel="noopener noreferrer">כתבו לבלהה בוואטסאפ<span className="sr-only"> (נפתח בחלון חדש)</span></a>
          <a className="btn secondary" href={BILHA_TEL}>חייגו <span className="ltr" style={{ whiteSpace: "nowrap" }}>{BILHA_PHONE}</span></a>
        </div>
      </section>
    </div>
  );
}
