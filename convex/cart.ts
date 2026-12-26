import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { requireOwnedEvent } from "./lib/authz";
import { fail } from "./lib/errors";
import { readSettings, effectiveRules } from "./lib/settings";
import { lineAvailability, publishedServices, quoteLines, scheduleCheck } from "./lib/booking";
import { vSelections } from "./schema";
import * as val from "./lib/validate";

async function cartFor(ctx: QueryCtx, familyId: Id<"families">, eventId: Id<"events">) {
  return await ctx.db.query("carts").withIndex("by_family_event", (q) => q.eq("familyId", familyId).eq("eventId", eventId)).first();
}

/** Server-side quote + availability preview for the cart. Totals come only from here. */
export const get = query({
  args: { eventId: v.id("events") },
  handler: async (ctx, { eventId }) => {
    const { family, event } = await requireOwnedEvent(ctx, eventId);
    const cart = await cartFor(ctx, family._id, eventId);
    const rules = effectiveRules(await readSettings(ctx));
    const services = await publishedServices(ctx);
    const lines = cart?.lines ?? [];
    const quote = quoteLines(services, lines, event, rules);
    const now = Date.now();
    const schedule = scheduleCheck(event, rules, now);
    const availability = await lineAvailability(ctx, quote, services, rules, event, schedule, now);
    return {
      revision: cart?.revision ?? 0,
      lines: lines.map((l, i) => ({
        serviceSlug: l.serviceSlug,
        selections: l.selections,
        priceChanged: quote.lines[i]?.ok === true && quote.lines[i].totalAgorot !== l.acceptedTotalAgorot,
        acceptedTotalAgorot: l.acceptedTotalAgorot,
        quote: quote.lines[i],
        availability: availability[i],
      })),
      totalAgorot: quote.totalAgorot,
      allPriced: quote.allPriced,
      versionKey: quote.versionKey,
      schedule,
      rules: { mode: rules.mode, checkoutOpen: rules.checkoutOpen, closedReasons: rules.checkoutClosedReasons, demoFields: rules.demoFields, holdMinutes: rules.holdMinutes },
    };
  },
});

export const setLine = mutation({
  args: { eventId: v.id("events"), serviceSlug: v.string(), selections: vSelections },
  handler: async (ctx, { eventId, serviceSlug, selections }) => {
    const { family, event } = await requireOwnedEvent(ctx, eventId);
    const services = await publishedServices(ctx);
    if (!services.has(serviceSlug)) fail("NOT_FOUND");
    for (const [k, n] of Object.entries(selections)) {
      if (k.length > 40 || !Number.isInteger(n) || n < 0 || n > 2000) fail("VALIDATION", "selections");
    }
    const cart = await cartFor(ctx, family._id, eventId);
    const others = (cart?.lines ?? []).filter((l) => l.serviceSlug !== serviceSlug);
    const rules = effectiveRules(await readSettings(ctx));
    const tentative = [...others, { serviceSlug, selections, acceptedPriceVersion: 0, acceptedTotalAgorot: 0 }];
    const quote = quoteLines(services, tentative, event, rules);
    const mine = quote.lines.find((l) => l.serviceSlug === serviceSlug)!;
    const lines = [...others, { serviceSlug, selections, acceptedPriceVersion: mine.priceVersion ?? 0, acceptedTotalAgorot: mine.totalAgorot ?? 0 }];
    if (lines.length > 20) fail("VALIDATION", "tooManyLines");
    const now = Date.now();
    if (cart) await ctx.db.patch(cart._id, { lines, revision: cart.revision + 1, updatedAt: now });
    else await ctx.db.insert("carts", { familyId: family._id, eventId, lines, revision: 1, updatedAt: now });
    // The line is stored even when it cannot be priced yet, so the family can see why (error codes in `cart.get`).
    return { ok: mine.ok, errors: mine.errors };
  },
});

export const removeLine = mutation({
  args: { eventId: v.id("events"), serviceSlug: v.string() },
  handler: async (ctx, { eventId, serviceSlug }) => {
    const { family } = await requireOwnedEvent(ctx, eventId);
    const cart = await cartFor(ctx, family._id, eventId);
    if (!cart) return null;
    await ctx.db.patch(cart._id, { lines: cart.lines.filter((l) => l.serviceSlug !== serviceSlug), revision: cart.revision + 1, updatedAt: Date.now() });
    return null;
  },
});

/** Re-accept current prices after the family has seen them change. */
export const acceptPrices = mutation({
  args: { eventId: v.id("events") },
  handler: async (ctx, { eventId }) => {
    const { family, event } = await requireOwnedEvent(ctx, eventId);
    const cart = await cartFor(ctx, family._id, eventId);
    if (!cart) return null;
    const rules = effectiveRules(await readSettings(ctx));
    const quote = quoteLines(await publishedServices(ctx), cart.lines, event, rules);
    const lines = cart.lines.map((l, i) => ({ ...l, acceptedPriceVersion: quote.lines[i].priceVersion ?? 0, acceptedTotalAgorot: quote.lines[i].totalAgorot ?? 0 }));
    await ctx.db.patch(cart._id, { lines, revision: cart.revision + 1, updatedAt: Date.now() });
    return null;
  },
});

/** Quote-only services: an inquiry, not a purchase. */
export const requestQuote = mutation({
  args: { eventId: v.id("events"), serviceSlug: v.string(), selections: vSelections, notes: v.optional(v.string()) },
  handler: async (ctx, { eventId, serviceSlug, selections, notes }) => {
    const { family } = await requireOwnedEvent(ctx, eventId);
    const services = await publishedServices(ctx);
    if (!services.has(serviceSlug)) fail("NOT_FOUND");
    const recent = await ctx.db.query("quoteRequests").withIndex("by_family", (q) => q.eq("familyId", family._id)).order("desc").take(20);
    const dup = recent.find((r) => r.eventId === eventId && r.serviceSlug === serviceSlug && r.status === "open");
    if (dup) return dup._id;
    if (recent.filter((r) => r.status === "open").length >= 10) fail("VALIDATION", "tooManyOpenRequests");
    return await ctx.db.insert("quoteRequests", {
      familyId: family._id,
      eventId,
      serviceSlug,
      selections,
      notes: val.text(notes, "notes", 1000),
      status: "open",
      createdAt: Date.now(),
    });
  },
});
