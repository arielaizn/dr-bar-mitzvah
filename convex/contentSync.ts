import { internalMutation } from "./_generated/server";
import { RESTAURANT_CATALOG } from "./lib/restaurantCatalog";
import { DEFAULT_OFFERS, type Offers } from "./offers";
import { serviceSeeds } from "./seed";

const REVISED_SERVICES = new Set(["musicians", "cantor", "photography", "breakfast", "digital-album"]);
const REVISION = "תיקוני אתר דצמבר 2026";

export const run = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const changed: string[] = [];
    for (const service of serviceSeeds().filter((s) => REVISED_SERVICES.has(s.slug))) {
      const row = await ctx.db.query("services").withIndex("by_slug", (q) => q.eq("slug", service.slug)).first();
      if (!row) {
        if (service.slug !== "digital-album") continue;
        const serviceId = await ctx.db.insert("services", {
          ...service, priceVersion: 1, publicationStatus: "published", bookingEnabled: true, sort: 3.5, updatedAt: now,
        });
        await ctx.db.insert("priceVersions", { serviceId, version: 1, effectiveAt: now, pricing: service.pricing, note: REVISION });
      } else {
        const pricingChanged = service.slug === "photography" && JSON.stringify(row.pricing) !== JSON.stringify(service.pricing);
        await ctx.db.patch(row._id, {
          title: service.title, description: service.description, included: service.included, conditions: service.conditions, updatedAt: now,
          ...(pricingChanged ? { pricing: service.pricing, priceVersion: row.priceVersion + 1 } : {}),
        });
        if (pricingChanged) {
          await ctx.db.insert("priceVersions", { serviceId: row._id, version: row.priceVersion + 1, effectiveAt: now, pricing: service.pricing, note: REVISION });
        }
      }
      changed.push(service.slug);
    }
    const zoom = await ctx.db.query("services").withIndex("by_slug", (q) => q.eq("slug", "zoom")).first();
    if (zoom?.publicationStatus === "published") {
      await ctx.db.patch(zoom._id, { publicationStatus: "draft", bookingEnabled: false, updatedAt: now });
      changed.push("zoom");
    }

    const row = await ctx.db.query("settings").withIndex("by_key", (q) => q.eq("key", "offers")).first();
    if (row) {
      const saved = row.value as Offers;
      const packages = saved.packages.map((pkg) => {
        const revised = DEFAULT_OFFERS.packages.find((item) => item.id === pkg.id);
        if (!revised) return pkg;
        return {
          ...pkg,
          terms: revised.terms,
          addons: revised.addons,
          addonsNote: revised.addonsNote,
          ...(pkg.id === "extended" ? {
            hours: revised.hours, compare: { ...pkg.compare, core: revised.compare.core, food: revised.compare.food, media: revised.compare.media },
            included: revised.included, schedule: revised.schedule,
          } : {}),
        };
      });
      await ctx.db.patch(row._id, { value: { ...saved, priceNote: "", bespokeFromAgorot: DEFAULT_OFFERS.bespokeFromAgorot, packages }, updatedAt: now });
      changed.push("offers");
    }
    const motza = await ctx.db.query("restaurants").withIndex("by_slug", (q) => q.eq("slug", "restaurant-17")).first();
    const menu = RESTAURANT_CATALOG.find((restaurant) => restaurant.id === "17")?.menus[0];
    if (motza && menu && !motza.menus?.length) {
      await ctx.db.patch(motza._id, {
        adultFromAgorot: menu.adultAgorot ?? undefined, verifiedAt: now, updatedAt: now,
        menus: [{
          name: menu.name, adultAgorot: menu.adultAgorot ?? undefined, service: menu.service ?? undefined,
          vat: menu.vat ?? undefined, notes: menu.notes ?? undefined, link: "/menus/motza_events.pdf",
        }],
      });
      changed.push("restaurant-17");
    }
    return changed;
  },
});
