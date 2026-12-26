export function ils(agorot: number): string {
  return new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: agorot % 100 === 0 ? 0 : 2 }).format(agorot / 100);
}
export function minuteToTime(m: number | undefined | null): string {
  if (m === undefined || m === null) return "";
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
export function timeToMinute(t: string): number | undefined {
  const m = /^(\d{2}):(\d{2})$/.exec(t);
  return m ? Number(m[1]) * 60 + Number(m[2]) : undefined;
}
export function dateHe(dateLocal?: string | null): string {
  if (!dateLocal) return "";
  const [y, m, d] = dateLocal.split("-").map(Number);
  return new Intl.DateTimeFormat("he-IL", { dateStyle: "full", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}
export const LOCATION_HE = { kotel: "רחבת הכותל", ezratIsrael: "עזרת ישראל", undecided: "טרם הוחלט" } as const;
export const ORDER_STATUS_HE: Record<string, string> = {
  awaitingPayment: "ממתינה לתשלום",
  confirmed: "מאושרת",
  paymentFailed: "התשלום נכשל",
  expired: "פג תוקף השריון",
  paidNeedsReview: "התשלום התקבל. בבדיקה",
  cancelled: "בוטלה",
};
