import type { Metadata } from "next";
import { VimeoFilm } from "@/components/Media";
import { LinkBtn, PageHero } from "@/components/ui";
import { PROMO_FILM } from "@/lib/service-media";

export const metadata: Metadata = { title: "אודות | ד״ר בר מצווה" };

export default function Page() {
  return (
    <div className="about2">
      <PageHero
        title="שבתי איזנשטט, ד״ר בר מצווה"
        lead="מאז 2008 שבתי והצוות מפיקים בר מצוות בכותל המערבי, ברובע היהודי וברחבי ירושלים. כל אירוע נבנה סביב הילד והמשפחה שלו."
      />

      <div className="about2-grid">
        <aside className="about2-side">
          <VimeoFilm {...PROMO_FILM} />
          <dl className="about2-facts">
            <div><dt>מאז</dt><dd>2008</dd></div>
            <div><dt>איפה</dt><dd>הכותל המערבי, הרובע היהודי וירושלים</dd></div>
            <div><dt>מה עושים</dt><dd>תכנון, בנייה והפקה של אירועי בר מצווה ואירועי בוטיק</dd></div>
          </dl>
        </aside>

        <article className="about2-story">
          <p className="about2-open">ד״ר בר מצווה הוקמה בשנת 2008 על ידי שבתי איזנשטט. אחרי אלפי בר מצוות בהתאמה אישית, דבק בו הכינוי ״ד״ר בר מצווה״.</p>
          <p>התחלתי את דרכי ברובע היהודי, בניהול פרויקטים תיירותיים בחברות ממשלתיות ובארגונים יהודיים בינלאומיים. במהלך העבודה נחשפתי לעולם בר המצוות בכותל, וראיתי כמה האירוע משפיע על בני הנוער, וכמה הוא מלווה אותם בבניית הזהות היהודית ולאורך חייהם. החלטתי להתמסר לארגון אירועי בר מצווה ולהעניק לילדי ישראל חוויה בלתי נשכחת.</p>
          <blockquote className="about2-quote">
            <p>חוויית בר מצווה בלתי נשכחת בכותל, לילד ולמשפחתו.</p>
            <footer>המוטו שנחרט על הדגל ביום שהעסק נפתח</footer>
          </blockquote>
          <p>בעשור האחרון חקרתי את הנושא לעומק, ואני מייעץ למשפחות מכל העולם. הצוות שלי ואני ליווינו מאות משפחות באירועי בר מצווה יוצאי דופן. אנחנו מתמחים בתכנון, בבנייה ובהפקה של אירועי בר מצווה ואירועי בוטיק ברובע היהודי וברחבי ירושלים, ברמה גבוהה ובסטייל מוקפד.</p>
          <p>אנחנו שמים דגש על אירוע עם תוכן וערכים, שנבנה בהתאמה אישית לחתן בר המצווה, להורים ולאורחים. טקס העלייה לתורה משתלב בו בצורה מרגשת, מותאם לכל משפחה ומדבר בשפה של צעירים היום.</p>
          <p className="sign">חתומים על אירוע בלתי נשכח,<br />שבתי איזנשטט וצוות ד״ר בר מצווה</p>
          <div className="btn-row">
            <LinkBtn href="/production">הפקה אישית עם שבתי</LinkBtn>
            <LinkBtn href="/planner" variant="secondary">לתכנון העצמאי</LinkBtn>
          </div>
        </article>
      </div>
    </div>
  );
}
