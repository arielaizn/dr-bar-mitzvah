import { action, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { ConvexError } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { requireOwnedEvent, requireOwnedOrder, requireFamily } from "./lib/authz";
import { fail } from "./lib/errors";
import { audit } from "./lib/audit";
import { readSettings, effectiveRules } from "./lib/settings";
import { bookability, isBlocked, publishedServices, quoteLines, scheduleCheck, unitsFor, usedUnits, windowFor } from "./lib/booking";
import { CURRENT_POLICY_VERSION } from "./families";

const OPEN_STATUSES = new Set(["awaitingPayment", "paymentFailed"]);

async function releaseOrder(ctx: { db: any }, orderId: Id<"orders">) {
  const res = await ctx.db.query("reservations").withIndex("by_order", (q: any) => q.eq("orderId", orderId)).collect();
  for (const r of res) if (r.status === "hold") await ctx.db.patch(r._id, { status: "released" });
}

/**
 * Atomically re-quotes on the server, checks the calendar and capacity, and creates the order
 * plus capacity holds in a single transaction. Nothing the browser sends is trusted for price.
 */
export const reserve = mutation({
  args: {
    eventId: v.id("events"),
    cartRevision: v.number(),
    quoteVersion: v.string(),
    expectedTotalAgorot: v.number(),
    checkoutKey: v.string(),
    acceptTerms: v.boolean(),
  },
  handler: async (ctx, args) => {
    const { user, family, event } = await requireOwnedEvent(ctx, args.eventId);
    if (args.checkoutKey.length < 8 || args.checkoutKey.length > 80) fail("VALIDATION", "checkoutKey");
    // Idempotent for double submit / retry.
    const prior = await ctx.db.query("orders").withIndex("by_family_checkoutKey", (q) => q.eq("familyId", family._id).eq("checkoutKey", args.checkoutKey)).first();
    if (prior) return { orderId: prior._id, holdExpiresAt: prior.holdExpiresAt };

    const settings = await readSettings(ctx);
    const rules = effectiveRules(settings);
    if (!rules.checkoutOpen) fail("CHECKOUT_DISABLED", rules.checkoutClosedReasons.join(","));
    if (!args.acceptTerms) fail("VALIDATION", "terms");
    const now = Date.now();
    const cart = await ctx.db.query("carts").withIndex("by_family_event", (q) => q.eq("familyId", family._id).eq("eventId", event._id)).first();
    if (!cart || cart.lines.length === 0) fail("VALIDATION", "emptyCart");
    if (cart.revision !== args.cartRevision) fail("PRICE_CHANGED", "cart");
    const services = await publishedServices(ctx);
    const quote = quoteLines(services, cart.lines, event, rules);
    if (!quote.allPriced) fail("QUOTE_REQUIRED");
    if (quote.versionKey !== args.quoteVersion || quote.totalAgorot !== args.expectedTotalAgorot) fail("PRICE_CHANGED");
    for (const [i, l] of cart.lines.entries()) if (quote.lines[i].totalAgorot !== l.acceptedTotalAgorot) fail("PRICE_CHANGED");
    const schedule = scheduleCheck(event, rules, now);
    if (!schedule.ok || schedule.startUtc === null) fail("VALIDATION", "SCHEDULE:" + [...schedule.dateReasons, ...schedule.timeReasons].join(","));

    // Supersede this family's older open order for the event: release its capacity first.
    const mine = await ctx.db.query("orders").withIndex("by_family_created", (q) => q.eq("familyId", family._id)).collect();
    for (const o of mine) {
      if (o.eventId === event._id && OPEN_STATUSES.has(o.status)) {
        await ctx.db.patch(o._id, { status: "cancelled", updatedAt: now, reviewNote: "SUPERSEDED" });
        await releaseOrder(ctx, o._id);
      }
    }

    const holds: { resourceId: Id<"resources">; startUtc: number; endUtc: number; quantity: number }[] = [];
    for (const line of quote.lines) {
      const service = services.get(line.serviceSlug)!;
      const b = await bookability(ctx, service, line, quote.lines, services, rules);
      if (!b.bookable) fail("QUOTE_REQUIRED", `${line.serviceSlug}:${b.reasons.join(",")}`);
      if (!b.resource || !line.durationMinutes) continue; // add-on rides on its base service
      const w = windowFor(service, line.durationMinutes, schedule.startUtc);
      if (await isBlocked(ctx, event.dateLocal!, b.resource._id)) fail("AVAILABILITY_CHANGED", line.serviceSlug);
      const used = await usedUnits(ctx, b.resource._id, w.startUtc, w.endUtc, now);
      const need = unitsFor(service, line);
      if (used + need > b.resource.capacity) fail("AVAILABILITY_CHANGED", line.serviceSlug);
      holds.push({ resourceId: b.resource._id, ...w, quantity: need });
    }

    const holdMinutes = rules.holdMinutes!;
    const holdExpiresAt = now + holdMinutes * 60000;
    const orderId = await ctx.db.insert("orders", {
      familyId: family._id,
      eventId: event._id,
      status: "awaitingPayment",
      amountAgorot: quote.totalAgorot,
      currency: "ILS",
      priceVersion: quote.versionKey,
      policyVersion: CURRENT_POLICY_VERSION,
      eventSnapshot: {
        boyName: event.boyName,
        dateLocal: event.dateLocal!,
        ceremonyStartMinute: event.ceremonyStartMinute!,
        location: event.location,
        adults: event.adults,
        children: event.children,
      },
      checkoutKey: args.checkoutKey,
      paymentMode: rules.mode,
      holdExpiresAt,
      createdAt: now,
      updatedAt: now,
    });
    for (const [i, line] of quote.lines.entries()) {
      const service = services.get(line.serviceSlug)!;
      await ctx.db.insert("orderItems", {
        orderId,
        serviceId: service._id,
        serviceSlug: line.serviceSlug,
        titleSnapshot: line.title,
        selectionsSnapshot: cart.lines[i].selections,
        breakdown: line.breakdown,
        includedSnapshot: service.included,
        quantity: line.quantity,
        unitAgorot: line.unitAgorot ?? 0,
        totalAgorot: line.totalAgorot!,
        durationSnapshot: line.durationMinutes ?? 0,
        priceVersion: line.priceVersion ?? 0,
      });
    }
    for (const h of holds) await ctx.db.insert("reservations", { orderId, ...h, expiresAt: holdExpiresAt, status: "hold" });
    await ctx.db.insert("consents", { userId: user._id, policyVersion: CURRENT_POLICY_VERSION, acceptedAt: now, purpose: "terms" });
    await audit(ctx, user._id, "order.reserve", "orders", orderId, { amountAgorot: quote.totalAgorot, mode: rules.mode });
    return { orderId, holdExpiresAt };
  },
});

export const cancelOpenOrder = mutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, { orderId }) => {
    const { user, order } = await requireOwnedOrder(ctx, orderId);
    if (!OPEN_STATUSES.has(order.status)) fail("PAYMENT_PENDING");
    await ctx.db.patch(orderId, { status: "cancelled", updatedAt: Date.now(), reviewNote: "FAMILY_CANCELLED_BEFORE_PAYMENT" });
    await releaseOrder(ctx, orderId);
    await audit(ctx, user._id, "order.cancelOpen", "orders", orderId, {});
    return null;
  },
});

/** Internal: validated attempt creation. Re-checks ownership and hold from the DB. */
export const prepareAttempt = internalMutation({
  args: { orderId: v.id("orders"), attemptKey: v.string() },
  handler: async (ctx, { orderId, attemptKey }) => {
    const { order } = await requireOwnedOrder(ctx, orderId);
    if (attemptKey.length < 8 || attemptKey.length > 80) fail("VALIDATION", "attemptKey");
    const existing = await ctx.db.query("paymentAttempts").withIndex("by_attemptKey", (q) => q.eq("attemptKey", attemptKey)).first();
    if (existing) {
      if (existing.orderId !== orderId) fail("NOT_FOUND");
      return { attemptId: existing._id, amountAgorot: existing.amountAgorot, redirectUrl: existing.redirectUrl ?? null, mode: order.paymentMode };
    }
    const now = Date.now();
    if (!OPEN_STATUSES.has(order.status)) fail("PAYMENT_PENDING", order.status);
    if (order.holdExpiresAt <= now) fail("AVAILABILITY_CHANGED", "HOLD_EXPIRED");
    const rules = effectiveRules(await readSettings(ctx));
    if (!rules.checkoutOpen || rules.mode !== order.paymentMode) fail("CHECKOUT_DISABLED");
    const attemptId = await ctx.db.insert("paymentAttempts", {
      orderId,
      attemptKey,
      provider: rules.mode === "live" ? "live" : "sandbox",
      status: "created",
      amountAgorot: order.amountAgorot,
      createdAt: now,
      updatedAt: now,
    });
    return { attemptId, amountAgorot: order.amountAgorot, redirectUrl: null, mode: order.paymentMode };
  },
});

export const recordSession = internalMutation({
  args: { attemptId: v.id("paymentAttempts"), sessionId: v.string(), redirectUrl: v.string() },
  handler: async (ctx, a) => {
    await ctx.db.patch(a.attemptId, { providerSessionId: a.sessionId, redirectUrl: a.redirectUrl, status: "providerPending", updatedAt: Date.now() });
  },
});
export const markAttemptError = internalMutation({
  args: { attemptId: v.id("paymentAttempts"), error: v.string() },
  handler: async (ctx, a) => {
    await ctx.db.patch(a.attemptId, { status: "failed", lastError: a.error.slice(0, 200), updatedAt: Date.now() });
  },
});
export const createSandboxSession = internalMutation({
  args: { attemptId: v.id("paymentAttempts") },
  handler: async (ctx, { attemptId }) => {
    if (process.env.PAYMENT_MODE === "live") fail("PROVIDER_UNAVAILABLE");
    const attempt = await ctx.db.get(attemptId);
    if (!attempt) fail("NOT_FOUND");
    const sessionId = "sbx_" + crypto.randomUUID().replace(/-/g, "");
    await ctx.db.insert("sandboxProviderSessions", {
      sessionId,
      orderRef: String(attempt.orderId),
      amountAgorot: attempt.amountAgorot,
      currency: "ILS",
      status: "pending",
      refundedAgorot: 0,
      createdAt: Date.now(),
    });
    return sessionId;
  },
});

/**
 * Starts a payment with the provider. Only the sandbox provider exists; the real
 * provider's API is not guessed: in live mode this reports PROVIDER_UNAVAILABLE.
 */
export const startPayment = action({
  args: { orderId: v.id("orders"), attemptKey: v.string() },
  handler: async (ctx, { orderId, attemptKey }): Promise<{ redirectUrl: string; sandbox: boolean }> => {
    const prep = await ctx.runMutation(internal.checkout.prepareAttempt, { orderId, attemptKey });
    if (prep.redirectUrl) return { redirectUrl: prep.redirectUrl, sandbox: prep.mode === "sandbox" };
    if (prep.mode !== "sandbox" || process.env.PAYMENT_MODE === "live") {
      await ctx.runMutation(internal.checkout.markAttemptError, { attemptId: prep.attemptId, error: "PROVIDER_NOT_IMPLEMENTED" });
      throw new ConvexError({ code: "PROVIDER_UNAVAILABLE", detail: null });
    }
    const base = process.env.PUBLIC_SITE_URL;
    if (!base) {
      await ctx.runMutation(internal.checkout.markAttemptError, { attemptId: prep.attemptId, error: "PUBLIC_SITE_URL_MISSING" });
      throw new ConvexError({ code: "PROVIDER_UNAVAILABLE", detail: "PUBLIC_SITE_URL" });
    }
    const sessionId = await ctx.runMutation(internal.checkout.createSandboxSession, { attemptId: prep.attemptId });
    const redirectUrl = `${base.replace(/\/$/, "")}/checkout/sandbox/${sessionId}?order=${orderId}`;
    await ctx.runMutation(internal.checkout.recordSession, { attemptId: prep.attemptId, sessionId, redirectUrl });
    return { redirectUrl, sandbox: true };
  },
});

/** Safe order status for the return page: only the server-verified state is shown. */
export const status = query({
  args: { orderId: v.id("orders") },
  handler: async (ctx, { orderId }) => {
    const { order } = await requireOwnedOrder(ctx, orderId);
    return { status: order.status, holdExpiresAt: order.holdExpiresAt, amountAgorot: order.amountAgorot, paymentMode: order.paymentMode };
  },
});

export const sandboxSession = query({
  args: { sessionId: v.string() },
  handler: async (ctx, { sessionId }) => {
    if (process.env.PAYMENT_MODE === "live") return null;
    const { family } = await requireFamily(ctx);
    const s = await ctx.db.query("sandboxProviderSessions").withIndex("by_sessionId", (q) => q.eq("sessionId", sessionId)).first();
    if (!s) return null;
    const order = await ctx.db.get(s.orderRef as Id<"orders">);
    if (!order || order.familyId !== family._id) return null;
    return { sessionId, amountAgorot: s.amountAgorot, status: s.status, orderId: order._id };
  },
});

export const internalOrder = internalQuery({ args: { orderId: v.id("orders") }, handler: async (ctx, a): Promise<Doc<"orders"> | null> => await ctx.db.get(a.orderId) });
