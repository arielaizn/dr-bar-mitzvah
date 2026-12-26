import { ConvexError } from "convex/values";

const HE: Record<string, string> = {
  UNAUTHENTICATED: "צריך להיכנס לחשבון כדי להמשיך.",
  FORBIDDEN: "אין הרשאה לפעולה הזו.",
  NOT_FOUND: "לא מצאנו את מה שחיפשתם.",
  VALIDATION: "יש פרט שצריך לתקן. בדקו את השדות ונסו שוב.",
  REVISION_CONFLICT: "המידע עודכן במקום אחר בזמן שערכתם. טענו מחדש ונסו שוב; מה שהקלדתם נשמר בטופס.",
  PRICE_CHANGED: "המחיר עודכן מאז שהוספתם את השירות. בדקו את הסיכום המעודכן לפני התשלום.",
  AVAILABILITY_CHANGED: "השירות אינו זמין במועד שבחרתם. אפשר לבחור מועד אחר או לשלוח בקשה לבדיקה.",
  QUOTE_REQUIRED: "נדרש תיאום קצר לפני שאפשר להזמין את השירות.",
  PAYMENT_PENDING: "אנחנו בודקים את התשלום. ההזמנה תאושר לאחר קבלת האימות.",
  PROVIDER_UNAVAILABLE: "חיבור התשלום אינו זמין כרגע. התכנון נשמר וניתן לנסות שוב מאוחר יותר.",
  CHECKOUT_DISABLED: "ההזמנה המקוונת עדיין אינה פתוחה.",
  RATE_LIMITED: "יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.",
  MIN_TWO_MUSICIANS: "נדרשים לפחות שני נגנים.",
  MIN_30_PORTIONS: "המינימום להזמנה הוא 30 מנות.",
  RESTAURANT_NOT_CHECKOUT_ITEM: "מסעדות מוזמנות ישירות מול המסעדה.",
  ADDON_REQUIRES_BASE: "התוספת זמינה רק יחד עם השירות הראשי.",
  EXCLUSIVE_OPTION: "יש לבחור אפשרות אחת בלבד.",
  DATE_REQUIRED: "צריך לבחור תאריך לאירוע.",
};

export function errorCode(e: unknown): string | null {
  if (e instanceof ConvexError) {
    const d = e.data as { code?: string } | string;
    return typeof d === "object" && d ? (d.code ?? null) : null;
  }
  return null;
}
export function errorDetail(e: unknown): string | null {
  if (e instanceof ConvexError) {
    const d = e.data as { detail?: string | null };
    return typeof d === "object" && d ? (d.detail ?? null) : null;
  }
  return null;
}
/** הודעה בעברית לקוד שגיאה ידוע (למשל קודי תמחור שמגיעים כמחרוזת, לא כחריגה). */
export function heCode(code: string | undefined): string {
  return (code && HE[code]) || "יש פרט שצריך לתקן בבחירה.";
}
export function heError(e: unknown): string {
  const code = errorCode(e);
  if (code && HE[code]) return HE[code];
  return "לא הצלחנו לבצע את הפעולה כרגע. הפרטים שמילאתם עדיין כאן. אפשר לנסות שוב.";
}

const REASONS: Record<string, string> = {
  SHABBAT: "אי אפשר לקיים טקס בשבת.",
  NOT_APPROVED_WEEKDAY: "הטקסים מתקיימים בימי שני, חמישי, ראש חודש וחנוכה בלבד.",
  HOLIDAY_RULE_UNDECIDED: "בחגים ובצומות נדרש אישור מיוחד. ניצור איתכם קשר.",
  FRIDAY_RULE_UNDECIDED: "ימי שישי טרם הוגדרו. נדרש תיאום.",
  LEAD_TIME: "התאריך קרוב מדי. נדרשת הזמנה מראש.",
  LEAD_TIME_UNDECIDED: "זמן ההזמנה המינימלי טרם נקבע.",
  BLACKOUT: "התאריך חסום.",
  PAST: "התאריך כבר עבר.",
  INVALID_DATE: "תאריך לא תקין.",
  DATE_REQUIRED: "צריך לבחור תאריך.",
  TIME_REQUIRED: "צריך לבחור שעת טקס.",
  LOCATION_REQUIRED: "צריך לבחור מקום: רחבת הכותל או עזרת ישראל.",
  BEFORE_OPENING: "השעה מוקדמת משעת הפתיחה.",
  ENDS_AFTER_KOTEL_WINDOW: "הטקס היה מסתיים אחרי חלון הפעילות ברחבת הכותל (עד 14:00).",
  ENDS_AFTER_SUNSET: "הטקס היה מסתיים אחרי השקיעה.",
  EZRAT_ISRAEL_OPENING_UNDECIDED: "שעת הפתיחה של עזרת ישראל טרם נקבעה.",
  CEREMONY_DURATION_UNDECIDED: "משך הטקס טרם נקבע.",
  FRIDAY_CLOSE: "הטקס היה מסתיים אחרי שעת הסגירה בימי שישי.",
};
export const heReason = (r: string) => REASONS[r] ?? r;
