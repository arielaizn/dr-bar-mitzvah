import type { QueryCtx, MutationCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { priceCart, type CartQuote, type LineQuote, type PricedService } from "./pricing";
import type { EffectiveRules } from "./settings";
import { checkCeremonyTime, checkDate, localToUtc } from "./calendar";

type Ctx = QueryCtx | MutationCtx;

export type BookabilityReason =
  | "QUOTE_REQUIRED"
  | "MISSING_CONFIG"
  | "DURATION_MISSING"
  | "NO_APPROVED_CAPACITY"
  | "BOOKING_DISABLED"
  | "BASE_SERVICE_NOT_BOOKABLE";

export async function publishedServices(ctx: Ctx): Promise<Map<string, Doc<"services">>> {
  const rows = await ctx.db
    .query("services")
    .withIndex("by_publication_category", (q) => q.eq("publicationStatus", "published"))
    .collect();
  return new Map(rows.map((s) => [s.slug, s]));
}

export function toPriced(s: Doc<"services">): PricedService {
  return { slug: s.slug, title: s.title, pricing: s.pricing, priceVersion: s.priceVersion, durationMinutes: s.durationMinutes };
}

export function quoteLines(services: Map<string, Doc<"services">>, lines: { serviceSlug: string; selections: Record<string, number> }[], event: Doc<"events">, rules: EffectiveRules): CartQuote {
  const priced = new Map([...services].map(([k, s]) => [k, toPriced(s)]));
  return priceCart(priced, lines, { departureCity: event.departureCity, approvedCentralCities: rules.approvedCentralCities });
}

export function usableResource(r: Doc<"resources">, rules: EffectiveRules) {
  return r.active && (r.approved || (r.sandboxOnly && rules.mode === "sandbox"));
}

export async function resourceFor(ctx: Ctx, slug: string, rules: EffectiveRules) {
  const rows = await ctx.db
    .query("resources")
    .withIndex("by_service", (q) => q.eq("serviceSlug", slug))
    .collect();
  return rows.find((r) => usableResource(r, rules)) ?? null;
}

/** Whether a priced line can be booked instantly, or must go through a quote request. */
export async function bookability(
  ctx: Ctx,
  service: Doc<"services"> | undefined,
  line: LineQuote,
  allLines: LineQuote[],
  services: Map<string, Doc<"services">>,
  rules: EffectiveRules,
): Promise<{ bookable: boolean; reasons: BookabilityReason[]; resource: Doc<"resources"> | null }> {
  const reasons: BookabilityReason[] = [];
  if (!service) return { bookable: false, reasons: ["BOOKING_DISABLED"], resource: null };
  if (!service.bookingEnabled) reasons.push("BOOKING_DISABLED");
  if (line.errors.includes("QUOTE_REQUIRED")) reasons.push("QUOTE_REQUIRED");
  if (service.missingConfig.length > 0) reasons.push("MISSING_CONFIG");
  if (service.pricing.model === "addonOnce") {
    const base = services.get(service.pricing.requires);
    const baseLine = allLines.find((l) => l.serviceSlug === service.pricing.model && false) ?? allLines.find((l) => l.serviceSlug === base?.slug);
    if (!base || !baseLine) reasons.push("BASE_SERVICE_NOT_BOOKABLE");
    else {
      const b = await bookability(ctx, base, baseLine, allLines, services, rules);
      if (!b.bookable) reasons.push("BASE_SERVICE_NOT_BOOKABLE");
    }
    return { bookable: reasons.length === 0, reasons, resource: null };
  }
  if (!line.durationMinutes) reasons.push("DURATION_MISSING");
  const resource = await resourceFor(ctx, service.slug, rules);
  if (!resource) reasons.push("NO_APPROVED_CAPACITY");
  return { bookable: reasons.length === 0, reasons: [...new Set(reasons)], resource };
}

export function unitsFor(service: Doc<"services">, line: LineQuote) {
  return service.capacityUnit === "perUnit" ? line.quantity : 1;
}

export function windowFor(service: Doc<"services">, durationMinutes: number, ceremonyStartUtc: number) {
  const start = ceremonyStartUtc + (service.reservationOffsetMinutes ?? 0) * 60000;
  return { startUtc: start, endUtc: start + durationMinutes * 60000 };
}

const DAY = 24 * 3600 * 1000;

/**
 * Units in use on [start,end). Counts confirmed reservations and holds that have not
 * expired *now* (expiry is checked here, not left to the cron).
 */
export async function usedUnits(ctx: Ctx, resourceId: Id<"resources">, startUtc: number, endUtc: number, now: number, excludeOrderId?: Id<"orders">) {
  const rows = await ctx.db
    .query("reservations")
    .withIndex("by_resource_start", (q) => q.eq("resourceId", resourceId).gte("startUtc", startUtc - DAY).lt("startUtc", endUtc))
    .collect();
  return rows
    .filter((r) => r.endUtc > startUtc && r.orderId !== excludeOrderId)
    .filter((r) => r.status === "confirmed" || (r.status === "hold" && r.expiresAt > now))
    .reduce((sum, r) => sum + r.quantity, 0);
}

export async function isBlocked(ctx: Ctx, dateLocal: string, resourceId: Id<"resources">) {
  const blocks = await ctx.db
    .query("dateBlocks")
    .withIndex("by_date_resource", (q) => q.eq("dateLocal", dateLocal))
    .collect();
  return blocks.some((b) => b.resourceId === undefined || b.resourceId === resourceId);
}

export type ScheduleCheck = {
  ok: boolean;
  dateReasons: string[];
  timeReasons: string[];
  startUtc: number | null;
  hebrewDate: string | null;
  holidays: string[];
  windowEndMinute: number | null;
};

export function scheduleCheck(event: Pick<Doc<"events">, "dateLocal" | "ceremonyStartMinute" | "location">, rules: EffectiveRules, now: number): ScheduleCheck {
  if (!event.dateLocal) return { ok: false, dateReasons: ["DATE_REQUIRED"], timeReasons: [], startUtc: null, hebrewDate: null, holidays: [], windowEndMinute: null };
  const startUtc = event.ceremonyStartMinute !== undefined ? localToUtc(event.dateLocal, event.ceremonyStartMinute) : undefined;
  const d = checkDate(event.dateLocal, rules, now, startUtc);
  const t = checkCeremonyTime(event.dateLocal, event.location, event.ceremonyStartMinute, rules);
  return {
    ok: d.ok && t.ok,
    dateReasons: d.reasons,
    timeReasons: t.reasons,
    startUtc: startUtc ?? null,
    hebrewDate: d.info?.hebrewDateHe ?? null,
    holidays: d.info?.holidays ?? [],
    windowEndMinute: t.windowEndMinute,
  };
}

export type LineAvailability = {
  serviceSlug: string;
  bookable: boolean;
  reasons: string[];
  available: boolean | null;
};

/** Preview only: no reservation is created. */
export async function lineAvailability(
  ctx: Ctx,
  quote: CartQuote,
  services: Map<string, Doc<"services">>,
  rules: EffectiveRules,
  event: Doc<"events">,
  schedule: ScheduleCheck,
  now: number,
): Promise<LineAvailability[]> {
  const out: LineAvailability[] = [];
  for (const line of quote.lines) {
    const service = services.get(line.serviceSlug);
    const b = await bookability(ctx, service, line, quote.lines, services, rules);
    let available: boolean | null = null;
    const reasons: string[] = [...b.reasons, ...line.errors];
    if (b.bookable && b.resource && schedule.ok && schedule.startUtc !== null && service && line.ok && line.durationMinutes) {
      const w = windowFor(service, line.durationMinutes, schedule.startUtc);
      const blocked = await isBlocked(ctx, event.dateLocal!, b.resource._id);
      const used = await usedUnits(ctx, b.resource._id, w.startUtc, w.endUtc, now);
      available = !blocked && used + unitsFor(service, line) <= b.resource.capacity;
      if (blocked) reasons.push("BLOCKED_DATE");
      else if (!available) reasons.push("NO_CAPACITY");
    } else if (b.bookable && service?.pricing.model === "addonOnce") {
      available = schedule.ok;
    }
    out.push({ serviceSlug: line.serviceSlug, bookable: b.bookable, reasons: [...new Set(reasons)], available });
  }
  return out;
}
