import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin } from "./lib/authz";
import { audit } from "./lib/audit";
import { fail } from "./lib/errors";
import * as val from "./lib/validate";
import { readOffers } from "./offers";

const HOUR = 60 * 60 * 1000;
export const BUDGET_RANGES = ["25-40", "40-60", "60-100", "100+", "undecided"] as const;

/** Fixed-window counter. Public forms have no account to key on, so the limits are per phone and site-wide. */
async function hit(ctx: MutationCtx, key: string, max: number, now: number) {
  const row = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", key)).first();
  if (!row) {
    await ctx.db.insert("rateLimits", { key, windowStart: now, count: 1 });
    return;
  }
  if (now - row.windowStart >= HOUR) {
    await ctx.db.patch(row._id, { windowStart: now, count: 1 });
    return;
  }
  if (row.count >= max) fail("RATE_LIMITED");
  await ctx.db.patch(row._id, { count: row.count + 1 });
}

/**
 * פנייה מהאתר הציבורי. אין כאן הזמנה ואין תשלום: נשמרים המסלול, החבילה ופרטי הקשר,
 * והצוות חוזר למשפחה. שם החבילה נלקח מהמקור בשרת, לא מהדפדפן.
 */
export const submit = mutation({
  args: {
    track: v.union(v.literal("package"), v.literal("bespoke")),
    packageId: v.optional(v.string()),
    name: v.string(),
    phone: v.string(),
    dateLocal: v.optional(v.string()),
    dateText: v.optional(v.string()),
    noDateYet: v.boolean(),
    guests: v.optional(v.number()),
    budget: v.optional(v.string()),
    message: v.optional(v.string()),
    clientKey: v.string(),
  },
  handler: async (ctx, a) => {
    if (!/^[A-Za-z0-9-]{8,64}$/.test(a.clientKey)) fail("VALIDATION", "clientKey");
    // שליחה חוזרת של אותו טופס (לחיצה כפולה, ניסיון נוסף אחרי תקלת רשת) לא יוצרת פנייה כפולה
    const dup = await ctx.db.query("leads").withIndex("by_clientKey", (q) => q.eq("clientKey", a.clientKey)).first();
    if (dup) return { ok: true as const };

    const name = val.text(a.name, "name", 80, true)!;
    const phone = val.phone(a.phone);
    let packageId: string | undefined;
    let packageName: string | undefined;
    let budget: string | undefined;
    if (a.track === "package") {
      const pkg = (await readOffers(ctx)).packages.find((p) => p.id === a.packageId);
      if (!pkg) fail("VALIDATION", "package");
      packageId = pkg.id;
      packageName = pkg.name;
    } else {
      if (a.budget !== undefined && !(BUDGET_RANGES as readonly string[]).includes(a.budget)) fail("VALIDATION", "budget");
      budget = a.budget;
    }
    const dateLocal = a.noDateYet ? undefined : val.dateLocal(a.dateLocal);
    const dateText = a.noDateYet ? undefined : val.text(a.dateText, "dateText", 80) || undefined;
    if (a.track === "package" && !a.noDateYet && !dateLocal) fail("VALIDATION", "date");
    const guests = a.guests === undefined ? undefined : val.count(a.guests, "guests", 2000, 1);
    const message = val.text(a.message, "message", 2000) || undefined;

    const now = Date.now();
    await hit(ctx, `lead:phone:${phone}`, 5, now);
    await hit(ctx, "lead:all", 300, now);
    await ctx.db.insert("leads", { track: a.track, packageId, packageName, name, phone, dateLocal, dateText, noDateYet: a.noDateYet, guests, budget, message, clientKey: a.clientKey, status: "new", createdAt: now });
    return { ok: true as const };
  },
});

export const adminList = query({
  args: { adminToken: v.string() },
  handler: async (ctx, { adminToken }) => {
    await requireAdmin(ctx, adminToken);
    const rows = await ctx.db.query("leads").order("desc").take(200);
    return rows.map((l) => ({
      id: l._id, track: l.track, packageName: l.packageName ?? null, name: l.name, phone: l.phone,
      dateLocal: l.dateLocal ?? null, dateText: l.dateText ?? null, noDateYet: l.noDateYet, guests: l.guests ?? null,
      budget: l.budget ?? null, message: l.message ?? null, status: l.status, adminNote: l.adminNote ?? null, createdAt: l.createdAt,
    }));
  },
});

export const adminSetStatus = mutation({
  args: { adminToken: v.string(), leadId: v.id("leads"), status: v.union(v.literal("new"), v.literal("inProgress"), v.literal("closed")), note: v.optional(v.string()) },
  handler: async (ctx, a) => {
    const admin = await requireAdmin(ctx, a.adminToken);
    const l = await ctx.db.get(a.leadId);
    if (!l) fail("NOT_FOUND");
    const note = val.text(a.note, "note", 500) || undefined;
    await ctx.db.patch(l._id, { status: a.status, ...(note ? { adminNote: note } : {}) });
    await audit(ctx, admin._id, "lead.setStatus", "leads", l._id, { status: a.status });
    return null;
  },
});
