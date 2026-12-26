import { query } from "./_generated/server";
import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { readSettings, effectiveRules } from "./lib/settings";
import { resourceFor } from "./lib/booking";

/** Public projection: no supplier data, no internal config. */
async function project(ctx: Parameters<typeof resourceFor>[0], s: Doc<"services">, rules: ReturnType<typeof effectiveRules>) {
  const resource = await resourceFor(ctx, s.slug, rules);
  const addon = s.pricing.model === "addonOnce";
  const instantlyBookable = s.bookingEnabled && s.missingConfig.length === 0 && (addon || (!!s.durationMinutes && !!resource));
  return {
    slug: s.slug,
    title: s.title,
    category: s.category,
    description: s.description,
    included: s.included,
    conditions: s.conditions,
    asset: s.asset,
    pricing: s.pricing,
    priceVersion: s.priceVersion,
    // quote-only unless every required configuration exists
    quoteOnly: !instantlyBookable,
    sort: s.sort,
  };
}

export const listPublished = query({
  args: { category: v.optional(v.string()) },
  handler: async (ctx, { category }) => {
    const rules = effectiveRules(await readSettings(ctx));
    const rows = await ctx.db
      .query("services")
      .withIndex("by_publication_category", (q) => (category ? q.eq("publicationStatus", "published").eq("category", category) : q.eq("publicationStatus", "published")))
      .collect();
    const out = [];
    for (const s of rows.filter((s) => s.slug !== "zoom").sort((a, b) => a.sort - b.sort)) out.push(await project(ctx, s, rules));
    return out;
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const s = await ctx.db.query("services").withIndex("by_slug", (q) => q.eq("slug", slug)).first();
    if (slug === "zoom" || !s || s.publicationStatus !== "published") return null;
    return await project(ctx, s, effectiveRules(await readSettings(ctx)));
  },
});

/** Non-secret business facts for the footer / banners. */
export const siteInfo = query({
  args: {},
  handler: async (ctx) => {
    const s = await readSettings(ctx);
    const rules = effectiveRules(s);
    return {
      mode: rules.mode,
      checkoutOpen: rules.checkoutOpen,
      checkoutClosedReasons: rules.checkoutClosedReasons,
      demoFields: rules.demoFields,
      contactPhone: s.contactPhone,
      contactEmail: s.contactEmail,
      businessLegalName: s.businessLegalName,
      policyApproved: s.policyApproved,
    };
  },
});
