/** נתוני פורטל התכנון העצמאי: שלבי היום והאפשרויות שאינן שירותים בתשלום מהקטלוג. */
import { BRING_LIST } from "./service-media";
import { instrumentKeys } from "./pricing-display";

import { waLink } from "./contact";

export type Stage = "prep" | "arrival" | "ceremony" | "content" | "meal";
export const STAGES: { id: Stage; label: string }[] = [
  { id: "prep", label: "הכנה" },
  { id: "arrival", label: "הגעה וקבלת פנים" },
  { id: "ceremony", label: "תהלוכה וטקס" },
  { id: "content", label: "תוכן ותיעוד" },
  { id: "meal", label: "ארוחה" },
];
export const stageLabel = (s: Stage) => STAGES.find((x) => x.id === s)!.label;
export const stageOrder = (s: Stage) => STAGES.findIndex((x) => x.id === s);

/** שיוך שירותי הקטלוג לשלבי היום. שירות חדש שלא מופיע כאן משויך לפי הקטגוריה שלו. */
const SERVICE_STAGE: Record<string, Stage> = {
  bus: "arrival", breakfast: "arrival", musicians: "ceremony", cantor: "ceremony", "ezrat-israel": "ceremony", balloons: "ceremony",
  photography: "content", "shaar-hashamayim": "content", "scribal-experience": "content",
};
const CATEGORY_STAGE: Record<string, Stage> = { planning: "prep", transport: "arrival", logistics: "arrival", food: "arrival", ceremony: "ceremony", decor: "ceremony", photo: "content", media: "content", experience: "content" };
export const serviceStage = (slug: string, category: string): Stage => SERVICE_STAGE[slug] ?? CATEGORY_STAGE[category] ?? "content";

export type StaticItem = {
  key: string;
  group: "site" | "coord" | "addon";
  stage: Stage;
  title: string;
  provider: string;
  gets: string;
  how: string;
  cost: "free" | "quote";
  /** פירוט שנפתח בכרטיס */
  details?: { title?: string; items: string[] }[];
  link?: { href: string; label: string; external?: boolean };
  /** משימות תיאום שנכנסות לתוכנית כשמוסיפים את הפריט */
  tasks: string[];
};

/** תחנות הבוקר בכותל, לפי הסדר. הועבר לכאן מדף הבית כדי לעזור בבניית היום. */
export const SAMPLE_DAY = [
  { time: "40 דק׳", title: "ארוחת בוקר וקבלת פנים", text: "במתחם שער הכותל, ליד שער האשפות." },
  { time: "20 דק׳", title: "תהלוכת נגנים", text: "משער האשפות ועד הכניסה לכותל: שופרות, תופים, ריקודים, וחופה לבנה מעל החתן והוריו." },
  { time: "40 דק׳", title: "טקס עלייה לתורה", text: "ברחבת הכותל או בעזרת ישראל." },
  { time: "20 דק׳", title: "אטרקציה: סוד הכותל המערבי", text: "מיצג אור־קולי בבית מורשת הכותל." },
  { time: "45 דק׳", title: "חוויית הסת״ם", text: "ספר תורה בן 150 שנה, וכתיבת אות בקולמוס לעיני המשפחה." },
  { time: "15–30 דקות", title: "נסיעה לארוחה", text: "מסעדה שנבחרה מראש, ושולחן שמחכה לכולם." },
];

export const STATIC_ITEMS: StaticItem[] = [
  {
    key: "course", group: "site", stage: "prep", title: "קורס התכנון", provider: "ד״ר בר מצווה", cost: "free",
    gets: "קורס קצר על הבוקר בכותל, שלב אחרי שלב.",
    how: "צופים באתר, בזמן שלכם.",
    link: { href: "/academy", label: "לצפייה בקורס" },
    tasks: ["לצפות בקורס התכנון"],
  },
  {
    key: "checklist", group: "site", stage: "prep", title: "רשימת משימות לתיאום", provider: "ד״ר בר מצווה", cost: "free",
    gets: "הדברים שצריך לסגור לפני האירוע, ברשימה אחת שאפשר לסמן.",
    how: "מוסיפים לתוכנית, והרשימה נשמרת במכשיר הזה.",
    details: [{ items: ["לבחור תאריך ושעת טקס", "להחליט על מקום הטקס: רחבת הכותל או עזרת ישראל", "לסגור כמות מבוגרים וילדים", "לבחור שירותים ליום", "לשלוח בקשה למסעדה, אם רלוונטי"] }],
    tasks: ["לבחור תאריך ושעת טקס", "להחליט על מקום הטקס: רחבת הכותל או עזרת ישראל", "לסגור כמות מבוגרים וילדים"],
  },
  {
    key: "sample-day", group: "site", stage: "prep", title: "סדר יום לדוגמה", provider: "ד״ר בר מצווה", cost: "free",
    gets: "שש תחנות של בוקר בר מצווה בכותל, עם משך משוער לכל אחת.",
    how: "מוסיפים לתוכנית ומתאימים את השעות לטקס שלכם.",
    details: [{ items: SAMPLE_DAY.map((d) => `${d.title} (${d.time}): ${d.text}`) }],
    tasks: ["לבנות סדר יום לפי שעת הטקס"],
  },
  {
    key: "arrival", group: "site", stage: "arrival", title: "הנחיות הגעה ומה להביא", provider: "ד״ר בר מצווה", cost: "free",
    gets: "מה להביא לכותל, ודברים קטנים שעושים הבדל גדול.",
    how: "מוסיפים לתוכנית ועוברים על הרשימה לפני היציאה.",
    details: [{ title: "מה להביא", items: BRING_LIST.must }, { title: "מומלץ", items: BRING_LIST.small }],
    tasks: ["לעבור על רשימת מה להביא לכותל"],
  },
  {
    key: "kotel-rabbi", group: "coord", stage: "ceremony", title: "רב מנחה לטקס בכותל", provider: "ד״ר בר מצווה", cost: "free",
    gets: "רב שמנחה את הטקס בכותל בלבד ומסייע בעלייה לתורה. (הרב אינו מנחה את תהלוכת הנגנים; שירות הרב ניתן בחינם ברחבת הכותל בלבד)",
    how: "מוסיפים לתוכנית וכותבים לנו בוואטסאפ לתיאום.",
    link: { href: waLink("שלום, אני מתכנן/ת בר מצווה בעצמנו ורוצה לתאם רב מנחה לטקס בכותל."), label: "לתיאום בוואטסאפ", external: true },
    tasks: ["לתאם עם ד״ר בר מצווה את הרב המנחה לטקס בכותל"],
  },
  {
    key: "mamilla-shuttle", group: "coord", stage: "arrival", title: "שאטלים מחניון ממילא", provider: "ד״ר בר מצווה", cost: "free",
    gets: "רישום לשאטלים הלוך ושוב מחניון ממילא בשעות 09:15–13:00, ללא עלות.",
    how: "מוסיפים לתוכנית וכותבים לנו בוואטסאפ לתיאום.",
    link: { href: waLink("שלום, אני מתכנן/ת בר מצווה בעצמנו ורוצה לתאם שאטלים מחניון ממילא."), label: "לתיאום בוואטסאפ", external: true },
    tasks: ["לתאם עם ד״ר בר מצווה שאטלים מחניון ממילא"],
  },
  {
    key: "consult", group: "coord", stage: "prep", title: "שיחת ייעוץ עם ד״ר בר מצווה", provider: "ד״ר בר מצווה", cost: "free",
    gets: "שיחה אישית שבה עוברים על לוח הזמנים ועל פרטי האירוע של המשפחה.",
    how: "קובעים את השיחה בוואטסאפ.",
    link: { href: waLink("שלום, אשמח לתאם שיחת ייעוץ ללא עלות עם ד״ר בר מצווה."), label: "לתיאום שיחת ייעוץ", external: true },
    tasks: ["לקבוע שיחת ייעוץ עם ד״ר בר מצווה"],
  },
  {
    key: "restaurant", group: "addon", stage: "meal", title: "ארוחה במסעדה", provider: "המסעדה", cost: "quote",
    gets: "ארוחה חגיגית במסעדה שתבחרו, עם תפריטים ומחירים להשוואה.",
    how: "בוחרים מסעדה ומתאמים איתנו בוואטסאפ. אנחנו בודקים זמינות ומחיר מול המסעדה.",
    link: { href: "/restaurants", label: "לבחירת מסעדה" },
    tasks: ["לבחור מסעדה ולתאם איתנו בוואטסאפ"],
  },
];

export const GROUPS: { id: StaticItem["group"]; title: string; lead: string }[] = [
  { id: "site", title: "ללא עלות, באתר", lead: "כלים שעוזרים לתכנן את היום, פתוחים לכולם." },
  { id: "coord", title: "שלוש הטבות במתנה וללא עלות", lead: "למי שמרכיב את בר המצווה בכוחות עצמו." },
  { id: "addon", title: "תוספות לפי בחירה", lead: "שירות בתשלום נכנס לתוכנית רק כשבוחרים בו." },
];

export const DRAFT_KEY = "portal-plan-v1";
export type Draft = { date: string; guests: string; added: string[]; sel: Record<string, Record<string, number>> };
export const EMPTY_DRAFT: Draft = { date: "", guests: "", added: [], sel: {} };

/** התוכנית של אורח נשמרת במכשיר, כך שהיא נשארת גם במעבר בין עמודים ובחזרה לאתר. */
export function loadDraft(): Draft {
  try {
    const raw = localStorage.getItem(DRAFT_KEY) ?? sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return EMPTY_DRAFT;
    const d = JSON.parse(raw) as Partial<Draft>;
    return { date: d.date ?? "", guests: d.guests ?? "", added: Array.isArray(d.added) ? d.added.filter((key) => key !== "svc:zoom") : [], sel: d.sel ?? {} };
  } catch { return EMPTY_DRAFT; }
}
export function saveDraft(d: Draft) {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch {}
}

type P = { model: string; [k: string]: unknown };
/** בחירת ברירת מחדל שאפשר לתמחר מיד, לפי מספר האורחים אם הוזן. */
export function initialSelections(p: P, guests: number | null): Record<string, number> {
  switch (p.model) {
    case "sumOptions": {
      const keys = instrumentKeys(p.options as object);
      const min = p.minTotalQuantity as number;
      if (keys.length >= min) return Object.fromEntries(keys.map((k, i) => [k, i < min ? 1 : 0]));
      return Object.fromEntries(keys.map((k, i) => [k, i === 0 ? min : 0]));
    }
    case "perPersonPlusOnce": return { portions: Math.max(guests ?? 0, p.minQuantity as number) };
    case "perPerson": return { people: Math.max(guests ?? 0, (p.minQuantity as number | undefined) ?? 1) };
    case "exclusiveOptions": { const o = p.options as { id: string }[]; return o[0] ? { [o[0].id]: 1 } : {}; }
    default: return { qty: 1 };
  }
}
