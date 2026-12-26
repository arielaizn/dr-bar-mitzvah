import { describe, expect, it } from "vitest";
import fixtures from "../convex/data/pricing-fixtures.json";
import { serviceSeeds } from "../convex/seed";
import { priceCart, type PricedService } from "../convex/lib/pricing";

const services = new Map<string, PricedService>(
  serviceSeeds().map((s) => [s.slug, { slug: s.slug, title: s.title, pricing: s.pricing, priceVersion: 1, durationMinutes: s.durationMinutes }]),
);
const ctx = { departureCity: "עיר לא מוגדרת", approvedCentralCities: [] as string[] };
const price = (slug: string, selections: Record<string, number>, extra: { serviceSlug: string; selections: Record<string, number> }[] = []) =>
  priceCart(services, [{ serviceSlug: slug, selections }, ...extra], ctx);

describe("server pricing fixtures (integer agorot, VAT included, no surcharge)", () => {
  const byCase = Object.fromEntries(fixtures.map((f) => [f.case, f]));
  it("musicians drum+sax", () => expect(price("musicians", { drum: 1, saxophone: 1 }).totalAgorot).toBe(byCase.drum_and_sax.expectedAgorot));
  it("two drums", () => expect(price("musicians", { drum: 2 }).totalAgorot).toBe(byCase.two_drums.expectedAgorot));
  it("single musician rejected", () => expect(price("musicians", { drum: 1 }).lines[0].errors).toContain("MIN_TWO_MUSICIANS"));
  it("breakfast 30 / 50", () => {
    expect(price("breakfast", { portions: 30 }).totalAgorot).toBe(byCase.breakfast30.expectedAgorot);
    expect(price("breakfast", { portions: 50 }).totalAgorot).toBe(byCase.breakfast50.expectedAgorot);
  });
  it("breakfast 29 rejected", () => expect(price("breakfast", { portions: 29 }).lines[0].errors).toContain("MIN_30_PORTIONS"));
  it("balloons exclusive options", () => {
    expect(price("balloons", { "25": 1 }).totalAgorot).toBe(byCase.balloons25.expectedAgorot);
    expect(price("balloons", { "50": 1 }).totalAgorot).toBe(byCase.balloons50.expectedAgorot);
    expect(price("balloons", { "25": 1, "50": 1 }).lines[0].errors).toContain("EXCLUSIVE_OPTION");
  });
  it("Ezrat Israel is a standalone exclusive choice (300 until 14:00, 500 from 12:00 to sunset)", () => {
    expect(price("ezrat-israel", { until14: 1 }).totalAgorot).toBe(30000);
    expect(price("ezrat-israel", { from12: 1 }).totalAgorot).toBe(50000);
    expect(price("ezrat-israel", { until14: 1, from12: 1 }).lines[0].errors).toContain("EXCLUSIVE_OPTION");
  });
  it("photography: 1800 / 2300 / 2 photographers 2300 (Kotel) / 2900 (full day)", () => {
    expect(price("photography", { kotel: 1 }).totalAgorot).toBe(180000);
    expect(price("photography", { fullDayOne: 1 }).totalAgorot).toBe(230000);
    expect(price("photography", { twoKotel: 1 }).totalAgorot).toBe(230000);
    expect(price("photography", { fullDayTwo: 1 }).totalAgorot).toBe(290000);
  });
  it("bus outside approved central cities is quote-only", () => expect(price("bus", { qty: 1 }).lines[0].errors).toContain("QUOTE_REQUIRED"));
  it("bus from an approved city is fixed price", () => {
    const q = priceCart(services, [{ serviceSlug: "bus", selections: { qty: 1 } }], { departureCity: "תל אביב", approvedCentralCities: ["תל אביב"] });
    expect(q.lines[0].ok).toBe(true);
  });
  it("restaurants are never checkout items", () => expect(price("restaurant", { qty: 1 }).lines[0].errors).toContain("RESTAURANT_NOT_CHECKOUT_ITEM"));
  it("rejects negative, fractional and absurd quantities", () => {
    expect(price("musicians", { drum: -1, saxophone: 3 }).lines[0].ok).toBe(false);
    expect(price("breakfast", { portions: 30.5 }).lines[0].ok).toBe(false);
    expect(price("breakfast", { portions: 1e9 }).lines[0].ok).toBe(false);
  });
});
