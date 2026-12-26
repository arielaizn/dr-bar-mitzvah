import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireFamily, requireOwnedEvent } from "./lib/authz";
import { fail } from "./lib/errors";
import * as val from "./lib/validate";
import { audit } from "./lib/audit";
import menuLinks from "./data/restaurant-menu-links.json";
import photoManifest from "./data/restaurant-images.json";

const LINKS: Record<string, Record<string, string>> = menuLinks;
const PHOTOS: Record<string, { images: string[] }> = photoManifest;
const ORDER = ["2", "5", "8", "9", "11", "10", "13", "14", "15", "16", "17", "19", "20", "21", "23", "22"];

/** Only verified, published restaurants appear. Prices are shown only if verified. */
function project(r: Doc<"restaurants">) {
  const catalogId = /^restaurant-(\d+)$/.exec(r.slug)?.[1] ?? "";
  const requestedOrder = ORDER.indexOf(catalogId);
  const menus = (r.verifiedAt ? r.menus ?? [] : []).map((menu) => ({ ...menu, link: LINKS[catalogId]?.[menu.name] ?? menu.link ?? null }));
  return {
    slug: r.slug,
    name: r.name,
    description: r.description,
    address: r.address,
    kosherDetails: r.kosherDetails,
    menuUrl: r.menuUrl ?? LINKS[catalogId]?.["תפריט המסעדה"] ?? null,
    benefit: r.benefit,
    terms: r.terms,
    adultFromAgorot: r.verifiedAt ? (r.adultFromAgorot ?? null) : null,
    childFromAgorot: r.verifiedAt ? (r.childFromAgorot ?? null) : null,
    priceVerified: !!r.verifiedAt,
    category: r.category ?? null,
    subtitle: r.subtitle ?? null,
    websiteUrl: r.websiteUrl ?? null,
    mehadrin: !!r.mehadrin,
    menus,
    images: PHOTOS[catalogId]?.images ?? r.images ?? [],
    sortOrder: requestedOrder < 0 ? 100 + (r.sortOrder ?? 9999) : requestedOrder,
  };
}

export const listPublished = query({
  args: {},
  handler: async (ctx) => (await ctx.db.query("restaurants").withIndex("by_published", (q) => q.eq("published", true)).collect()).map(project).sort((a, b) => a.sortOrder - b.sortOrder),
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const r = await ctx.db.query("restaurants").withIndex("by_slug", (q) => q.eq("slug", slug)).first();
    return r && r.published ? project(r) : null;
  },
});

/** Availability/benefit request only. No payment is taken: payment and agreement are direct with the restaurant. */
export const request = mutation({
  args: {
    eventId: v.id("events"),
    slug: v.string(),
    dateLocal: v.string(),
    timeLocal: v.string(),
    adults: v.number(),
    children: v.number(),
    childMeals: v.number(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, a) => {
    const { user, family, event } = await requireOwnedEvent(ctx, a.eventId);
    const r = await ctx.db.query("restaurants").withIndex("by_slug", (q) => q.eq("slug", a.slug)).first();
    if (!r || !r.published) fail("NOT_FOUND");
    if (!/^\d{2}:\d{2}$/.test(a.timeLocal)) fail("VALIDATION", "time");
    const dateLocal = val.dateLocal(a.dateLocal)!;
    const existing = await ctx.db.query("restaurantRequests").withIndex("by_family", (q) => q.eq("familyId", family._id)).collect();
    if (existing.filter((x) => x.status === "submitted" || x.status === "awaitingRestaurant" || x.status === "needsDetails").length >= 10) fail("VALIDATION", "tooManyOpen");
    const dup = existing.find((x) => x.restaurantId === r._id && x.eventId === event._id && x.dateLocal === dateLocal && x.timeLocal === a.timeLocal && x.status === "submitted");
    if (dup) return dup._id;
    const id = await ctx.db.insert("restaurantRequests", {
      familyId: family._id,
      eventId: event._id,
      restaurantId: r._id,
      dateLocal,
      timeLocal: a.timeLocal,
      adults: val.count(a.adults, "adults", 1000),
      children: val.count(a.children, "children", 1000),
      childMeals: val.count(a.childMeals, "childMeals", 1000),
      notes: val.text(a.notes, "notes", 1000),
      status: "submitted",
      benefitSnapshot: r.benefit,
      createdAt: Date.now(),
    });
    await audit(ctx, user._id, "restaurantRequest.create", "restaurantRequests", id, { restaurant: r.slug });
    return id;
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const { family } = await requireFamily(ctx);
    const rows = await ctx.db.query("restaurantRequests").withIndex("by_family", (q) => q.eq("familyId", family._id)).order("desc").take(50);
    const out = [];
    for (const r of rows) {
      const rest = await ctx.db.get(r.restaurantId);
      out.push({ id: r._id, restaurant: rest?.name ?? "", dateLocal: r.dateLocal, timeLocal: r.timeLocal, status: r.status, adults: r.adults, children: r.children, benefit: r.benefitSnapshot ?? null, adminNote: r.adminNote ?? null });
    }
    return out;
  },
});

export const withdraw = mutation({
  args: { requestId: v.id("restaurantRequests") },
  handler: async (ctx, { requestId }) => {
    const { family } = await requireFamily(ctx);
    const r = await ctx.db.get(requestId);
    if (!r || r.familyId !== family._id) fail("NOT_FOUND");
    if (r.status === "withdrawn") return null;
    await ctx.db.patch(requestId, { status: "withdrawn" });
    return null;
  },
});
