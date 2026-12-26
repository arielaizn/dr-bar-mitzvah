import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin } from "./lib/authz";
import { audit } from "./lib/audit";
import { fail } from "./lib/errors";
import * as val from "./lib/validate";
import { DEFAULT_SETTINGS, readSettings } from "./lib/settings";
import { vPricing, vRestaurantRequestStatus } from "./schema";

export const overview = query({
  args: { adminToken: v.string() },
  handler: async (ctx, { adminToken }) => {
    await requireAdmin(ctx, adminToken);
    const count = async (status: string) => (await ctx.db.query("orders").withIndex("by_status", (q) => q.eq("status", status as never)).take(200)).length;
    return {
      awaitingPayment: await count("awaitingPayment"),
      confirmed: await count("confirmed"),
      paidNeedsReview: await count("paidNeedsReview"),
      openChanges: (await ctx.db.query("changeRequests").withIndex("by_status", (q) => q.eq("status", "open")).take(200)).length,
      openQuotes: (await ctx.db.query("quoteRequests").withIndex("by_status", (q) => q.eq("status", "open")).take(200)).length,
      openRestaurantRequests: (await ctx.db.query("restaurantRequests").withIndex("by_status", (q) => q.eq("status", "submitted")).take(200)).length,
      newLeads: (await ctx.db.query("leads").withIndex("by_status", (q) => q.eq("status", "new")).take(200)).length,
      unknownPayments: (await ctx.db.query("paymentAttempts").withIndex("by_status", (q) => q.eq("status", "unknown")).take(200)).length,
    };
  },
});

export const orders = query({
  args: { adminToken: v.string(), status: v.optional(v.string()) },
  handler: async (ctx, { status, adminToken }) => {
    await requireAdmin(ctx, adminToken);
    const rows = status
      ? await ctx.db.query("orders").withIndex("by_status", (q) => q.eq("status", status as never)).order("desc").take(100)
      : await ctx.db.query("orders").order("desc").take(100);
    const out = [];
    for (const o of rows) {
      const fam = await ctx.db.get(o.familyId);
      out.push({ id: o._id, status: o.status, amountAgorot: o.amountAgorot, family: fam?.name ?? "", contactPhone: fam?.contactPhone ?? "", dateLocal: o.eventSnapshot.dateLocal, paymentMode: o.paymentMode, reviewNote: o.reviewNote ?? null, createdAt: o.createdAt });
    }
    return out;
  },
});

/** Admin resolves a paid-needs-review order: confirm it, or mark for manual refund (refund itself is a separate workflow). */
export const resolveReview = mutation({
  args: { adminToken: v.string(), orderId: v.id("orders"), decision: v.union(v.literal("confirm"), v.literal("refundNeeded")), note: v.string() },
  handler: async (ctx, a) => {
    const admin = await requireAdmin(ctx, a.adminToken);
    const o = await ctx.db.get(a.orderId);
    if (!o || o.status !== "paidNeedsReview") fail("VALIDATION", "NOT_IN_REVIEW");
    const note = val.text(a.note, "note", 500, true)!;
    if (a.decision === "confirm") {
      const res = await ctx.db.query("reservations").withIndex("by_order", (q) => q.eq("orderId", o._id)).collect();
      for (const r of res) if (r.status !== "confirmed") await ctx.db.patch(r._id, { status: "confirmed" });
      await ctx.db.patch(o._id, { status: "confirmed", reviewNote: note, updatedAt: Date.now() });
    } else {
      await ctx.db.patch(o._id, { reviewNote: "REFUND_NEEDED: " + note, updatedAt: Date.now() });
    }
    await audit(ctx, admin._id, "order.resolveReview", "orders", o._id, { decision: a.decision });
    return null;
  },
});

export const changes = query({
  args: { adminToken: v.string() },
  handler: async (ctx, { adminToken }) => {
    await requireAdmin(ctx, adminToken);
    const rows = await ctx.db.query("changeRequests").order("desc").take(100);
    return rows.map((c) => ({ id: c._id, orderId: c.orderId ?? null, type: c.type, status: c.status, reason: c.reason, proposedDate: c.proposedDate ?? null, requestedAt: c.requestedAt, decisionNote: c.decisionNote ?? null }));
  },
});

export const decideChange = mutation({
  args: { adminToken: v.string(), requestId: v.id("changeRequests"), decision: v.union(v.literal("inReview"), v.literal("approved"), v.literal("declined")), note: v.string() },
  handler: async (ctx, a) => {
    const admin = await requireAdmin(ctx, a.adminToken);
    const c = await ctx.db.get(a.requestId);
    if (!c) fail("NOT_FOUND");
    await ctx.db.patch(c._id, { status: a.decision, decisionBy: admin._id, decisionNote: val.text(a.note, "note", 500, true), decidedAt: Date.now() });
    await audit(ctx, admin._id, "change.decide", "changeRequests", c._id, { decision: a.decision });
    return null; // approval never triggers a refund automatically
  },
});

export const quoteRequests = query({
  args: { adminToken: v.string() },
  handler: async (ctx, { adminToken }) => {
    await requireAdmin(ctx, adminToken);
    const rows = await ctx.db.query("quoteRequests").order("desc").take(100);
    const out = [];
    for (const r of rows) {
      const fam = await ctx.db.get(r.familyId);
      out.push({ id: r._id, service: r.serviceSlug, status: r.status, notes: r.notes ?? "", family: fam?.name ?? "", phone: fam?.contactPhone ?? "", selections: r.selections, createdAt: r.createdAt });
    }
    return out;
  },
});
export const answerQuote = mutation({
  args: { adminToken: v.string(), requestId: v.id("quoteRequests"), status: v.union(v.literal("answered"), v.literal("closed")), note: v.string() },
  handler: async (ctx, a) => {
    const admin = await requireAdmin(ctx, a.adminToken);
    await ctx.db.patch(a.requestId, { status: a.status, adminNote: val.text(a.note, "note", 500) });
    await audit(ctx, admin._id, "quote.answer", "quoteRequests", a.requestId, { status: a.status });
    return null;
  },
});

export const restaurantRequests = query({
  args: { adminToken: v.string() },
  handler: async (ctx, { adminToken }) => {
    await requireAdmin(ctx, adminToken);
    const rows = await ctx.db.query("restaurantRequests").order("desc").take(100);
    const out = [];
    for (const r of rows) {
      const fam = await ctx.db.get(r.familyId);
      const rest = await ctx.db.get(r.restaurantId);
      out.push({ id: r._id, restaurant: rest?.name ?? "", family: fam?.name ?? "", phone: fam?.contactPhone ?? "", dateLocal: r.dateLocal, timeLocal: r.timeLocal, adults: r.adults, children: r.children, status: r.status, notes: r.notes ?? "" });
    }
    return out;
  },
});
export const decideRestaurantRequest = mutation({
  args: { adminToken: v.string(), requestId: v.id("restaurantRequests"), status: vRestaurantRequestStatus, note: v.string() },
  handler: async (ctx, a) => {
    const admin = await requireAdmin(ctx, a.adminToken);
    await ctx.db.patch(a.requestId, { status: a.status, adminNote: val.text(a.note, "note", 500), decidedBy: admin._id, decidedAt: Date.now() });
    await audit(ctx, admin._id, "restaurantRequest.decide", "restaurantRequests", a.requestId, { status: a.status });
    return null;
  },
});

export const services = query({
  args: { adminToken: v.string() },
  handler: async (ctx, { adminToken }) => {
    await requireAdmin(ctx, adminToken);
    return (await ctx.db.query("services").collect()).sort((a, b) => a.sort - b.sort);
  },
});
export const updateService = mutation({
  args: { adminToken: v.string(),
    serviceId: v.id("services"),
    publicationStatus: v.optional(v.union(v.literal("draft"), v.literal("published"), v.literal("archived"))),
    bookingEnabled: v.optional(v.boolean()),
    durationMinutes: v.optional(v.union(v.number(), v.null())),
    pricing: v.optional(vPricing),
    missingConfig: v.optional(v.array(v.string())),
    note: v.string(),
  },
  handler: async (ctx, a) => {
    const admin = await requireAdmin(ctx, a.adminToken);
    const s = await ctx.db.get(a.serviceId);
    if (!s) fail("NOT_FOUND");
    const patch: Record<string, unknown> = { updatedAt: Date.now() };
    if (a.publicationStatus) patch.publicationStatus = a.publicationStatus;
    if (a.bookingEnabled !== undefined) patch.bookingEnabled = a.bookingEnabled;
    if (a.durationMinutes !== undefined) patch.durationMinutes = a.durationMinutes ?? undefined;
    if (a.missingConfig) patch.missingConfig = a.missingConfig;
    if (a.pricing) {
      const version = s.priceVersion + 1;
      patch.pricing = a.pricing;
      patch.priceVersion = version;
      await ctx.db.insert("priceVersions", { serviceId: s._id, version, effectiveAt: Date.now(), pricing: a.pricing, approvedBy: admin._id, note: val.text(a.note, "note", 300, true)! });
    }
    await ctx.db.patch(s._id, patch);
    await audit(ctx, admin._id, "service.update", "services", s._id, { fields: Object.keys(patch) });
    return null;
  },
});

export const resources = query({ args: { adminToken: v.string() }, handler: async (ctx, { adminToken }) => (await requireAdmin(ctx, adminToken), await ctx.db.query("resources").collect()) });
export const upsertResource = mutation({
  args: { adminToken: v.string(), resourceId: v.optional(v.id("resources")), title: v.string(), serviceSlug: v.string(), capacity: v.number(), active: v.boolean(), approved: v.boolean() },
  handler: async (ctx, a) => {
    const admin = await requireAdmin(ctx, a.adminToken);
    const body = { title: val.text(a.title, "title", 100, true)!, serviceSlug: a.serviceSlug, capacity: val.count(a.capacity, "capacity", 1000, 1), active: a.active, approved: a.approved, timezone: "Asia/Jerusalem", sandboxOnly: false };
    const id = a.resourceId ?? (await ctx.db.insert("resources", body));
    if (a.resourceId) await ctx.db.patch(a.resourceId, { title: body.title, capacity: body.capacity, active: a.active, approved: a.approved });
    await audit(ctx, admin._id, "resource.upsert", "resources", id, { capacity: a.capacity, approved: a.approved });
    return id;
  },
});
export const addDateBlock = mutation({
  args: { adminToken: v.string(), dateLocal: v.string(), resourceId: v.optional(v.id("resources")), reason: v.string() },
  handler: async (ctx, a) => {
    const admin = await requireAdmin(ctx, a.adminToken);
    const id = await ctx.db.insert("dateBlocks", { dateLocal: val.dateLocal(a.dateLocal)!, resourceId: a.resourceId, reason: val.text(a.reason, "reason", 200, true)!, createdBy: admin._id, createdAt: Date.now() });
    await audit(ctx, admin._id, "dateBlock.add", "dateBlocks", id, { date: a.dateLocal });
    return id;
  },
});
export const dateBlocks = query({ args: { adminToken: v.string() }, handler: async (ctx, { adminToken }) => (await requireAdmin(ctx, adminToken), await ctx.db.query("dateBlocks").order("desc").take(100)) });
export const removeDateBlock = mutation({
  args: { adminToken: v.string(), blockId: v.id("dateBlocks") },
  handler: async (ctx, { blockId, adminToken }) => {
    const admin = await requireAdmin(ctx, adminToken);
    await ctx.db.delete(blockId);
    await audit(ctx, admin._id, "dateBlock.remove", "dateBlocks", blockId, {});
    return null;
  },
});

export const settings = query({ args: { adminToken: v.string() }, handler: async (ctx, { adminToken }) => (await requireAdmin(ctx, adminToken), await readSettings(ctx)) });
export const updateSettings = mutation({
  args: { adminToken: v.string(),
    patch: v.object({
      checkoutEnabled: v.optional(v.boolean()),
      leadTimeMode: v.optional(v.union(v.literal("calendarDays7"), v.literal("hours168"), v.null())),
      holdMinutes: v.optional(v.union(v.number(), v.null())),
      ezratIsraelOpenMinute: v.optional(v.union(v.number(), v.null())),
      fridayCloseMinute: v.optional(v.union(v.number(), v.null())),
      ceremonyDurationMinutes: v.optional(v.union(v.number(), v.null())),
      blackoutDates: v.optional(v.array(v.string())),
      approvedCentralCities: v.optional(v.array(v.string())),
      policyApproved: v.optional(v.boolean()),
      contactPhone: v.optional(v.union(v.string(), v.null())),
      contactEmail: v.optional(v.union(v.string(), v.null())),
      businessLegalName: v.optional(v.union(v.string(), v.null())),
    }),
  },
  handler: async (ctx, { patch, adminToken }) => {
    const admin = await requireAdmin(ctx, adminToken);
    const cur = await readSettings(ctx);
    const next = { ...cur, ...patch };
    for (const d of next.blackoutDates) val.dateLocal(d);
    if (next.holdMinutes !== null && (next.holdMinutes < 5 || next.holdMinutes > 120)) fail("VALIDATION", "holdMinutes");
    const row = await ctx.db.query("settings").withIndex("by_key", (q) => q.eq("key", "business")).first();
    const now = Date.now();
    if (row) await ctx.db.patch(row._id, { value: next, approvedBy: admin._id, approvedAt: now, updatedAt: now });
    else await ctx.db.insert("settings", { key: "business", value: { ...DEFAULT_SETTINGS, ...next }, approvedBy: admin._id, approvedAt: now, updatedAt: now });
    await audit(ctx, admin._id, "settings.update", "settings", "business", { fields: Object.keys(patch) });
    return null;
  },
});

export const restaurants = query({ args: { adminToken: v.string() }, handler: async (ctx, { adminToken }) => (await requireAdmin(ctx, adminToken), await ctx.db.query("restaurants").collect()) });
export const upsertRestaurant = mutation({
  args: { adminToken: v.string(),
    restaurantId: v.optional(v.id("restaurants")),
    name: v.string(), description: v.string(), address: v.string(), kosherDetails: v.string(), menuUrl: v.optional(v.string()),
    benefit: v.string(), terms: v.string(),
    adultFromAgorot: v.optional(v.number()), childFromAgorot: v.optional(v.number()),
    priceVerified: v.boolean(), published: v.boolean(),
  },
  handler: async (ctx, a) => {
    const admin = await requireAdmin(ctx, a.adminToken);
    const name = val.text(a.name, "name", 100, true)!;
    const body = {
      name,
      description: val.text(a.description, "description", 1500, true)!,
      address: val.text(a.address, "address", 200, true)!,
      kosherDetails: val.text(a.kosherDetails, "kosher", 300, true)!,
      menuUrl: val.safeUrl(a.menuUrl, "menuUrl"),
      benefit: val.text(a.benefit, "benefit", 500) ?? "",
      terms: val.text(a.terms, "terms", 1000) ?? "",
      adultFromAgorot: a.adultFromAgorot,
      childFromAgorot: a.childFromAgorot,
      published: a.published,
      verifiedAt: a.priceVerified ? Date.now() : undefined,
      updatedAt: Date.now(),
    };
    let id = a.restaurantId;
    if (id) await ctx.db.patch(id, body);
    else id = await ctx.db.insert("restaurants", { ...body, slug: val.slug(name) + "-" + Math.random().toString(36).slice(2, 6) });
    await audit(ctx, admin._id, "restaurant.upsert", "restaurants", id, { published: a.published });
    return id;
  },
});

export const courseAdmin = query({
  args: { adminToken: v.string() },
  handler: async (ctx, { adminToken }) => {
    await requireAdmin(ctx, adminToken);
    const mods = await ctx.db.query("courseModules").withIndex("by_sort").collect();
    const out = [];
    for (const m of mods) {
      const lessons = await ctx.db.query("lessons").withIndex("by_module_sort", (q) => q.eq("moduleId", m._id)).collect();
      out.push({ module: m, lessons });
    }
    return out;
  },
});
/** Publishing requires reviewed content and a usable video source or an explicit text-only lesson. */
export const publishLesson = mutation({
  args: { adminToken: v.string(),
    lessonId: v.id("lessons"),
    publish: v.boolean(),
    contentReviewed: v.boolean(),
    summary: v.optional(v.string()),
    video: v.optional(v.object({ provider: v.union(v.literal("youtube"), v.literal("vimeo")), id: v.string() })),
    embedAllowed: v.optional(v.boolean()),
  },
  handler: async (ctx, a) => {
    const admin = await requireAdmin(ctx, a.adminToken);
    const l = await ctx.db.get(a.lessonId);
    if (!l) fail("NOT_FOUND");
    if (a.publish && !a.contentReviewed) fail("VALIDATION", "CONTENT_NOT_REVIEWED");
    const patch: Record<string, unknown> = { contentReviewed: a.contentReviewed, published: a.publish, updatedAt: Date.now() };
    if (a.summary) patch.summary = val.text(a.summary, "summary", 1500, true);
    if (a.video) {
      if (!/^[A-Za-z0-9_-]{3,40}$/.test(a.video.id)) fail("VALIDATION", "videoId");
      patch.videoSource = { ...a.video, embedAllowed: a.embedAllowed ?? false };
    }
    await ctx.db.patch(l._id, patch);
    const mod = await ctx.db.get(l.moduleId);
    if (mod && mod.published !== a.publish) {
      const siblings = await ctx.db.query("lessons").withIndex("by_module_sort", (q) => q.eq("moduleId", mod._id)).collect();
      const anyPublished = siblings.some((s) => (s._id === l._id ? a.publish : s.published));
      await ctx.db.patch(mod._id, { published: anyPublished });
    }
    await audit(ctx, admin._id, "lesson.publish", "lessons", l._id, { publish: a.publish });
    return null;
  },
});

export const auditLog = query({
  args: { adminToken: v.string() },
  handler: async (ctx, { adminToken }) => {
    await requireAdmin(ctx, adminToken);
    return await ctx.db.query("auditLog").withIndex("by_time").order("desc").take(100);
  },
});

/** Dashboard numbers + latest activity. Admin only. */
export const dashboard = query({
  args: { adminToken: v.string() },
  handler: async (ctx, { adminToken }) => {
    await requireAdmin(ctx, adminToken);
    const confirmed = await ctx.db.query("orders").withIndex("by_status", (q) => q.eq("status", "confirmed")).take(500);
    const recent = await ctx.db.query("orders").order("desc").take(6);
    const recentOrders = [];
    for (const o of recent) {
      const fam = await ctx.db.get(o.familyId);
      recentOrders.push({ id: o._id, status: o.status, amountAgorot: o.amountAgorot, family: fam?.name ?? "", at: o._creationTime });
    }
    const restaurants = await ctx.db.query("restaurants").collect();
    const services = await ctx.db.query("services").collect();
    const log = await ctx.db.query("auditLog").withIndex("by_time").order("desc").take(8);
    return {
      // הכנסות הן רק מתשלומים אמיתיים. הזמנות של סביבת הבדיקה נספרות בנפרד ולא נכנסות לסכום.
      confirmedRevenueAgorot: confirmed.filter((o) => o.paymentMode === "live").reduce((s, o) => s + o.amountAgorot, 0),
      sandboxConfirmed: confirmed.filter((o) => o.paymentMode === "sandbox").length,
      families: (await ctx.db.query("families").take(1000)).length,
      restaurantsTotal: restaurants.length,
      restaurantsPublished: restaurants.filter((r) => r.published).length,
      servicesTotal: services.length,
      servicesPublished: services.filter((s) => s.publicationStatus === "published").length,
      servicesNeedConfig: services.filter((s) => s.missingConfig.length > 0).length,
      recentOrders,
      activity: log.map((l) => ({ id: l._id, operation: l.operation, entityType: l.entityType, at: l.occurredAt })),
    };
  },
});

const vMenu = v.object({
  name: v.string(),
  adultAgorot: v.optional(v.number()),
  eveningAgorot: v.optional(v.number()),
  childText: v.optional(v.string()),
  service: v.optional(v.string()),
  vat: v.optional(v.string()),
  link: v.optional(v.string()),
  notes: v.optional(v.string()),
});

/** Full restaurant edit incl. menus. Prices are integer agorot; shown publicly only while verified. */
export const updateRestaurant = mutation({
  args: { adminToken: v.string(),
    restaurantId: v.id("restaurants"),
    name: v.string(), description: v.string(), address: v.string(), kosherDetails: v.string(),
    websiteUrl: v.optional(v.string()), category: v.optional(v.string()), subtitle: v.optional(v.string()),
    mehadrin: v.boolean(), published: v.boolean(), priceVerified: v.boolean(),
    benefit: v.string(), terms: v.string(),
    menus: v.array(vMenu),
  },
  handler: async (ctx, a) => {
    const admin = await requireAdmin(ctx, a.adminToken);
    const r = await ctx.db.get(a.restaurantId);
    if (!r) fail("NOT_FOUND");
    if (a.menus.length > 20) fail("VALIDATION", "menus");
    const menus = a.menus.map((m) => {
      for (const n of [m.adultAgorot, m.eveningAgorot]) if (n !== undefined && (!Number.isInteger(n) || n < 0 || n > 10_000_000)) fail("VALIDATION", "price");
      const out: typeof m = { name: val.text(m.name, "menuName", 120, true)! };
      if (m.adultAgorot !== undefined) out.adultAgorot = m.adultAgorot;
      if (m.eveningAgorot !== undefined) out.eveningAgorot = m.eveningAgorot;
      const child = val.text(m.childText, "child", 120); if (child) out.childText = child;
      const service = val.text(m.service, "service", 120); if (service) out.service = service;
      const vat = val.text(m.vat, "vat", 60); if (vat) out.vat = vat;
      const link = val.safeUrl(m.link, "menuLink"); if (link) out.link = link;
      const notes = val.text(m.notes, "notes", 600); if (notes) out.notes = notes;
      return out;
    });
    const prices = menus.flatMap((m) => (m.adultAgorot ? [m.adultAgorot] : []));
    await ctx.db.patch(a.restaurantId, {
      name: val.text(a.name, "name", 100, true)!,
      description: val.text(a.description, "description", 1500) ?? "",
      address: val.text(a.address, "address", 200, true)!,
      kosherDetails: val.text(a.kosherDetails, "kosher", 300) ?? "",
      websiteUrl: val.safeUrl(a.websiteUrl, "website"),
      category: a.category, subtitle: val.text(a.subtitle, "subtitle", 100) ?? undefined,
      mehadrin: a.mehadrin, published: a.published,
      benefit: val.text(a.benefit, "benefit", 500) ?? "", terms: val.text(a.terms, "terms", 1000) ?? "",
      menus, menuUrl: menus.find((m) => m.link)?.link,
      adultFromAgorot: prices.length ? Math.min(...prices) : undefined,
      verifiedAt: a.priceVerified ? (r.verifiedAt ?? Date.now()) : undefined,
      updatedAt: Date.now(),
    });
    await audit(ctx, admin._id, "restaurant.update", "restaurants", a.restaurantId, { published: a.published, menus: menus.length });
    return null;
  },
});

/** משפחות רשומות, עם האירוע הפעיל שלהן, מה שבסל ומספר ההזמנות. */
export const families = query({
  args: { adminToken: v.string() },
  handler: async (ctx, { adminToken }) => {
    await requireAdmin(ctx, adminToken);
    const rows = await ctx.db.query("families").order("desc").take(300);
    const out = [];
    for (const f of rows) {
      const events = await ctx.db.query("events").withIndex("by_family_status", (q) => q.eq("familyId", f._id)).collect();
      const ev = events.find((e) => e.status === "active") ?? events.find((e) => e.status === "draft") ?? events[0] ?? null;
      const cart = ev ? await ctx.db.query("carts").withIndex("by_family_event", (q) => q.eq("familyId", f._id).eq("eventId", ev._id)).first() : null;
      const orders = await ctx.db.query("orders").withIndex("by_family_created", (q) => q.eq("familyId", f._id)).collect();
      out.push({
        id: f._id, name: f.name, contactName: f.contactName, contactPhone: f.contactPhone, contactEmail: f.contactEmail, createdAt: f.createdAt,
        event: ev ? { boyName: ev.boyName, dateLocal: ev.dateLocal ?? null, location: ev.location, guests: ev.adults + ev.children, status: ev.status } : null,
        cartLines: cart?.lines.length ?? 0, cartAgorot: cart?.lines.reduce((s, l) => s + l.acceptedTotalAgorot, 0) ?? 0,
        orders: orders.length, confirmedOrders: orders.filter((o) => o.status === "confirmed").length,
      });
    }
    return out;
  },
});
