import { action, internalAction, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { v, ConvexError } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { audit, enqueueNotification } from "./lib/audit";
import { requireFamily } from "./lib/authz";
import { processProviderWebhook, signPayload, type NormalizedEvent } from "./lib/webhook";

const vEvent = v.object({
  eventId: v.string(),
  sessionId: v.string(),
  transactionId: v.string(),
  status: v.union(v.literal("paid"), v.literal("failed")),
  amountAgorot: v.number(),
  currency: v.string(),
});

/**
 * Single place where a verified provider event changes order state. Idempotent per
 * (provider,eventId), tolerant of duplicates and out-of-order/late events.
 */
export const applyVerifiedEvent = internalMutation({
  args: { provider: v.string(), event: vEvent, payloadHash: v.string() },
  handler: async (ctx, { provider, event, payloadHash }) => {
    const seen = await ctx.db.query("paymentEvents").withIndex("by_provider_eventKey", (q) => q.eq("provider", provider).eq("eventKey", event.eventId)).first();
    if (seen) return { result: "duplicate" };
    const now = Date.now();
    const record = async (result: string) => {
      await ctx.db.insert("paymentEvents", { provider, eventKey: event.eventId, transactionId: event.transactionId, payloadHash, verifiedAt: now, processedAt: now, result });
      return { result };
    };
    const attempt = await ctx.db.query("paymentAttempts").withIndex("by_providerSession", (q) => q.eq("providerSessionId", event.sessionId)).first();
    if (!attempt) return await record("unknownSession");
    const order = await ctx.db.get(attempt.orderId);
    if (!order) return await record("unknownOrder");

    const flag = async (note: string) => {
      await ctx.db.patch(order._id, { status: "paidNeedsReview", reviewNote: note, updatedAt: now });
      await ctx.db.patch(attempt._id, { status: "verified", transactionId: event.transactionId, updatedAt: now });
      await enqueueNotification(ctx, { audience: "admin", type: "paidNeedsReview", payload: { orderId: order._id, note }, dedupeKey: `pnr:${order._id}` });
      await audit(ctx, undefined, "payment.needsReview", "orders", order._id, { note });
      return await record("paidNeedsReview:" + note);
    };

    if (event.status === "failed") {
      await ctx.db.patch(attempt._id, { status: "failed", transactionId: event.transactionId, updatedAt: now });
      if (order.status === "awaitingPayment") await ctx.db.patch(order._id, { status: "paymentFailed", updatedAt: now });
      return await record("failed");
    }

    // paid
    if (event.currency !== order.currency || event.amountAgorot !== order.amountAgorot || attempt.amountAgorot !== event.amountAgorot) {
      return await flag("AMOUNT_OR_CURRENCY_MISMATCH");
    }
    if (order.status === "confirmed") {
      // Same transaction replayed under a new event id is harmless; a second transaction is a double charge.
      if (attempt.transactionId === event.transactionId) return await record("alreadyConfirmed");
      const paidAttempts = await ctx.db.query("paymentAttempts").withIndex("by_order", (q) => q.eq("orderId", order._id)).collect();
      if (paidAttempts.some((a) => a.transactionId === event.transactionId && a._id !== attempt._id)) return await record("alreadyConfirmed");
      return await flag("DUPLICATE_PAYMENT");
    }
    if (order.status === "paidNeedsReview") return await record("alreadyNeedsReview");
    if (order.status === "awaitingPayment" || order.status === "paymentFailed") {
      if (order.holdExpiresAt >= now || attempt.createdAt < order.holdExpiresAt) {
        // hold still valid at payment time or payment started within it: confirm if capacity is still ours
        const res = await ctx.db.query("reservations").withIndex("by_order", (q) => q.eq("orderId", order._id)).collect();
        const lost = res.some((r) => r.status === "released");
        if (!lost) {
          for (const r of res) if (r.status === "hold") await ctx.db.patch(r._id, { status: "confirmed" });
          await ctx.db.patch(order._id, { status: "confirmed", updatedAt: now });
          await ctx.db.patch(attempt._id, { status: "verified", transactionId: event.transactionId, updatedAt: now });
          await enqueueNotification(ctx, { familyId: order.familyId, audience: "family", type: "orderConfirmed", payload: { orderId: order._id }, dedupeKey: `confirmed:${order._id}` });
          await audit(ctx, undefined, "payment.confirmed", "orders", order._id, { transactionId: event.transactionId });
          return await record("confirmed");
        }
      }
      return await flag("PAID_AFTER_HOLD_LOST");
    }
    // expired or cancelled: money arrived for an order whose capacity was released
    return await flag("PAID_AFTER_" + order.status.toUpperCase());
  },
});

/** Sandbox only: plays the provider's role and delivers a signed webhook through the same verification path. */
export const sandboxComplete = action({
  args: { sessionId: v.string(), outcome: v.union(v.literal("paid"), v.literal("failed")) },
  handler: async (ctx, { sessionId, outcome }): Promise<{ orderId: Id<"orders"> }> => {
    if (process.env.PAYMENT_MODE === "live") throw new ConvexError({ code: "FORBIDDEN", detail: null });
    const info = await ctx.runQuery(internal.payments.sandboxSessionForOwner, { sessionId });
    const payload: NormalizedEvent = {
      eventId: `evt_${crypto.randomUUID()}`,
      sessionId,
      transactionId: `sbxtx_${sessionId.slice(4, 16)}`,
      status: outcome,
      amountAgorot: info.amountAgorot,
      currency: "ILS",
    };
    await ctx.runMutation(internal.payments.setSandboxStatus, { sessionId, outcome, transactionId: payload.transactionId });
    const raw = JSON.stringify(payload);
    const sig = await signPayload(raw);
    if (!sig) throw new ConvexError({ code: "PROVIDER_UNAVAILABLE", detail: "PAYMENT_WEBHOOK_SECRET" });
    const r = await processProviderWebhook(ctx, raw, sig);
    if (!r.ok) throw new ConvexError({ code: "PROVIDER_UNAVAILABLE", detail: "webhook" });
    return { orderId: info.orderId };
  },
});

export const sandboxSessionForOwner = internalQuery({
  args: { sessionId: v.string() },
  handler: async (ctx, { sessionId }) => {
    const { family } = await requireFamily(ctx);
    const s = await ctx.db.query("sandboxProviderSessions").withIndex("by_sessionId", (q) => q.eq("sessionId", sessionId)).first();
    if (!s) throw new ConvexError({ code: "NOT_FOUND", detail: null });
    const order = await ctx.db.get(s.orderRef as Id<"orders">);
    if (!order || order.familyId !== family._id) throw new ConvexError({ code: "NOT_FOUND", detail: null });
    return { amountAgorot: s.amountAgorot, orderId: order._id };
  },
});

export const setSandboxStatus = internalMutation({
  args: { sessionId: v.string(), outcome: v.union(v.literal("paid"), v.literal("failed")), transactionId: v.string() },
  handler: async (ctx, a) => {
    const s = await ctx.db.query("sandboxProviderSessions").withIndex("by_sessionId", (q) => q.eq("sessionId", a.sessionId)).first();
    if (!s) return;
    await ctx.db.patch(s._id, { status: a.outcome, transactionId: a.transactionId });
  },
});

export const sandboxLedger = internalQuery({
  args: { sessionId: v.string() },
  handler: async (ctx, { sessionId }) => await ctx.db.query("sandboxProviderSessions").withIndex("by_sessionId", (q) => q.eq("sessionId", sessionId)).first(),
});

export const pendingAttempts = internalQuery({
  args: {},
  handler: async (ctx) => (await ctx.db.query("paymentAttempts").withIndex("by_status", (q) => q.eq("status", "providerPending")).take(50)).filter((a) => Date.now() - a.updatedAt > 60_000),
});

/** Fetches provider truth for a stuck attempt and routes it through the same verified path. */
export const reconcile = internalAction({
  args: { attemptId: v.id("paymentAttempts"), sessionId: v.string() },
  handler: async (ctx, { sessionId }): Promise<{ result: string }> => {
    if (process.env.PAYMENT_MODE === "live") return { result: "providerUnavailable" };
    const ledger: Doc<"sandboxProviderSessions"> | null = await ctx.runQuery(internal.payments.sandboxLedger, { sessionId });
    if (!ledger || ledger.status === "pending" || !ledger.transactionId) return { result: "stillPending" };
    return await ctx.runMutation(internal.payments.applyVerifiedEvent, {
      provider: "sandbox",
      event: { eventId: `recon_${sessionId}_${ledger.status}`, sessionId, transactionId: ledger.transactionId, status: ledger.status, amountAgorot: ledger.amountAgorot, currency: ledger.currency },
      payloadHash: "reconcile",
    });
  },
});

export const reconcileAll = internalAction({
  args: {},
  handler: async (ctx) => {
    for (const a of await ctx.runQuery(internal.payments.pendingAttempts, {})) {
      if (a.providerSessionId) await ctx.runAction(internal.payments.reconcile, { attemptId: a._id, sessionId: a.providerSessionId });
    }
  },
});

export const expireHolds = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const expired = await ctx.db.query("reservations").withIndex("by_status_expiry", (q) => q.eq("status", "hold").lt("expiresAt", now)).take(200);
    for (const r of expired) {
      await ctx.db.patch(r._id, { status: "released" });
      const order = await ctx.db.get(r.orderId);
      if (order && order.status === "awaitingPayment") await ctx.db.patch(order._id, { status: "expired", updatedAt: now });
    }
    return expired.length;
  },
});
