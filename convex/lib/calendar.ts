import { HDate, HebrewCalendar, Location, Zmanim, flags, months } from "@hebcal/core";
import type { EffectiveRules } from "./settings";

export const TZ = "Asia/Jerusalem";
export const KOTEL_OPEN_MINUTE = 8 * 60;
export const KOTEL_CLOSE_MINUTE = 14 * 60;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseDateLocal(dateLocal: string): { y: number; m: number; d: number } | null {
  const match = DATE_RE.exec(dateLocal);
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) return null;
  return { y, m, d };
}

/** Offset in minutes of `tz` at the instant `utcMs` (DST-aware, no fixed offset). */
function tzOffsetMinutes(utcMs: number, tz = TZ): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - utcMs) / 60000);
}

/** Converts a Jerusalem local date + minute-of-day to a UTC epoch (ms). */
export function localToUtc(dateLocal: string, minuteOfDay: number, tz = TZ): number {
  const p = parseDateLocal(dateLocal);
  if (!p) throw new Error("bad date");
  const naive = Date.UTC(p.y, p.m - 1, p.d, 0, minuteOfDay);
  let utc = naive - tzOffsetMinutes(naive, tz) * 60000;
  const off2 = tzOffsetMinutes(utc, tz);
  utc = naive - off2 * 60000;
  return utc;
}

export function todayLocal(nowMs: number, tz = TZ): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(nowMs));
}

export function addDays(dateLocal: string, days: number): string {
  const p = parseDateLocal(dateLocal)!;
  const t = new Date(Date.UTC(p.y, p.m - 1, p.d + days));
  return t.toISOString().slice(0, 10);
}

function civilDate(dateLocal: string): Date {
  const p = parseDateLocal(dateLocal)!;
  // Local-noon civil date; the Hebrew date of the *daytime* is what matters for a morning event.
  return new Date(p.y, p.m - 1, p.d, 12);
}

export function weekday(dateLocal: string): number {
  const p = parseDateLocal(dateLocal)!;
  return new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay();
}

export type DayInfo = {
  dateLocal: string;
  weekday: number;
  hebrewDate: string;
  hebrewDateHe: string;
  isRoshChodesh: boolean;
  isChanukah: boolean;
  isChag: boolean;
  isMajorFast: boolean;
  isCholHamoed: boolean;
  holidays: string[];
};

export function dayInfo(dateLocal: string): DayInfo {
  const hd = new HDate(civilDate(dateLocal));
  const events = HebrewCalendar.getHolidaysOnDate(hd, true) ?? [];
  const has = (f: number) => events.some((e) => (e.getFlags() & f) !== 0);
  // Daytime Chanukah: 25 Kislev + 7 days (candle-lighting events fall on the eve, so compute directly).
  const chanukahStart = new HDate(25, months.KISLEV, hd.getFullYear()).abs();
  const isChanukah = hd.abs() >= chanukahStart && hd.abs() < chanukahStart + 8;
  return {
    dateLocal,
    weekday: weekday(dateLocal),
    hebrewDate: hd.toString(),
    hebrewDateHe: hd.renderGematriya(true),
    isRoshChodesh: has(flags.ROSH_CHODESH),
    isChanukah,
    isChag: has(flags.CHAG),
    isMajorFast: has(flags.MAJOR_FAST),
    isCholHamoed: has(flags.CHOL_HAMOED),
    holidays: events.map((e) => e.render("he")),
  };
}

export function sunsetMinute(dateLocal: string): number {
  const loc = Location.lookup("Jerusalem")!;
  const z = new Zmanim(loc, civilDate(dateLocal), false);
  const sunset = z.sunset();
  const local = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(sunset);
  const [h, m] = local.split(":").map(Number);
  return h * 60 + m;
}

export type DateReason =
  | "INVALID_DATE"
  | "SHABBAT"
  | "NOT_APPROVED_WEEKDAY"
  | "HOLIDAY_RULE_UNDECIDED"
  | "FRIDAY_RULE_UNDECIDED"
  | "LEAD_TIME"
  | "LEAD_TIME_UNDECIDED"
  | "BLACKOUT"
  | "PAST";

export type TimeReason =
  | "TIME_REQUIRED"
  | "LOCATION_REQUIRED"
  | "BEFORE_OPENING"
  | "ENDS_AFTER_KOTEL_WINDOW"
  | "ENDS_AFTER_SUNSET"
  | "EZRAT_ISRAEL_OPENING_UNDECIDED"
  | "CEREMONY_DURATION_UNDECIDED"
  | "FRIDAY_CLOSE";

/**
 * Business-day eligibility. Approved: Monday/Thursday, Rosh Chodesh and Chanukah,
 * within Sunday–Friday. Shabbat always blocked. Festivals never open just because
 * they coincide with Rosh Chodesh / Chanukah.
 */
export function checkDate(dateLocal: string, rules: EffectiveRules, nowMs: number, ceremonyStartUtc?: number): { ok: boolean; reasons: DateReason[]; info: DayInfo | null } {
  if (!parseDateLocal(dateLocal)) return { ok: false, reasons: ["INVALID_DATE"], info: null };
  const info = dayInfo(dateLocal);
  const reasons: DateReason[] = [];
  const today = todayLocal(nowMs);
  if (dateLocal <= today) reasons.push("PAST");
  if (info.weekday === 6) reasons.push("SHABBAT");
  else {
    const approvedDay = info.weekday === 1 || info.weekday === 4 || info.isRoshChodesh || info.isChanukah;
    if (!approvedDay) reasons.push("NOT_APPROVED_WEEKDAY");
    if (info.isChag || info.isMajorFast || info.isCholHamoed) reasons.push("HOLIDAY_RULE_UNDECIDED");
    if (info.weekday === 5 && rules.fridayCloseMinute === null) reasons.push("FRIDAY_RULE_UNDECIDED");
  }
  if (rules.blackoutDates.includes(dateLocal)) reasons.push("BLACKOUT");
  if (rules.leadTimeMode === null) reasons.push("LEAD_TIME_UNDECIDED");
  else if (rules.leadTimeMode === "calendarDays7") {
    if (dateLocal < addDays(today, 7)) reasons.push("LEAD_TIME");
  } else if (rules.leadTimeMode === "hours168") {
    const start = ceremonyStartUtc ?? localToUtc(dateLocal, 23 * 60 + 59);
    if (start - nowMs < 168 * 3600 * 1000) reasons.push("LEAD_TIME");
  }
  return { ok: reasons.length === 0, reasons: [...new Set(reasons)], info };
}

/** The whole ceremony (start + duration) must fit the location's window. */
export function checkCeremonyTime(
  dateLocal: string,
  location: "kotel" | "ezratIsrael" | "undecided",
  startMinute: number | undefined,
  rules: EffectiveRules,
): { ok: boolean; reasons: TimeReason[]; endMinute: number | null; windowEndMinute: number | null } {
  const reasons: TimeReason[] = [];
  if (startMinute === undefined) return { ok: false, reasons: ["TIME_REQUIRED"], endMinute: null, windowEndMinute: null };
  if (location === "undecided") return { ok: false, reasons: ["LOCATION_REQUIRED"], endMinute: null, windowEndMinute: null };
  const duration = rules.ceremonyDurationMinutes;
  if (duration === null) reasons.push("CEREMONY_DURATION_UNDECIDED");
  const end = startMinute + (duration ?? 0);
  let windowEnd: number;
  if (location === "kotel") {
    windowEnd = KOTEL_CLOSE_MINUTE;
    if (startMinute < KOTEL_OPEN_MINUTE) reasons.push("BEFORE_OPENING");
    if (end > KOTEL_CLOSE_MINUTE) reasons.push("ENDS_AFTER_KOTEL_WINDOW");
  } else {
    windowEnd = sunsetMinute(dateLocal);
    if (rules.ezratIsraelOpenMinute === null) reasons.push("EZRAT_ISRAEL_OPENING_UNDECIDED");
    else if (startMinute < rules.ezratIsraelOpenMinute) reasons.push("BEFORE_OPENING");
    if (end > windowEnd) reasons.push("ENDS_AFTER_SUNSET");
  }
  if (weekday(dateLocal) === 5 && rules.fridayCloseMinute !== null && end > rules.fridayCloseMinute) reasons.push("FRIDAY_CLOSE");
  return { ok: reasons.length === 0, reasons, endMinute: end, windowEndMinute: windowEnd };
}
