import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { requireOwnedEvent } from "./lib/authz";
import { fail } from "./lib/errors";
import * as val from "./lib/validate";
import { readSettings, effectiveRules } from "./lib/settings";
import { publishedServices, quoteLines } from "./lib/booking";
import { vSelections } from "./schema";

async function planFor(ctx: QueryCtx, eventId: Id<"events">) {
  const plan = await ctx.db
    .query("plans")
    .withIndex("by_event", (q) => q.eq("eventId", eventId))
    .first();
  if (!plan) fail("NOT_FOUND");
  return plan;
}

export const get = query({
  args: { eventId: v.id("events") },
  handler: async (ctx, { eventId }) => {
    const { family, event } = await requireOwnedEvent(ctx, eventId);
    const plan = await planFor(ctx, eventId);
    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_event_order", (q) => q.eq("eventId", eventId))
      .collect();
    const timeline = await ctx.db
      .query("timelineItems")
      .withIndex("by_event_order", (q) => q.eq("eventId", eventId))
      .collect();
    const cart = await ctx.db
      .query("carts")
      .withIndex("by_family_event", (q) => q.eq("familyId", family._id).eq("eventId", eventId))
      .first();
    const cartAcceptedTotal = cart?.lines.reduce((s, l) => s + l.acceptedTotalAgorot, 0) ?? 0;
    const orders = await ctx.db
      .query("orders")
      .withIndex("by_family_created", (q) => q.eq("familyId", family._id))
      .collect();
    const paidTotal = orders
      .filter((o) => o.eventId === eventId && (o.status === "confirmed" || o.status === "paidNeedsReview"))
      .reduce((s, o) => s + o.amountAgorot, 0);
    const lessons = await ctx.db.query("lessons").collect();
    const published = lessons.filter((l) => l.published);
    const progress = await ctx.db
      .query("lessonProgress")
      .withIndex("by_family_lesson", (q) => q.eq("familyId", family._id))
      .collect();
    const completedPublished = progress.filter((p) => p.completedAt && published.some((l) => l._id === p.lessonId)).length;
    const restaurantRequests = await ctx.db
      .query("restaurantRequests")
      .withIndex("by_family", (q) => q.eq("familyId", family._id))
      .collect();
    return {
      event,
      plan,
      tasks,
      timeline,
      budget: { plannedAgorot: plan.budgetAgorot ?? null, cartAgorot: cartAcceptedTotal, paidAgorot: paidTotal },
      course: { published: published.length, completed: completedPublished },
      cartLineCount: cart?.lines.length ?? 0,
      orderCount: orders.filter((o) => o.eventId === eventId).length,
      restaurantRequestCount: restaurantRequests.filter((r) => r.eventId === eventId).length,
    };
  },
});

/** Optimistic concurrency: a stale revision returns REVISION_CONFLICT instead of overwriting silently. */
export const save = mutation({
  args: {
    eventId: v.id("events"),
    expectedRevision: v.number(),
    changes: v.object({
      budgetAgorot: v.optional(v.union(v.number(), v.null())),
      guestBrief: v.optional(v.string()),
      notes: v.optional(v.string()),
      contacts: v.optional(v.array(v.object({ name: v.string(), role: v.string(), phone: v.optional(v.string()) }))),
    }),
  },
  handler: async (ctx, { eventId, expectedRevision, changes }) => {
    await requireOwnedEvent(ctx, eventId);
    const plan = await planFor(ctx, eventId);
    if (plan.revision !== expectedRevision) fail("REVISION_CONFLICT");
    const patch: Record<string, unknown> = { revision: plan.revision + 1, updatedAt: Date.now() };
    if (changes.budgetAgorot !== undefined) {
      patch.budgetAgorot = changes.budgetAgorot === null ? undefined : val.count(changes.budgetAgorot, "budget", 100_000_000);
    }
    if (changes.guestBrief !== undefined) patch.guestBrief = val.text(changes.guestBrief, "guestBrief", 4000);
    if (changes.notes !== undefined) patch.notes = val.text(changes.notes, "notes", 4000);
    if (changes.contacts !== undefined) {
      if (changes.contacts.length > 40) fail("VALIDATION", "contacts");
      patch.contacts = changes.contacts.map((c) => ({
        name: val.text(c.name, "contactName", 80, true)!,
        role: val.text(c.role, "contactRole", 80) ?? "",
        phone: c.phone ? val.phone(c.phone) : undefined,
      }));
    }
    await ctx.db.patch(plan._id, patch);
    return { revision: plan.revision + 1 };
  },
});

export const addTask = mutation({
  args: { eventId: v.id("events"), title: v.string(), kind: v.union(v.literal("task"), v.literal("equipment")) },
  handler: async (ctx, { eventId, title, kind }) => {
    await requireOwnedEvent(ctx, eventId);
    const last = await ctx.db
      .query("tasks")
      .withIndex("by_event_order", (q) => q.eq("eventId", eventId))
      .order("desc")
      .first();
    const count = (await ctx.db.query("tasks").withIndex("by_event_order", (q) => q.eq("eventId", eventId)).collect()).length;
    if (count >= 200) fail("VALIDATION", "tooManyTasks");
    return await ctx.db.insert("tasks", {
      eventId,
      title: val.text(title, "title", 160, true)!,
      kind,
      order: (last?.order ?? 0) + 1,
      createdAt: Date.now(),
    });
  },
});

export const setTaskDone = mutation({
  args: { taskId: v.id("tasks"), done: v.boolean() },
  handler: async (ctx, { taskId, done }) => {
    const task = await ctx.db.get(taskId);
    if (!task) fail("NOT_FOUND");
    await requireOwnedEvent(ctx, task.eventId);
    await ctx.db.patch(taskId, { completedAt: done ? Date.now() : undefined });
    return null;
  },
});

export const deleteTask = mutation({
  args: { taskId: v.id("tasks") },
  handler: async (ctx, { taskId }) => {
    const task = await ctx.db.get(taskId);
    if (!task) fail("NOT_FOUND");
    await requireOwnedEvent(ctx, task.eventId);
    await ctx.db.delete(taskId);
    return null;
  },
});

export const upsertTimelineItem = mutation({
  args: {
    eventId: v.id("events"),
    itemId: v.optional(v.id("timelineItems")),
    title: v.string(),
    offsetMinutes: v.optional(v.number()),
    durationMinutes: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireOwnedEvent(ctx, args.eventId);
    const title = val.text(args.title, "title", 120, true)!;
    if (args.offsetMinutes !== undefined && (!Number.isInteger(args.offsetMinutes) || Math.abs(args.offsetMinutes) > 16 * 60)) fail("VALIDATION", "offset");
    if (args.durationMinutes !== undefined) val.count(args.durationMinutes, "duration", 16 * 60);
    if (args.itemId) {
      const item = await ctx.db.get(args.itemId);
      if (!item || item.eventId !== args.eventId) fail("NOT_FOUND");
      await ctx.db.patch(args.itemId, { title, offsetMinutes: args.offsetMinutes, durationMinutes: args.durationMinutes });
      return args.itemId;
    }
    const all = await ctx.db
      .query("timelineItems")
      .withIndex("by_event_order", (q) => q.eq("eventId", args.eventId))
      .collect();
    if (all.length >= 60) fail("VALIDATION", "tooManyItems");
    return await ctx.db.insert("timelineItems", {
      eventId: args.eventId,
      title,
      offsetMinutes: args.offsetMinutes,
      durationMinutes: args.durationMinutes,
      approved: false,
      order: all.length,
    });
  },
});

export const removeTimelineItem = mutation({
  args: { itemId: v.id("timelineItems") },
  handler: async (ctx, { itemId }) => {
    const item = await ctx.db.get(itemId);
    if (!item) fail("NOT_FOUND");
    await requireOwnedEvent(ctx, item.eventId);
    await ctx.db.delete(itemId);
    return null;
  },
});

/**
 * Adds suggested anchors around the ceremony. Durations other than the approved
 * 20-minute procession stay empty ("estimated, to be coordinated").
 */
export const seedTimeline = mutation({
  args: { eventId: v.id("events") },
  handler: async (ctx, { eventId }) => {
    await requireOwnedEvent(ctx, eventId);
    const existing = await ctx.db
      .query("timelineItems")
      .withIndex("by_event_order", (q) => q.eq("eventId", eventId))
      .collect();
    if (existing.length > 0) return null;
    // סדר היום המוצע, לפי מסמך התיקונים. 0 = תחילת הטקס; הזמנים בדקות יחסית לטקס.
    const items = [
      { title: "ארוחת בוקר וקבלת פנים במתחם שער הכותל, ליד שער האשפות", offsetMinutes: -70, durationMinutes: 40 },
      { title: "תהלוכת נגנים משער האשפות ועד לכניסה לכותל", offsetMinutes: -30, durationMinutes: 20 },
      { title: "התארגנות בכותל", offsetMinutes: -10, durationMinutes: 10 },
      { title: "טקס עלייה לתורה", offsetMinutes: 0, durationMinutes: 40 },
      { title: "תמונות בכותל", offsetMinutes: 40, durationMinutes: 20 },
      { title: "אטרקציה: שער השמיים", offsetMinutes: 60, durationMinutes: 20 },
      { title: "חוויית הסת״ם", offsetMinutes: 80, durationMinutes: 45 },
      { title: "נסיעה למסעדה", offsetMinutes: 125, durationMinutes: 20 },
      { title: "ארוחה (שעתיים עד שעתיים וחצי)", offsetMinutes: 145, durationMinutes: 150 },
    ];
    let order = 0;
    for (const it of items) await ctx.db.insert("timelineItems", { eventId, ...it, approved: false, order: order++ });
    return null;
  },
});

/**
 * שמירת התוכנית שנבנתה בפורטל הפתוח (לפני הרשמה) לחשבון המשפחה.
 * השירותים נכנסים לסל והמחיר מחושב כאן מחדש; סכום שהגיע מהדפדפן לא מתקבל.
 * משימות התיאום נוספות לרשימת המשימות בלי כפילויות.
 */
export const importDraft = mutation({
  args: {
    eventId: v.id("events"),
    lines: v.array(v.object({ serviceSlug: v.string(), selections: vSelections })),
    tasks: v.array(v.string()),
  },
  handler: async (ctx, { eventId, lines, tasks }) => {
    const { family, event } = await requireOwnedEvent(ctx, eventId);
    if (lines.length > 20 || tasks.length > 30) fail("VALIDATION", "tooMany");
    const services = await publishedServices(ctx);
    const wanted = new Map<string, Record<string, number>>();
    for (const l of lines) {
      if (!services.has(l.serviceSlug)) continue; // שירות שהוסר מהקטלוג בינתיים
      for (const [k, n] of Object.entries(l.selections)) {
        if (k.length > 40 || !Number.isInteger(n) || n < 0 || n > 2000) fail("VALIDATION", "selections");
      }
      wanted.set(l.serviceSlug, l.selections);
    }
    const now = Date.now();
    let addedLines = 0;
    if (wanted.size > 0) {
      const cart = await ctx.db
        .query("carts")
        .withIndex("by_family_event", (q) => q.eq("familyId", family._id).eq("eventId", eventId))
        .first();
      const kept = (cart?.lines ?? []).filter((l) => !wanted.has(l.serviceSlug));
      const tentative = [...kept, ...[...wanted].map(([serviceSlug, selections]) => ({ serviceSlug, selections, acceptedPriceVersion: 0, acceptedTotalAgorot: 0 }))];
      if (tentative.length > 20) fail("VALIDATION", "tooManyLines");
      const quote = quoteLines(services, tentative, event, effectiveRules(await readSettings(ctx)));
      const merged = tentative.map((l, i) => ({ ...l, acceptedPriceVersion: quote.lines[i].priceVersion ?? 0, acceptedTotalAgorot: quote.lines[i].totalAgorot ?? 0 }));
      if (cart) await ctx.db.patch(cart._id, { lines: merged, revision: cart.revision + 1, updatedAt: now });
      else await ctx.db.insert("carts", { familyId: family._id, eventId, lines: merged, revision: 1, updatedAt: now });
      addedLines = wanted.size;
    }
    const existing = await ctx.db
      .query("tasks")
      .withIndex("by_event_order", (q) => q.eq("eventId", eventId))
      .collect();
    const have = new Set(existing.map((t) => t.title));
    let order = existing.reduce((m, t) => Math.max(m, t.order), 0);
    let addedTasks = 0;
    for (const raw of tasks) {
      const title = val.text(raw, "title", 160, true)!;
      if (have.has(title) || existing.length + addedTasks >= 200) continue;
      have.add(title);
      await ctx.db.insert("tasks", { eventId, title, kind: "task", order: ++order, createdAt: now });
      addedTasks++;
    }
    return { addedLines, addedTasks };
  },
});
