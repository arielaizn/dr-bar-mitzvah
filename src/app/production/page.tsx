"use client";
import { LeadForm } from "@/components/LeadForm";
import { FilmGallery, GalleryButton, PhotoGallery } from "@/components/Gallery";
import { VimeoFilm } from "@/components/Media";
import { VideoPlayer } from "@/components/VideoPlayer";
import { ceremonyFilms, productionPhotos, venueFilms } from "@/lib/galleries";
import { pendantPhotos, torchPhotos, visionPhotos } from "@/lib/initiation-galleries";
import { EVENT_FILMS } from "@/lib/service-media";
import { CS_PHONE, CS_TEL, waLink } from "@/lib/contact";

const PHONE = CS_PHONE;
const TEL = CS_TEL;
const CONSULT_WA = waLink("שלום, אשמח לתאם שיחת ייעוץ ללא עלות על טקס חניכה ובר מצווה בהפקה אישית.");

const UNIQUE = [
  { img: "usp-locations", title: "לוקיישנים בלעדיים", text: "גישה לפנינות ירושלמיות נסתרות, בבלעדיות. האירוע מקבל מעטפת פרטית שאין במקום אחר.", alt: "שער בחומות העיר העתיקה ובלונים כחולים באוויר" },
  { img: "usp-ceremony", title: "טקס חניכה", text: "רגע שיא ערכי שמעצים את חתן בר המצווה ומחבר אותו לשורשים ולזהות היהודית שלו, מותאם אישית.", alt: "יד כותבת בעט נוצה על קלף" },
  { img: "usp-custom", title: "תפירה אישית", text: "אירוע תחנות או אירוע כוכב: מסלול שעובר לאורך כל היום, ונבנה לפי האופי של הילד והמשפחה.", alt: "נגנים מובילים תהלוכה בסמטה ברובע היהודי" },
  { img: "usp-experience", title: "יותר מ־18 שנות ניסיון", text: "ניסיון שטח בניהול הפקות מורכבות בכותל וברובע היהודי. כל פרט באירוע מנוהל בדייקנות.", alt: "רחבת הכותל מלמעלה, מוכנה לאירוע" },
];

const STEPS = [
  { title: "שיחת היכרות", text: "נפגשים לשעתיים נינוחות, אצלכם בסלון או בבית קפה, ומכירים לעומק את חתן בר המצווה, את הסיפור המשפחתי ואת מה שחשוב לכם. כבר בסוף המפגש התמונה של היום מתחילה להצטייר." },
  { title: "תפירה אישית ומפת דרכים", text: "שבתי מגיע עם הצעה מלאה: לוקיישן בלעדי, קונספט, סדר יום, צוות ותוכן לטקס. יושבים יחד על הליטושים, עד שכל דקה במפת הדרכים מדויקת לכם." },
  { title: "היום שלכם", text: "שבתי והצוות בשטח מהבוקר ועד הריקוד האחרון, ומנהלים את האירוע ביד רמה. אתם מגיעים ומתרגשים." },
];

const PRAISE = [
  "הכל היה מוקפד עד הפרטים הקטנים ביותר. ניכר שעבדתם מאוד קשה, ואנחנו מעריכים את זה מאוד.",
  "אירוע של אחד למיליון. היצירתיות והמקצועיות אפשרו להרים בר מצווה מרשימה וחגיגית.",
];

export default function Page() {
  return (
    <div className="prod">
      <section className="prod-hero" aria-labelledby="prod-h">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/production/hero.webp" alt="משפחה בלבן צועדת בסמטת אבן בירושלים, מאירוע של שבתי" fetchPriority="high" />
        <div className="prod-hero-copy">
          <p className="eyebrow">הפקה אישית עם שבתי</p>
          <h1 id="prod-h">הפקת בר מצווה בליגה אחרת</h1>
          <p className="prod-hero-lead">בלוקיישנים מיוחדים ובלעדיים בירושלים, החל מ־25,000 ש״ח.</p>
          <div className="btn-row">
            <a className="btn primary big" href="#tell">ספרו לנו על בר המצווה</a>
            <a className="btn secondary big" href={TEL}>חייגו אלינו</a>
          </div>
        </div>
      </section>

      <section className="prod-offer" aria-labelledby="offer-h">
        <div>
          <h2 id="offer-h">תשומת לב מיוחדת לכל בר מצווה</h2>
          <p>אנחנו מפיקים אירועי קונספט, תחנות או כוכב, בלוקיישנים יוקרתיים ובלעדיים בירושלים, עם תוכן ערכי ומרגש לאורך כל היום. המטרה שלנו היא להפוך את הבלתי אפשרי לאפשרי, ושהאורחים יזכרו את היום הזה עוד שנים.</p>
        </div>
        <blockquote className="prod-big-quote"><p>אנחנו יוצרים רגעים שאי אפשר להעתיק.</p></blockquote>
      </section>

      <section className="prod-events" aria-labelledby="events-h">
        <div className="sec-head">
          <p className="eyebrow">אירועים מיוחדים</p>
          <h2 id="events-h">בר מצווה שמתחילה במה שמתאים לכם</h2>
          <p>בהפקה אישית נבנה יום סביב חתן בר המצווה ואופי המשפחה, עם תכנון, ארגון וליווי מקצועי לאורך היום.</p>
        </div>
        <div className="events-grid">
          <article className="event-card">
            <h3>אירוע כוכב</h3>
            <p>אירוע כוכב מרכז את החגיגה במתחם אחד בירושלים, מול הכותל או חומות העיר העתיקה. אפשר לשלב קבלת פנים, טקס עלייה לתורה, ארוחה ועיצוב התואם את הסגנון שלכם.</p>
            <VimeoFilm {...EVENT_FILMS.star} />
          </article>
          <article className="event-card">
            <h3>אירוע תחנות</h3>
            <p>אירוע תחנות משלב את טקס העלייה לתורה ביום של טיול וחוויה משפחתית. בוחרים תחנות, פעילות ומקום לארוחה בירושלים או בסביבתה, ומתאימים את המסלול למשפחה ולאורחים.</p>
            <VimeoFilm {...EVENT_FILMS.stations} />
          </article>
        </div>
      </section>

      <section className="prod-unique" aria-labelledby="unique-h">
        <h2 id="unique-h">מה מייחד אותנו</h2>
        <ul className="unique-grid">
          {UNIQUE.map((u) => (
            <li key={u.img} className="unique-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/assets/production/${u.img}.webp`} alt={u.alt} loading="lazy" decoding="async" />
              <div className="unique-body"><h3>{u.title}</h3><p>{u.text}</p></div>
            </li>
          ))}
        </ul>
        <p className="unique-note">הספקים עובדים עם שבתי כבר שנים, וכל פרט נמצא בפיקוח אישי שלו.</p>
      </section>

      <section className="prod-shabtai" aria-labelledby="shabtai-h">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="shabtai-photo" src="/assets/production/shabaty.webp" alt="שבתי איזנשטט" loading="lazy" decoding="async" />
        <div className="shabtai-copy">
          <h2 id="shabtai-h">שבתי איזנשטט</h2>
          <p>שבתי מפיק אירועי בר מצווה בירושלים, ובכותל בפרט, כבר יותר מ־18 שנה. לפני כן ניהל פרויקטים תיירותיים לחברות ממשלתיות ברובע היהודי, ומשם הגיע להפקות בר מצווה: חשיבה מחוץ לקופסה, עומק ערכי ויהודי, לוקיישנים מיוחדים ובלעדיים, וטקסי בר מצווה שמבוצעים כמו מלאכת אומנות.</p>
          <blockquote>
            <p>אני מתכנן את בר המצווה סביב הילד והמשפחה שלכם. ביחד נבחר מקום, נבנה את התוכן ונרכיב צוות ספקים שמתאים לכם. ביום האירוע אני מנהל את ההפקה, כדי שתוכלו להיות עם הילד והאורחים וליהנות.</p>
          </blockquote>
          <dl className="shabtai-stats">
            <div><dt>שנות ניסיון</dt><dd>18+</dd></div>
            <div><dt>חגיגות בר מצווה</dt><dd>3,000+</dd></div>
          </dl>
          <a className="btn secondary" href={TEL}>חייגו אלינו, <span className="ltr">{PHONE}</span></a>
        </div>
      </section>

      <section className="prod-films" aria-labelledby="films-h">
        <div className="sec-head">
          <h2 id="films-h">הלוקיישנים, בסרטים</h2>
          <p>סרטונים קצרים מאירועים שהפקנו: מגדל דוד, מנהרות הכותל, ממילא, בית הכנסת החורבה, משכנות שאננים ועוד. כך רואים כל לוקיישן לפני שבוחרים.</p>
        </div>
        <FilmGallery items={venueFilms} label="סרטים מהלוקיישנים" />
      </section>

      <section className="prod-photos" aria-labelledby="photos-h">
        <div className="sec-head">
          <h2 id="photos-h">תמונות מאירועים</h2>
          <p>{productionPhotos.length} תמונות מבר מצוות שהפקנו בכותל, ברובע היהודי ובירושלים.</p>
        </div>
        <PhotoGallery items={productionPhotos} label="תמונות מאירועים של שבתי" />
      </section>

      <section className="prod-steps" aria-labelledby="steps-h">
        <h2 id="steps-h">שלושה שלבים עד היום שלכם</h2>
        <p className="steps-sub">בלי אותיות קטנות, עם שקיפות מלאה.</p>
        <ol>{STEPS.map((s, i) => <li key={s.title}><span className="num" aria-hidden>{i + 1}</span><div><h3>{s.title}</h3><p>{s.text}</p></div></li>)}</ol>
      </section>

      <section className="prod-praise" aria-labelledby="praise-h">
        <h2 id="praise-h">המלצות מהשטח</h2>
        <ul>{PRAISE.map((q) => <li key={q}><blockquote><p>{q}</p></blockquote></li>)}</ul>
      </section>

      <section className="lead-box gold" id="tell" aria-labelledby="tell-h">
        <div className="stack">
          <h2 id="tell-h">בואו נתחיל לתכנן את בר המצווה של הילד שלכם</h2>
          <p className="lead-s">אנחנו תופרים את האירוע סביב התקציב שלכם. משאירים כמה פרטים, ושבתי חוזר אליכם לשיחת היכרות.</p>
          <p className="lead-s">או חייגו ישירות: <a href={TEL} className="ltr">{PHONE}</a></p>
        </div>
        <LeadForm track="bespoke" />
      </section>

      <section className="prod-ceremony init" aria-labelledby="cer-h">
        <div className="cer-copy">
          <p className="eyebrow">הלב של האירוע</p>
          <h2 id="cer-h">בר מצווה כטקס חניכה</h2>
          <p>בר המצווה מסמנת את המעבר מילדות לבגרות. טקס החניכה של דוקטור בר מצווה מעניק לרגע הזה מקום אישי ומשפחתי: חיבור לשורשים, היכרות עם הערכים שעוברים במשפחה, ומחשבה על הדרך שהנער רוצה לבחור לעצמו.</p>
          <p>בהשראת דוד המלך, אנו יוצרים מסע המשלב סמלים מהמסורת היהודית עם חוויה עכשווית. בני המשפחה משתתפים, מברכים ומלווים את חתן בר המצווה, והוא מקבל הזדמנות לעצור, לחשוב ולבטא את מה שחשוב לו לקראת הפרק החדש בחייו.</p>
        </div>
        <div className="init-film">
          {ceremonyFilms[0]?.type === "video" ? <VideoPlayer src={ceremonyFilms[0].src} poster={ceremonyFilms[0].poster} title="סרט תדמית: טקס חניכה" /> : null}
        </div>

        <ol className="init-steps">
          <li className="init-step">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/production/initiation-lapid.webp" alt="מנחה עם לפיד מול בני המשפחה, במפגש המשפחתי שפותח את טקס החניכה" loading="lazy" decoding="async" width={1248} height={832} />
            <div>
              <h3>פתיחת המסע והעברת הלפיד</h3>
              <p>הטקס נפתח בקבר דוד המלך או במקום המותאם למשפחה לפי בחירה. בלב המפגש מתקיים טקס העברת הלפיד מסבא לאב ומאב לבן, כסמל להמשכיות הדורות ולהעברת המסורת והערכים. המשפחה עומדת לצד הנער ברגע שמחבר את הסיפור שממנו הגיע עם הדרך שעוד לפניו.</p>
              <GalleryButton items={torchPhotos} label="גלריית העברת הלפיד" />
            </div>
          </li>
          <li className="init-step">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/production/initiation-reiman.webp" alt="חתן בר המצווה כותב חזון אישי על קלף בנוצה, לצד משפחתו" loading="lazy" decoding="async" width={1600} height={1066} />
            <div>
              <h3>חזון אישי על קלף: מה חשוב לי ואיזו דרך אני בוחר</h3>
              <p>בעזרת שאלות מנחות וליווי אישי, חתן בר המצווה מנסח חזון משלו: אילו ערכים חשובים לי? מהם החלומות שלי? ואיך אני רוצה להשפיע על העולם שסביבי? זהו מקום לקול האישי שלו, לצד הברכות והאהבה של ההורים והמשפחה.</p>
              <p>את החזון הוא כותב על קלף בנוצה ובדיו, בליווי סופר סת״ם. המילים מקבלות צורה מוחשית, והנער יוצר מזכרת אישית המבטאת את השאיפות והכיוון שהוא בוחר לעצמו.</p>
              <GalleryButton items={visionPhotos} label="גלריית סופר סת״ם ומגילת חזון" />
            </div>
          </li>
          <li className="init-step">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="pos-top" src="/assets/production/initiation-pendant.webp" alt="תקריב של התליון עם החזון האישי, ענוד על צוואר חתן בר המצווה" loading="lazy" decoding="async" width={1600} height={1067} />
            <div>
              <h3>החזון נשאר קרוב ללב</h3>
              <p>בסיום הכתיבה הקלף מגולגל ומוכנס לתליון אישי שהנער עונד על צווארו. התליון משמש מזכרת מהטקס ותזכורת לערכים, לחלומות ולדרך שבחר לבטא בחזון שלו.</p>
              <GalleryButton items={pendantPhotos} label="גלריית תליון מזוזה" />
            </div>
          </li>
        </ol>

        <div className="init-more">
          <div>
            <h3>ממשיכים יחד לכותל</h3>
            <p>את החוויה אפשר לשלב ביום בר מצווה הכולל תהלוכה לכותל עם נגנים ושירה, הנחת תפילין ועלייה לתורה, וארוחה חגיגית במקום ובסגנון שנבחר יחד. התכנון מחבר בין תוכן הטקס לבין יום החגיגה, בהתאם למשפחה ולתוכנית האירוע.</p>
          </div>
          <div>
            <h3>למי מתאימה החוויה</h3>
            <p>למשפחות המבקשות להעניק לרגע בר המצווה משמעות אישית, לשתף את הדורות השונים ולחבר את הנער לסיפור המשפחתי והיהודי שלו. יחד נבנה טקס המאפשר לו לבטא את עצמו ולהרגיש חלק מהמשפחה ומהמסורת.</p>
          </div>
        </div>

        <div className="cer-films">
          <h3>טקסי חניכה, בסרט</h3>
          <FilmGallery items={ceremonyFilms} label="סרטים מטקסי חניכה" />
        </div>

        <div className="init-cta">
          <p>רוצים להעניק לבר המצווה מקום לסיפור המשפחתי ולדרך האישית של הילד שלכם? בואו נכיר אתכם ונחשוב יחד איך לבנות את טקס החניכה המתאים לכם.</p>
          <a className="btn primary big" href={CONSULT_WA} target="_blank" rel="noopener noreferrer">לתיאום שיחת ייעוץ ללא עלות<span className="sr-only"> (וואטסאפ, נפתח בחלון חדש)</span></a>
        </div>
      </section>

    </div>
  );
}
