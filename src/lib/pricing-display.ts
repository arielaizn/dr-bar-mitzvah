import { OPTION_LABELS } from "@convex/lib/pricing";
export { OPTION_LABELS };

const INSTRUMENT_ORDER = Object.keys(OPTION_LABELS);
export function instrumentKeys(options: object) {
  const keys = Object.keys(options);
  return [...INSTRUMENT_ORDER.filter((key) => keys.includes(key)), ...keys.filter((key) => !INSTRUMENT_ORDER.includes(key))];
}

type P = { model: string; [k: string]: unknown };
export function fromPriceAgorot(p: P): number | null {
  switch (p.model) {
    case "sumOptions": {
      const o = Object.values(p.options as Record<string, number>);
      return o.length ? Math.min(...o) * (p.minTotalQuantity as number) : null;
    }
    case "perPersonPlusOnce": return (p.perPersonAgorot as number) * (p.minQuantity as number) + (p.onceAgorot as number);
    case "fixedConditional": case "fixed": case "addonOnce": return p.amountAgorot as number;
    case "exclusiveOptions": { const o = p.options as { amountAgorot: number }[]; return o.length ? Math.min(...o.map((x) => x.amountAgorot)) : null; }
    case "perPerson": return p.perPersonAgorot as number;
    default: return null;
  }
}
export function defaultSelections(p: P): Record<string, number> {
  switch (p.model) {
    case "sumOptions": return Object.fromEntries(Object.keys(p.options as object).map((k) => [k, 0]));
    case "perPersonPlusOnce": return { portions: p.minQuantity as number };
    case "perPerson": return { people: (p.minQuantity as number | undefined) ?? 1 };
    case "exclusiveOptions": { const o = p.options as { id: string }[]; return o[0] ? { [o[0].id]: 1 } : {}; }
    default: return { qty: 1 };
  }
}
