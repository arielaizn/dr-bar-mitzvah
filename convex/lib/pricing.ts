/**
 * Pure pricing engine. All amounts are integer agorot, VAT included.
 * No VAT, surcharge, service fee or percentage is ever added here.
 */
import type { Infer } from "convex/values";
import type { vPricing } from "../schema";

export type Pricing = Infer<typeof vPricing>;
export type Selections = Record<string, number>;

export type PricedService = {
  slug: string;
  title: string;
  pricing: Pricing;
  priceVersion: number;
  durationMinutes?: number;
};

export type LineCode =
  | "MIN_TWO_MUSICIANS"
  | "MIN_30_PORTIONS"
  | "QUOTE_REQUIRED"
  | "RESTAURANT_NOT_CHECKOUT_ITEM"
  | "ADDON_REQUIRES_BASE"
  | "EXCLUSIVE_OPTION"
  | "UNKNOWN_SERVICE"
  | "VALIDATION";

export type LineQuote = {
  serviceSlug: string;
  title: string;
  ok: boolean;
  errors: LineCode[];
  totalAgorot: number | null;
  quantity: number;
  unitAgorot: number | null;
  breakdown: { label: string; agorot: number }[];
  durationMinutes: number | null;
  priceVersion: number | null;
};

export type QuoteContext = { departureCity?: string; approvedCentralCities: string[] };

export const RESTAURANT_SLUGS = new Set(["restaurant", "restaurants"]);
const MAX_QTY = 2000;

const isCount = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= MAX_QTY;

export const OPTION_LABELS: Record<string, string> = {
  drum: "תוף",
  saxophone: "סקסופון",
  clarinet: "קלרינט",
  guitar: "גיטרה",
  trumpet: "חצוצרה",
};

export function priceLine(
  service: PricedService | undefined,
  slug: string,
  selections: Selections,
  allSlugs: Set<string>,
  ctx: QuoteContext,
): LineQuote {
  const base: LineQuote = {
    serviceSlug: slug,
    title: service?.title ?? slug,
    ok: false,
    errors: [],
    totalAgorot: null,
    quantity: 0,
    unitAgorot: null,
    breakdown: [],
    durationMinutes: service?.durationMinutes ?? null,
    priceVersion: service?.priceVersion ?? null,
  };
  const err = (code: LineCode): LineQuote => ({ ...base, errors: [code] });
  if (RESTAURANT_SLUGS.has(slug)) return err("RESTAURANT_NOT_CHECKOUT_ITEM");
  if (!service) return err("UNKNOWN_SERVICE");
  for (const v of Object.values(selections)) if (!isCount(v)) return err("VALIDATION");
  const p = service.pricing;
  const done = (total: number, quantity: number, unit: number | null, breakdown: LineQuote["breakdown"], duration = base.durationMinutes): LineQuote => ({
    ...base,
    ok: true,
    totalAgorot: total,
    quantity,
    unitAgorot: unit,
    breakdown,
    durationMinutes: duration,
  });

  switch (p.model) {
    case "sumOptions": {
      let qty = 0;
      let total = 0;
      const breakdown: LineQuote["breakdown"] = [];
      for (const [key, count] of Object.entries(selections)) {
        if (count === 0) continue;
        const unit = p.options[key];
        if (unit === undefined) return err("VALIDATION");
        qty += count;
        total += unit * count;
        breakdown.push({ label: `${OPTION_LABELS[key] ?? key} × ${count}`, agorot: unit * count });
      }
      if (qty < p.minTotalQuantity) return err("MIN_TWO_MUSICIANS");
      return done(total, qty, null, breakdown);
    }
    case "perPersonPlusOnce": {
      const n = selections.portions;
      if (!isCount(n) || Object.keys(selections).some((k) => k !== "portions")) return err("VALIDATION");
      if (n < p.minQuantity) return err("MIN_30_PORTIONS");
      return done(n * p.perPersonAgorot + p.onceAgorot, n, p.perPersonAgorot, [
        { label: `${n} מנות × ${p.perPersonAgorot / 100} ₪`, agorot: n * p.perPersonAgorot },
        { label: "הובלה ועריכה (פעם אחת להזמנה)", agorot: p.onceAgorot },
      ]);
    }
    case "fixedConditional": {
      if (selections.qty !== 1) return err("VALIDATION");
      const city = ctx.departureCity?.trim();
      if (!city || !ctx.approvedCentralCities.includes(city)) return err("QUOTE_REQUIRED");
      return done(p.amountAgorot, 1, p.amountAgorot, [{ label: `${p.seats} מקומות, הלוך וחזור`, agorot: p.amountAgorot }]);
    }
    case "fixed": {
      if (selections.qty !== 1) return err("VALIDATION");
      return done(p.amountAgorot, 1, p.amountAgorot, [{ label: service.title, agorot: p.amountAgorot }]);
    }
    case "addonOnce": {
      if (selections.qty !== 1) return err("VALIDATION");
      if (!allSlugs.has(p.requires)) return err("ADDON_REQUIRES_BASE");
      return done(p.amountAgorot, 1, p.amountAgorot, [{ label: service.title, agorot: p.amountAgorot }]);
    }
    case "exclusiveOptions": {
      const chosen = Object.entries(selections).filter(([, c]) => c > 0);
      if (chosen.length !== 1 || chosen[0][1] !== 1) return err("EXCLUSIVE_OPTION");
      const opt = p.options.find((o) => o.id === chosen[0][0]);
      if (!opt) return err("VALIDATION");
      return done(opt.amountAgorot, 1, opt.amountAgorot, [{ label: opt.label, agorot: opt.amountAgorot }], opt.durationMinutes ?? base.durationMinutes);
    }
    case "perPerson": {
      const n = selections.people;
      if (!isCount(n) || n === 0) return err("VALIDATION");
      if (p.minQuantity === undefined) return err("QUOTE_REQUIRED");
      if (n < p.minQuantity) return err("VALIDATION");
      return done(n * p.perPersonAgorot, n, p.perPersonAgorot, [{ label: `${n} משתתפים`, agorot: n * p.perPersonAgorot }]);
    }
  }
}

export type CartQuote = { lines: LineQuote[]; totalAgorot: number; allPriced: boolean; versionKey: string };

export function priceCart(
  services: Map<string, PricedService>,
  lines: { serviceSlug: string; selections: Selections }[],
  ctx: QuoteContext,
): CartQuote {
  const slugs = new Set(lines.map((l) => l.serviceSlug));
  const quoted = lines.map((l) => priceLine(services.get(l.serviceSlug), l.serviceSlug, l.selections, slugs, ctx));
  const totalAgorot = quoted.reduce((sum, l) => sum + (l.ok ? (l.totalAgorot ?? 0) : 0), 0);
  return {
    lines: quoted,
    totalAgorot,
    allPriced: quoted.length > 0 && quoted.every((l) => l.ok),
    versionKey: versionKeyFor(quoted),
  };
}

/** Stable key describing which price versions a quote was computed against. */
export function versionKeyFor(lines: LineQuote[]): string {
  return lines
    .map((l) => `${l.serviceSlug}@${l.priceVersion ?? 0}`)
    .sort()
    .join("|");
}

export function formatILS(agorot: number): string {
  return new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: agorot % 100 === 0 ? 0 : 2 }).format(agorot / 100);
}
