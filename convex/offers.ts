import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import { v, type Infer } from "convex/values";
import { requireAdmin } from "./lib/authz";
import { audit } from "./lib/audit";
import { fail } from "./lib/errors";
import defaults from "./data/packages.json";

const vPackage = v.object({
  id: v.string(),
  name: v.string(),
  tagline: v.string(),
  summary: v.string(),
  priceAgorot: v.number(),
  maxGuests: v.number(),
  hours: v.string(),
  compare: v.object({ core: v.string(), transport: v.string(), food: v.string(), media: v.string(), management: v.string() }),
  included: v.array(v.object({ title: v.string(), items: v.array(v.string()) })),
  schedule: v.array(v.object({ time: v.string(), title: v.string(), text: v.string() })),
  scheduleNote: v.string(),
  responsibility: v.union(v.null(), v.object({ ours: v.array(v.string()), family: v.array(v.string()), note: v.string() })),
  addons: v.array(v.object({ title: v.string(), text: v.string(), price: v.string() })),
  addonsNote: v.string(),
  terms: v.array(v.string()),
  notes: v.array(v.string()),
});
export const vOffers = v.object({ priceNote: v.string(), bespokeFromAgorot: v.number(), packages: v.array(vPackage) });
export type Offers = Infer<typeof vOffers>;

export const DEFAULT_OFFERS: Offers = { priceNote: defaults.priceNote, bespokeFromAgorot: defaults.bespoke.fromAgorot, packages: defaults.packages };

/** המקור היחיד למחיר ולתכולה של החבילות: מה שהמנהל שמר, ואם לא שמר, הצעות המחיר שבקובץ. */
export async function readOffers(ctx: QueryCtx): Promise<Offers> {
  const row = await ctx.db.query("settings").withIndex("by_key", (q) => q.eq("key", "offers")).first();
  return row ? (row.value as Offers) : DEFAULT_OFFERS;
}

export const get = query({ args: {}, handler: async (ctx) => await readOffers(ctx) });

export const adminSave = mutation({
  args: { adminToken: v.string(), offers: vOffers },
  handler: async (ctx, { adminToken, offers }) => {
    const admin = await requireAdmin(ctx, adminToken);
    const money = (n: number) => Number.isInteger(n) && n >= 0 && n <= 100_000_000;
    if (!money(offers.bespokeFromAgorot) || offers.packages.length < 1 || offers.packages.length > 6) fail("VALIDATION", "offers");
    const ids = new Set<string>();
    for (const p of offers.packages) {
      if (!/^[a-z0-9-]{1,40}$/.test(p.id) || ids.has(p.id) || !p.name.trim() || !money(p.priceAgorot) || !Number.isInteger(p.maxGuests) || p.maxGuests < 1 || p.maxGuests > 2000) fail("VALIDATION", "package");
      ids.add(p.id);
    }
    if (JSON.stringify(offers).length > 120_000) fail("VALIDATION", "tooLarge");
    const now = Date.now();
    const row = await ctx.db.query("settings").withIndex("by_key", (q) => q.eq("key", "offers")).first();
    if (row) await ctx.db.patch(row._id, { value: offers, approvedAt: now, updatedAt: now });
    else await ctx.db.insert("settings", { key: "offers", value: offers, approvedAt: now, updatedAt: now });
    await audit(ctx, admin._id, "offers.update", "settings", "offers", { prices: offers.packages.map((p) => `${p.id}:${p.priceAgorot}`), bespokeFromAgorot: offers.bespokeFromAgorot });
    return null;
  },
});

export const adminReset = mutation({
  args: { adminToken: v.string() },
  handler: async (ctx, { adminToken }) => {
    const admin = await requireAdmin(ctx, adminToken);
    const row = await ctx.db.query("settings").withIndex("by_key", (q) => q.eq("key", "offers")).first();
    if (row) await ctx.db.delete(row._id);
    await audit(ctx, admin._id, "offers.reset", "settings", "offers", {});
    return null;
  },
});
