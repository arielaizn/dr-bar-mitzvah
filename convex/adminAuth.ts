import { action, internalMutation, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { requireAdmin, sha256Hex } from "./lib/authz";
import { fail } from "./lib/errors";

const WINDOW = 15 * 60 * 1000;
const MAX_FAILURES = 8;
const SESSION_MS = 12 * 60 * 60 * 1000;
const KEY = "admin:login";

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** נעילה אחרי ניסיונות כושלים. אין כאן זיהוי לפי כתובת, ולכן המונה משותף לכל הניסיונות. */
export const guard = internalMutation({
  args: {},
  handler: async (ctx) => {
    const row = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", KEY)).first();
    if (row && Date.now() - row.windowStart < WINDOW && row.count >= MAX_FAILURES) fail("RATE_LIMITED");
    return null;
  },
});

export const noteFailure = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const row = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", KEY)).first();
    if (!row) await ctx.db.insert("rateLimits", { key: KEY, windowStart: now, count: 1 });
    else if (now - row.windowStart >= WINDOW) await ctx.db.patch(row._id, { windowStart: now, count: 1 });
    else await ctx.db.patch(row._id, { count: row.count + 1 });
    return null;
  },
});

export const createSession = internalMutation({
  args: { tokenHash: v.string() },
  handler: async (ctx, { tokenHash }) => {
    const now = Date.now();
    const row = await ctx.db.query("rateLimits").withIndex("by_key", (q) => q.eq("key", KEY)).first();
    if (row) await ctx.db.delete(row._id);
    // ניקוי כניסות שפג תוקפן
    for (const s of await ctx.db.query("adminSessions").take(200)) if (s.expiresAt <= now) await ctx.db.delete(s._id);
    await ctx.db.insert("adminSessions", { tokenHash, createdAt: now, expiresAt: now + SESSION_MS });
    await ctx.db.insert("auditLog", { operation: "admin.login", entityType: "adminSessions", entityId: "-", redactedDiff: "null", occurredAt: now });
    return null;
  },
});

/**
 * כניסה לאזור הניהול בסיסמת מנהל בלבד. הסיסמה מוגדרת במשתנה הסביבה ADMIN_PASSWORD
 * של Convex ואינה נשמרת בקוד או בדפדפן. מוחזר אסימון אקראי; בשרת נשמר רק הגיבוב שלו.
 */
export const login = action({
  args: { password: v.string() },
  handler: async (ctx, { password }): Promise<{ token: string }> => {
    await ctx.runMutation(internal.adminAuth.guard, {});
    const expected = process.env.ADMIN_PASSWORD;
    if (!expected) fail("PROVIDER_UNAVAILABLE", "ADMIN_PASSWORD_NOT_SET");
    if (password.length > 200 || !safeEqual(await sha256Hex(password), await sha256Hex(expected))) {
      await ctx.runMutation(internal.adminAuth.noteFailure, {});
      fail("FORBIDDEN", "BAD_PASSWORD");
    }
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    const token = Array.from(bytes).map((x) => x.toString(16).padStart(2, "0")).join("");
    await ctx.runMutation(internal.adminAuth.createSession, { tokenHash: await sha256Hex(token) });
    return { token };
  },
});

/** האם האסימון שבדפדפן עדיין תקף. לא זורק, כדי שמסך הכניסה יוצג בשקט. */
export const check = query({
  args: { adminToken: v.string() },
  handler: async (ctx, { adminToken }) => {
    try { await requireAdmin(ctx, adminToken); return true; } catch { return false; }
  },
});

export const logout = mutation({
  args: { adminToken: v.string() },
  handler: async (ctx, { adminToken }) => {
    try { const a = await requireAdmin(ctx, adminToken); await ctx.db.delete(a.sessionId); } catch {}
    return null;
  },
});
