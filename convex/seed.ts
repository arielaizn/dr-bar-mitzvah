import { internalMutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import catalog from "./data/catalog.json";
import outline from "./data/course-outline.json";
import type { Pricing } from "./lib/pricing";
import { DEFAULT_SETTINGS, paymentMode } from "./lib/settings";

type ServiceSeed = {
  slug: string;
  title: string;
  category: string;
  description: string;
  included: string[];
  conditions: string[];
  asset: string;
  pricing: Pricing;
  durationMinutes?: number;
  reservationOffsetMinutes?: number;
  capacityUnit: "perUnit" | "perBooking";
  missingConfig: string[];
};

const bySlug = Object.fromEntries(catalog.services.map((s) => [s.id, s])) as Record<string, any>;

/** Texts transcribed from spec sections 4–5; prices come from data/catalog.json only. */
export function serviceSeeds(): ServiceSeed[] {
  const m = bySlug.musicians;
  const b = bySlug.breakfast;
  const bus = bySlug.bus;
  const photo = bySlug.photography;
  const balloons = bySlug.balloons;
  return [
    {
      slug: "musicians",
      title: m.titleHe,
      category: "ceremony",
      description: "תהלוכת נגנים משער האשפות ועד הכניסה לכותל. (החופה והשופרות כלולים במחיר).",
      included: ["חופה לבנה ואותנטית לתהלוכה", "חתן בר המצווה והוריו צועדים בראש התהלוכה תחת חופת טקסים לבנה ומיוחדת, כיאה ליום המיוחד", "כל נגן מגיע גם עם שופר"],
      conditions: ["מינימום שני נגנים", "אין חיוב נפרד לחופה או לשופר"],
      asset: "procession",
      pricing: { model: "sumOptions", options: m.options, minTotalQuantity: m.minTotalQuantity },
      durationMinutes: m.durationMinutes,
      reservationOffsetMinutes: -(m.durationMinutes + 10), // 10 דק׳ התארגנות בכותל בין סוף התהלוכה לתחילת הטקס
      capacityUnit: "perUnit",
      missingConfig: [],
    },
    {
      slug: "cantor",
      title: "פייטן ורב מנחה לתהלוכה ולטקס העלייה לתורה",
      category: "ceremony",
      description: "הרב מנחה גם את תהלוכת הנגנים וגם את טקס העלייה לתורה בכותל. ההנחיה כוללת ברכות, ריקודים וטקסים מיוחדים לאורך התהלוכה. השירות בתשלום כולל את הליווי בתהלוכה; הטבת הרב החינמית ניתנת ברחבת הכותל בלבד.",
      included: ["הנחיית תהלוכת הנגנים משער האשפות לכותל", "הנחיית טקס העלייה לתורה בכותל", "הכנת מתחם הטקס: אזור מוגדר ברחבת הכותל, בימה לתפילה, סידורים, כסאות וספר תורה", "טלית ותפילין להשאלה במידת הצורך", "תיאום מול מנהלת הכותל", "הענקת תעודה מהודרת לחתן בר המצווה"],
      conditions: ["אפשר לקיים עלייה לתורה בכותל בימי שני וחמישי ובראש חודש בלבד (בהם מוציאים ספר תורה)", "בכותל אפשר לקיים טקס עלייה לתורה עד השעה 14:00"],
      asset: "cantor",
      pricing: { model: "fixed", amountAgorot: bySlug.cantor.amountAgorot },
      capacityUnit: "perBooking",
      missingConfig: ["durationMinutes", "capacity"],
    },
    {
      slug: "ezrat-israel",
      title: "טקס בעזרת ישראל, ללא הפרדה בין גברים לנשים",
      category: "ceremony",
      description: "הזמנה ותיאום של טקס במתחם המשפחות, עזרת ישראל, ללא הפרדה בין גברים לנשים. אפשר לבחור בין טקס עד השעה 14:00 לבין טקס משעה 12:00 ועד השקיעה.",
      included: ["הזמנה ותיאום של הטקס במתחם עזרת ישראל"],
      conditions: [
        "מתחם עזרת ישראל הוא מתחם ציבורי המשמש כתחליף לעלייה לתורה בכותל למשפחות המעוניינות לערוך טקס ללא הפרדה בין גברים לנשים",
        "בעזרת ישראל אפשר לקיים טקס עד שעת השקיעה",
        "טקס משעה 12:00 ועד השקיעה דורש הזמנת סדרן מיוחד",
      ],
      asset: "ezrat-israel",
      pricing: {
        model: "exclusiveOptions",
        options: [
          { id: "until14", label: "עזרת ישראל עד השעה 14:00", amountAgorot: bySlug.ezratIsrael.amountAgorot },
          { id: "from12", label: "עזרת ישראל משעה 12:00 ועד השקיעה (דורש סדרן מיוחד)", amountAgorot: 50000 },
        ],
      },
      capacityUnit: "perBooking",
      missingConfig: ["ezratIsraelOpeningHours"],
    },
    {
      slug: "photography",
      title: photo.titleHe,
      category: "photo",
      description: "הצלמים שלנו ישמחו לתעד את הרגעים החשובים באמת. אפשר לבחור חבילת צילום בסיסית, בכותל בלבד (תהלוכה וטקס), או צילום לאורך כל יום בר המצווה, כולל ארוחת בוקר, אטרקציה ומסעדה.",
      included: ["סטילס ווידאו", "מקבלים את כל התמונות וסרט ערוך למייל"],
      conditions: ["בחרו אפשרות אחת", "בכותל בלבד: עד שעתיים", "לאורך כל היום כולל מסעדה: עד 7 שעות"],
      asset: "photographer",
      pricing: {
        model: "exclusiveOptions",
        options: [
          { id: "kotel", label: "צלם אחד, סטילס + וידאו בכותל בלבד (עד שעתיים)", amountAgorot: photo.options[0].amountAgorot, durationMinutes: 120 },
          { id: "fullDayOne", label: "צלם אחד, סטילס + וידאו לאורך כל היום כולל מסעדה (עד 7 שעות)", amountAgorot: photo.options[1].amountAgorot, durationMinutes: 420 },
          { id: "twoKotel", label: "2 צלמים, סטילס + וידאו בכותל בלבד (עד שעתיים)", amountAgorot: 230000, durationMinutes: 120 },
          { id: "fullDayTwo", label: "2 צלמים, סטילס + וידאו לאורך כל היום כולל מסעדה (עד 7 שעות)", amountAgorot: photo.options[2].amountAgorot, durationMinutes: 420 },
        ],
      },
      capacityUnit: "perBooking",
      missingConfig: [],
    },
    {
      slug: "breakfast",
      title: b.titleHe,
      category: "food",
      description: "אין כמו לפתוח את היום בכיף ובנוחות. האורחים שלכם יהנו מארוחה מפנקת סביב בופה עשיר, שתיתן להם כוח למסע המרגש שמצפה לנו. הארוחה מתבצעת במתחם שער הכותל, לצד שער האשפות, בפריסה יפה ומכובדת.",
      included: ["מבחר כריכים", "מאפים מלוחים ומתוקים", "פלטת ירקות טריים ומטבלים", "פלטת פירות העונה", "שתייה חמה", "שתייה קרה", "הובלה ועריכה (פעם אחת להזמנה)"],
      conditions: ["מינימום 30 מנות", "65 ₪ למנה ועוד 800 ₪ הובלה ועריכה", "מספר המנות מתעדכן אוטומטית לפי מספר האורחים שנשמר בתכנון", "התמונות, הסרטונים והמקום שבו צולמו מוצגים להמחשה בלבד."],
      asset: "breakfast",
      pricing: { model: "perPersonPlusOnce", perPersonAgorot: b.perPersonAgorot, onceAgorot: b.onceAgorot, minQuantity: b.minQuantity },
      capacityUnit: "perBooking",
      missingConfig: ["durationMinutes", "capacity"],
    },
    {
      slug: "bus",
      title: bus.titleHe,
      category: "transport",
      description: "אוטובוס מרווח וממוזג, 50 מקומות, ממרכז הארץ. הצי שלנו מורכב אך ורק מכלים חדשים ונהגים אדיבים.",
      included: bus.included,
      conditions: ["לא כולל כביש 6 ותחנות נוספות", "המחיר הקבוע תקף ליישובים שאושרו כמרכז הארץ; בכל מקרה אחר נתאם מחיר לפני התשלום"],
      asset: "bus",
      pricing: { model: "fixedConditional", amountAgorot: bus.amountAgorot, seats: 50 },
      capacityUnit: "perBooking",
      missingConfig: ["approvedCentralCities", "durationMinutes", "capacity"],
    },
    {
      slug: "balloons",
      title: "טקס הפרחת הבלונים",
      category: "decor",
      description: "בטקס מיוחד ומרהיב נפריח בלונים בצבעים ססגוניים אל השמיים, תוך איחולי ברכות ומשאלות לנער הבר מצווה. בחירה בין חבילת 25 לחבילת 50 בלונים.",
      included: [],
      conditions: ["חבילה אחת להזמנה"],
      asset: "balloons",
      pricing: {
        model: "exclusiveOptions",
        options: [
          { id: "25", label: "הפרחת 25 בלונים", amountAgorot: balloons.options[0].amountAgorot },
          { id: "50", label: "הפרחת 50 בלונים", amountAgorot: balloons.options[1].amountAgorot },
        ],
      },
      capacityUnit: "perBooking",
      missingConfig: ["durationMinutes", "capacity"],
    },
    {
      slug: "digital-album",
      title: "אלבום דיגיטלי",
      category: "photo",
      description: "אלבום דיגיטלי כתוספת לחבילת הצילום.",
      included: [],
      conditions: ["זמין עם חבילת צילום"],
      asset: "photographer",
      pricing: { model: "addonOnce", amountAgorot: bySlug["digital-album"].amountAgorot, requires: "photography" },
      capacityUnit: "perBooking",
      missingConfig: [],
    },
    {
      slug: "shaar-hashamayim",
      title: "אטרקציה: סוד הכותל המערבי",
      category: "experience",
      description: "מהו סוד הכותל המערבי? מדוע בכו הצנחנים בכותל? מה מביא אנשים ונשים מכל קצוות תבל להתרפק על האבנים העתיקות? אנחנו מזמינים אתכם לגלות את סודותיו של הכותל המערבי במיצג אור־קולי חדשני ומרגש, המספר את סיפורו של המקום הנמצא בלב של כולנו. המיצג נמצא בקומת הכניסה של בית מורשת הכותל, אל מול הכותל המערבי. בטכנולוגיית הדמיה ייחודית הקהל מכיר את סיפורם של בתי המקדש (הראשון והשני) ואת משמעותו העמוקה של הכותל המערבי לעם היהודי, במקום תפילה והודיה, באופן מרגש וכמעט מציאותי. בין המסכים המקיפים את החלל לבין ההדמיה המוקרנת במרכזו נוצר דו־שיח, וחוויה עמוקה עוטפת את המבקרים. בסיום המיצג מחכה למבקרים הפתעה מרגשת.",
      included: [],
      conditions: ["משך ההקרנה כ־8 דקות", "המיצג קיים בעברית, אנגלית, רוסית, ספרדית, גרמנית, צרפתית ופורטוגזית", "מתאים לכל הגילאים. לילדים קטנים יש להכין אותם מראש, כי המיצג מוקרן בסביבה חשוכה", "20 ₪ לאדם. מספר המשתתפים מתעדכן אוטומטית לפי מספר האורחים שנשמר בתכנון"],
      asset: "sod-hakotel",
      pricing: { model: "perPerson", perPersonAgorot: bySlug.shaarHashamayim.perPersonAgorot },
      capacityUnit: "perBooking",
      missingConfig: ["minQuantity", "durationMinutes", "capacity"],
    },
    {
      slug: "scribal-experience",
      title: "חוויית הסת״ם",
      category: "experience",
      description: "מפגש הכנה חוויתי, משפחתי ומרגש, באחד האולמות במרחב הכותל המערבי, לקראת הנחת התפילין והעלייה לתורה. בסיום המעמד יתעטף הנער בטלית ויניח תפילין באולם, ומשם נצא בתהלוכה משפחתית מרגשת לעבר טקס בר המצווה בכותל המערבי.",
      included: [
        "קריאה מתוך ספר תורה עתיק בן כ־150 שנה, שעלה מבבל (עיראק). נפתח את הספר ונכבד, אם יחפוץ בכך, את חתן בר המצווה לקרוא מתוך פרשת קריאת שמע",
        "הדרכה על תהליך הכנת התפילין לאורך הדורות, ממשה רבנו ועד ימינו",
        "התנסות בכתיבת אותיות הסת״ם בקולמוס, לעיני בני המשפחה המתרגשים. הכתיבה תילקח ממזמור תהילים העוסק בירושלים ותיכתב על גבי קלף של ספר תורה, ובסוף הטקס יקבל הנער את המזמור ממוסגר כמזכרת",
        "בסיום הכתיבה האם מעניקה לבנה את הטלית ומברכת אותו, והאב מעניק לבנו את התפילין ומברך אותו גם הוא. מומלץ לחשוב על נוסח הברכה מראש",
      ],
      conditions: ["משך החוויה כ־45 דקות", "מתקיימת באחד האולמות שבמתחם הכותל"],
      asset: "scribe-experience",
      pricing: { model: "fixed", amountAgorot: bySlug.scribalExperience.amountAgorot },
      capacityUnit: "perBooking",
      missingConfig: ["durationMinutes", "maxGroupSize", "capacity"],
    },
  ];
}

async function seedCatalog(ctx: MutationCtx) {
  const now = Date.now();
  let created = 0;
  for (const [i, s] of serviceSeeds().entries()) {
    const existing = await ctx.db
      .query("services")
      .withIndex("by_slug", (q) => q.eq("slug", s.slug))
      .first();
    if (existing) continue; // never overwrite admin edits
    const serviceId = await ctx.db.insert("services", {
      ...s,
      priceVersion: 1,
      publicationStatus: "published",
      bookingEnabled: true,
      sort: i,
      updatedAt: now,
    });
    await ctx.db.insert("priceVersions", { serviceId, version: 1, effectiveAt: now, pricing: s.pricing, note: "מחירון מאושר מהאפיון (catalog.json)" });
    created++;
  }
  return created;
}

async function seedCourse(ctx: MutationCtx) {
  let created = 0;
  for (const [i, m] of outline.modules.entries()) {
    const existing = await ctx.db
      .query("courseModules")
      .withIndex("by_slug", (q) => q.eq("slug", m.slug))
      .first();
    if (existing) continue;
    const moduleId = await ctx.db.insert("courseModules", { slug: m.slug, title: m.titleHe, planningOutput: m.planningOutputHe, sort: i, published: false });
    await ctx.db.insert("lessons", {
      moduleId,
      slug: m.slug,
      title: m.titleHe,
      sort: 0,
      summary: `תוצר באזור האישי: ${m.planningOutputHe}.`,
      taskTemplate: m.planningOutputHe,
      relatedServices: [],
      downloads: [],
      contentReviewed: false,
      hasCaptions: false,
      published: false,
      updatedAt: Date.now(),
    });
    created++;
  }
  return created;
}

/** Demo capacity used ONLY in sandbox mode. Never counts in live mode. */
async function seedSandboxResources(ctx: MutationCtx) {
  if (paymentMode() !== "sandbox") return 0;
  const wanted = [
    { title: "מאגר נגנים (הדגמת sandbox)", serviceSlug: "musicians", capacity: 6 },
    { title: "צוות צילום (הדגמת sandbox)", serviceSlug: "photography", capacity: 1 },
  ];
  let created = 0;
  for (const r of wanted) {
    const existing = await ctx.db
      .query("resources")
      .withIndex("by_service", (q) => q.eq("serviceSlug", r.serviceSlug))
      .first();
    if (existing) continue;
    await ctx.db.insert("resources", { ...r, timezone: "Asia/Jerusalem", active: true, approved: false, sandboxOnly: true });
    created++;
  }
  return created;
}

async function seedSettings(ctx: MutationCtx) {
  const existing = await ctx.db
    .query("settings")
    .withIndex("by_key", (q) => q.eq("key", "business"))
    .first();
  if (existing) return 0;
  await ctx.db.insert("settings", { key: "business", value: DEFAULT_SETTINGS, updatedAt: Date.now() });
  return 1;
}

/** Idempotent: `npx convex run seed:run`. Inserts missing rows only. */
export const run = internalMutation({
  args: {},
  handler: async (ctx) => {
    return {
      services: await seedCatalog(ctx),
      courseModules: await seedCourse(ctx),
      sandboxResources: await seedSandboxResources(ctx),
      settings: await seedSettings(ctx),
    };
  },
});
