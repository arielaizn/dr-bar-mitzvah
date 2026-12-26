import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireFamily, requireOwnedOrder } from "./lib/authz";
import { audit, enqueueNotification } from "./lib/audit";
import { fail } from "./lib/errors";
import * as val from "./lib/validate";

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const { family } = await requireFamily(ctx);
    const orders = await ctx.db.query("orders").withIndex("by_family_created", (q) => q.eq("familyId", family._id)).order("desc").take(50);
    return orders.map((o) => ({ id: o._id, status: o.status, amountAgorot: o.amountAgorot, createdAt: o.createdAt, dateLocal: o.eventSnapshot.dateLocal, paymentMode: o.paymentMode }));
  },
});

/** Projection: no provider ids, no attempt keys, no internal review notes. */
export const getMine = query({
  args: { orderId: v.id("orders") },
  handler: async (ctx, { orderId }) => {
    const { family, order } = await requireOwnedOrder(ctx, orderId);
    const items = await ctx.db.query("orderItems").withIndex("by_order", (q) => q.eq("orderId", orderId)).collect();
    const changes = await ctx.db.query("changeRequests").withIndex("by_order", (q) => q.eq("orderId", orderId)).collect();
    void family;
    return {
      id: order._id,
      status: order.status,
      amountAgorot: order.amountAgorot,
      paymentMode: order.paymentMode,
      holdExpiresAt: order.holdExpiresAt,
      createdAt: order.createdAt,
      event: order.eventSnapshot,
      items: items.map((i) => ({ title: i.titleSnapshot, breakdown: i.breakdown, included: i.includedSnapshot, totalAgorot: i.totalAgorot })),
      changeRequests: changes.map((c) => ({ id: c._id, type: c.type, status: c.status, requestedAt: c.requestedAt, proposedDate: c.proposedDate ?? null, decisionNote: c.decisionNote ?? null })),
    };
  },
});

/** A request only. No automatic refund, no automatic date change. */
export const requestChange = mutation({
  args: {
    orderId: v.id("orders"),
    type: v.union(v.literal("cancel"), v.literal("postpone"), v.literal("forceMajeure")),
    reason: v.string(),
    proposedDate: v.optional(v.string()),
  },
  handler: async (ctx, a) => {
    const { user, family, order } = await requireOwnedOrder(ctx, a.orderId);
    if (order.status !== "confirmed" && order.status !== "paidNeedsReview") fail("VALIDATION", "ORDER_NOT_CONFIRMED");
    const open = await ctx.db.query("changeRequests").withIndex("by_order", (q) => q.eq("orderId", a.orderId)).collect();
    const dup = open.find((c) => (c.status === "open" || c.status === "inReview") && c.type === a.type);
    if (dup) return dup._id;
    const id = await ctx.db.insert("changeRequests", {
      familyId: family._id,
      eventId: order.eventId,
      orderId: a.orderId,
      type: a.type,
      requestedAt: Date.now(),
      reason: val.text(a.reason, "reason", 1000, true)!,
      proposedDate: a.type === "postpone" ? val.dateLocal(a.proposedDate, "proposedDate") : undefined,
      status: "open",
    });
    await enqueueNotification(ctx, { audience: "admin", type: "changeRequest", payload: { orderId: a.orderId, id }, dedupeKey: `chg:${id}` });
    await audit(ctx, user._id, "change.request", "changeRequests", id, { type: a.type });
    return id;
  },
});
