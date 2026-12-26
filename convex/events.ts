import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { requireFamily, requireOwnedEvent, activeEvent } from "./lib/authz";
import { audit } from "./lib/audit";
import { fail } from "./lib/errors";
import * as val from "./lib/validate";
import { vLocation } from "./schema";
import { localToUtc } from "./lib/calendar";

const STARTER_TASKS: { title: string; kind: "task" | "equipment" }[] = [
  { title: "לבחור תאריך ושעת טקס", kind: "task" },
  { title: "להחליט על מקום הטקס: רחבת הכותל או עזרת ישראל", kind: "task" },
  { title: "לסגור כמות מבוגרים וילדים", kind: "task" },
  { title: "להגדיר תקציב מתוכנן", kind: "task" },
  { title: "לבחור שירותים ליום", kind: "task" },
  { title: "לשלוח בקשה למסעדה (אם רלוונטי)", kind: "task" },
  { title: "תפילין וטלית", kind: "equipment" },
  { title: "בגדים חגיגיים ונעליים נוחות להליכה", kind: "equipment" },
  { title: "מים וכובעים לילדים", kind: "equipment" },
];

const LOCKING_ORDER_STATUSES = new Set<Doc<"orders">["status"]>(["awaitingPayment", "confirmed", "paidNeedsReview"]);

async function hasLockingOrder(ctx: MutationCtx, familyId: Id<"families">, eventId: Id<"events">) {
  const orders = await ctx.db
    .query("orders")
    .withIndex("by_family_created", (q) => q.eq("familyId", familyId))
    .collect();
  return orders.some((o) => o.eventId === eventId && LOCKING_ORDER_STATUSES.has(o.status));
}

function computeStartUtc(dateLocal?: string, minute?: number) {
  return dateLocal && minute !== undefined ? localToUtc(dateLocal, minute) : undefined;
}

export const createDraft = mutation({
  args: {
    boyName: v.string(),
    adults: v.number(),
    children: v.number(),
    location: vLocation,
    dateLocal: v.optional(v.string()),
    ceremonyStartMinute: v.optional(v.number()),
    departureCity: v.optional(v.string()),
    specialNeeds: v.optional(v.string()),
    goals: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user, family } = await requireFamily(ctx);
    // V1: one open event per family. Idempotent for double submit.
    const existing = await activeEvent(ctx, family._id);
    if (existing) return existing._id;
    const now = Date.now();
    const dateLocal = val.dateLocal(args.dateLocal);
    const ceremonyStartMinute = val.minuteOfDay(args.ceremonyStartMinute);
    const eventId = await ctx.db.insert("events", {
      familyId: family._id,
      boyName: val.text(args.boyName, "boyName", 60, true)!,
      adults: val.count(args.adults, "adults", 1000),
      children: val.count(args.children, "children", 1000),
      location: args.location,
      dateLocal,
      ceremonyStartMinute,
      ceremonyStartUtc: computeStartUtc(dateLocal, ceremonyStartMinute),
      departureCity: val.text(args.departureCity, "departureCity", 60),
      specialNeeds: val.text(args.specialNeeds, "specialNeeds", 1000),
      goals: val.text(args.goals, "goals", 1000),
      status: dateLocal ? "active" : "draft",
      revision: 1,
      createdAt: now,
      updatedAt: now,
    });
    await ctx.db.insert("plans", { eventId, notes: "", contacts: [], revision: 1, updatedAt: now });
    let order = 0;
    for (const t of STARTER_TASKS) {
      await ctx.db.insert("tasks", { eventId, title: t.title, kind: t.kind, order: order++, createdAt: now });
    }
    await audit(ctx, user._id, "event.create", "events", eventId, { status: dateLocal ? "active" : "draft" });
    return eventId;
  },
});

export const update = mutation({
  args: {
    eventId: v.id("events"),
    expectedRevision: v.number(),
    patch: v.object({
      boyName: v.optional(v.string()),
      adults: v.optional(v.number()),
      children: v.optional(v.number()),
      location: v.optional(vLocation),
      dateLocal: v.optional(v.union(v.string(), v.null())),
      ceremonyStartMinute: v.optional(v.union(v.number(), v.null())),
      departureCity: v.optional(v.string()),
      specialNeeds: v.optional(v.string()),
      goals: v.optional(v.string()),
    }),
  },
  handler: async (ctx, { eventId, expectedRevision, patch }) => {
    const { user, family, event } = await requireOwnedEvent(ctx, eventId);
    if (event.revision !== expectedRevision) fail("REVISION_CONFLICT");
    const scheduleChange =
      (patch.dateLocal !== undefined && (patch.dateLocal ?? undefined) !== event.dateLocal) ||
      (patch.ceremonyStartMinute !== undefined && (patch.ceremonyStartMinute ?? undefined) !== event.ceremonyStartMinute) ||
      (patch.location !== undefined && patch.location !== event.location);
    if (scheduleChange && (await hasLockingOrder(ctx, family._id, eventId))) {
      // After an order exists, schedule changes go through a change request reviewed by the admin.
      fail("VALIDATION", "CHANGE_REQUEST_REQUIRED");
    }
    const next: Partial<Doc<"events">> = { revision: event.revision + 1, updatedAt: Date.now() };
    if (patch.boyName !== undefined) next.boyName = val.text(patch.boyName, "boyName", 60, true);
    if (patch.adults !== undefined) next.adults = val.count(patch.adults, "adults", 1000);
    if (patch.children !== undefined) next.children = val.count(patch.children, "children", 1000);
    if (patch.location !== undefined) next.location = patch.location;
    if (patch.dateLocal !== undefined) next.dateLocal = val.dateLocal(patch.dateLocal ?? undefined);
    if (patch.ceremonyStartMinute !== undefined) next.ceremonyStartMinute = val.minuteOfDay(patch.ceremonyStartMinute ?? undefined);
    if (patch.departureCity !== undefined) next.departureCity = val.text(patch.departureCity, "departureCity", 60);
    if (patch.specialNeeds !== undefined) next.specialNeeds = val.text(patch.specialNeeds, "specialNeeds", 1000);
    if (patch.goals !== undefined) next.goals = val.text(patch.goals, "goals", 1000);
    const dateLocal = "dateLocal" in next ? next.dateLocal : event.dateLocal;
    const minute = "ceremonyStartMinute" in next ? next.ceremonyStartMinute : event.ceremonyStartMinute;
    next.ceremonyStartUtc = computeStartUtc(dateLocal, minute);
    if (event.status === "draft" && dateLocal) next.status = "active";
    if (event.status === "active" && !dateLocal) next.status = "draft";
    await ctx.db.patch(eventId, next);
    await audit(ctx, user._id, "event.update", "events", eventId, { fields: Object.keys(patch) });
    // כשכמות האורחים משתנה, מספר המנות בארוחת הבוקר ומספר המשתתפים באטרקציה בסל מתעדכנים אוטומטית.
    // סכום מאושר לא נוגעים בו: הסל יסמן "המחיר השתנה" והמשפחה תאשר מחדש.
    if (next.adults !== undefined || next.children !== undefined) {
      const guests = (next.adults ?? event.adults) + (next.children ?? event.children);
      const cart = await ctx.db.query("carts").withIndex("by_family_event", (q) => q.eq("familyId", family._id).eq("eventId", eventId)).first();
      if (cart) {
        const services = await ctx.db.query("services").collect();
        const minFor = (slug: string) => {
          const p = services.find((s) => s.slug === slug)?.pricing as { minQuantity?: number } | undefined;
          return p?.minQuantity ?? 1;
        };
        let touched = false;
        const lines = cart.lines.map((l) => {
          if (l.serviceSlug === "breakfast") { touched = true; return { ...l, selections: { ...l.selections, portions: Math.max(guests, minFor("breakfast")) } }; }
          if (l.serviceSlug === "shaar-hashamayim") { touched = true; return { ...l, selections: { ...l.selections, people: Math.max(guests, minFor("shaar-hashamayim")) } }; }
          return l;
        });
        if (touched) await ctx.db.patch(cart._id, { lines, revision: cart.revision + 1, updatedAt: Date.now() });
      }
    }
    return { revision: next.revision! };
  },
});

export const getMine = query({
  args: { eventId: v.id("events") },
  handler: async (ctx, { eventId }) => {
    const { event } = await requireOwnedEvent(ctx, eventId);
    return event;
  },
});
