import { internalMutation } from "./_generated/server";
import { v } from "convex/values";
import type { Id, TableNames } from "./_generated/dataModel";

const isTestEmail = (e: string | undefined) => !!e && (/\.test$/i.test(e) || /@example\.(com|org|net)$/i.test(e));
const isTestLead = (name: string) => /^בדיקה(\s|$)/.test(name);

/**
 * מוחק נתוני בדיקה שנוצרו בהרצות אוטומטיות: חשבונות עם כתובת ‎.test או ‎@example.com,
 * כל מה ששייך למשפחות שלהם, ופניות ששמן מתחיל ב"בדיקה". לא נוגע בקטלוג, במסעדות, בקורס או בהגדרות.
 *   npx convex run maintenance:purgeTestData '{"dryRun":true}'   # רק סופר
 *   npx convex run maintenance:purgeTestData '{"dryRun":false}'
 * פונקציה פנימית: אי אפשר לקרוא לה מהדפדפן.
 */
export const purgeTestData = internalMutation({
  args: { dryRun: v.boolean(), resetPageViews: v.optional(v.boolean()) },
  handler: async (ctx, { dryRun, resetPageViews }) => {
    const counts: Record<string, number> = {};
    const del = async (table: TableNames, id: Id<TableNames>) => {
      counts[table] = (counts[table] ?? 0) + 1;
      if (!dryRun) await ctx.db.delete(id);
    };
    const users = (await ctx.db.query("users").collect()).filter((u) => isTestEmail(u.email));
    const userIds = new Set<string>(users.map((u) => u._id));
    const members = (await ctx.db.query("familyMembers").collect()).filter((m) => userIds.has(m.userId));
    const familyIds = new Set<string>(members.map((m) => m.familyId));
    for (const f of await ctx.db.query("families").collect()) if (userIds.has(f.primaryContactUserId)) familyIds.add(f._id);
    // משפחה שיש בה גם חבר אמיתי לא נמחקת
    for (const m of await ctx.db.query("familyMembers").collect()) if (!userIds.has(m.userId)) familyIds.delete(m.familyId);

    const events = (await ctx.db.query("events").collect()).filter((e) => familyIds.has(e.familyId));
    const eventIds = new Set<string>(events.map((e) => e._id));
    const orders = (await ctx.db.query("orders").collect()).filter((o) => familyIds.has(o.familyId));
    const orderIds = new Set<string>(orders.map((o) => o._id));
    const attempts = (await ctx.db.query("paymentAttempts").collect()).filter((a) => orderIds.has(a.orderId));
    const sessionIds = new Set(attempts.map((a) => a.providerSessionId).filter(Boolean));
    const txIds = new Set(attempts.map((a) => a.transactionId).filter(Boolean));

    for (const r of await ctx.db.query("plans").collect()) if (eventIds.has(r.eventId)) await del("plans", r._id);
    for (const r of await ctx.db.query("tasks").collect()) if (eventIds.has(r.eventId)) await del("tasks", r._id);
    for (const r of await ctx.db.query("timelineItems").collect()) if (eventIds.has(r.eventId)) await del("timelineItems", r._id);
    for (const r of await ctx.db.query("carts").collect()) if (familyIds.has(r.familyId)) await del("carts", r._id);
    for (const r of await ctx.db.query("orderItems").collect()) if (orderIds.has(r.orderId)) await del("orderItems", r._id);
    for (const r of await ctx.db.query("reservations").collect()) if (orderIds.has(r.orderId)) await del("reservations", r._id);
    for (const r of await ctx.db.query("refunds").collect()) if (orderIds.has(r.orderId)) await del("refunds", r._id);
    for (const r of await ctx.db.query("paymentEvents").collect()) if (txIds.has(r.transactionId)) await del("paymentEvents", r._id);
    for (const r of await ctx.db.query("sandboxProviderSessions").collect()) if (sessionIds.has(r.sessionId)) await del("sandboxProviderSessions", r._id);
    for (const r of attempts) await del("paymentAttempts", r._id);
    for (const r of await ctx.db.query("changeRequests").collect()) if (familyIds.has(r.familyId)) await del("changeRequests", r._id);
    for (const r of await ctx.db.query("restaurantRequests").collect()) if (familyIds.has(r.familyId)) await del("restaurantRequests", r._id);
    for (const r of await ctx.db.query("quoteRequests").collect()) if (familyIds.has(r.familyId)) await del("quoteRequests", r._id);
    for (const r of await ctx.db.query("lessonProgress").collect()) if (familyIds.has(r.familyId)) await del("lessonProgress", r._id);
    for (const r of await ctx.db.query("notifications").collect()) if (r.familyId && familyIds.has(r.familyId)) await del("notifications", r._id);
    for (const r of orders) await del("orders", r._id);
    for (const r of events) await del("events", r._id);
    for (const r of await ctx.db.query("familyMembers").collect()) if (familyIds.has(r.familyId)) await del("familyMembers", r._id);
    for (const r of await ctx.db.query("families").collect()) if (familyIds.has(r._id)) await del("families", r._id);
    for (const r of await ctx.db.query("consents").collect()) if (userIds.has(r.userId)) await del("consents", r._id);
    const authSessions = (await ctx.db.query("authSessions").collect()).filter((s) => userIds.has(s.userId));
    const authSessionIds = new Set<string>(authSessions.map((s) => s._id));
    for (const r of await ctx.db.query("authRefreshTokens").collect()) if (authSessionIds.has(r.sessionId)) await del("authRefreshTokens", r._id);
    for (const r of authSessions) await del("authSessions", r._id);
    for (const r of await ctx.db.query("authAccounts").collect()) if (userIds.has(r.userId)) await del("authAccounts", r._id);
    for (const r of users) await del("users", r._id);
    for (const r of await ctx.db.query("leads").collect()) if (isTestLead(r.name)) await del("leads", r._id);
    // צפיות שנספרו בזמן הרצות בדיקה
    if (resetPageViews) for (const r of await ctx.db.query("pageViews").collect()) await del("pageViews", r._id);
    return { dryRun, kept: { users: (await ctx.db.query("users").collect()).length - (dryRun ? users.length : 0) }, deleted: counts };
  },
});
