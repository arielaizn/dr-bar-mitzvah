import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin } from "./lib/authz";
import { addDays, todayLocal } from "./lib/calendar";

const PAGES = ["/", "/planner", "/packages", "/production", "/about", "/academy", "/services", "/restaurants", "/sign-up", "/sign-in", "/cart", "/checkout", "/dashboard"];
const dayOf = (ms: number) => todayLocal(ms);

/** מונה צפיות אנונימי. הנתיב מנורמל לרשימה סגורה, כך שאי אפשר לכתוב לכאן טקסט חופשי. */
export const track = mutation({
  args: { path: v.string(), newSession: v.boolean() },
  handler: async (ctx, { path, newSession }) => {
    const first = "/" + (path.split("?")[0].split("/")[1] ?? "");
    const page = PAGES.includes(first) ? first : "other";
    const day = dayOf(Date.now());
    const row = await ctx.db.query("pageViews").withIndex("by_day_path", (q) => q.eq("day", day).eq("path", page)).first();
    if (row) await ctx.db.patch(row._id, { views: row.views + 1, sessions: row.sessions + (newSession ? 1 : 0) });
    else await ctx.db.insert("pageViews", { day, path: page, views: 1, sessions: newSession ? 1 : 0 });
    return null;
  },
});

export const adminGet = query({
  args: { adminToken: v.string(), days: v.number() },
  handler: async (ctx, { adminToken, days }) => {
    await requireAdmin(ctx, adminToken);
    const span = Math.min(Math.max(Math.floor(days), 7), 90);
    const now = Date.now();
    const today = dayOf(now);
    const dayList = Array.from({ length: span }, (_, i) => addDays(today, i - span + 1));
    const from = dayList[0];
    const inRange = (ms: number) => dayOf(ms) >= from;

    const views = await ctx.db.query("pageViews").withIndex("by_day_path", (q) => q.gte("day", from)).take(5000);
    const leads = (await ctx.db.query("leads").order("desc").take(2000)).filter((l) => inRange(l.createdAt));
    const families = (await ctx.db.query("families").order("desc").take(2000)).filter((f) => inRange(f.createdAt));
    const orders = (await ctx.db.query("orders").order("desc").take(2000)).filter((o) => inRange(o.createdAt));
    const restaurantRequests = (await ctx.db.query("restaurantRequests").order("desc").take(2000)).filter((r) => inRange(r.createdAt));
    const carts = await ctx.db.query("carts").take(2000);
    const services = await ctx.db.query("services").take(200);
    const title = new Map(services.map((s) => [s.slug, s.title]));

    const series = dayList.map((day) => ({
      day,
      views: views.filter((x) => x.day === day).reduce((s, x) => s + x.views, 0),
      sessions: views.filter((x) => x.day === day).reduce((s, x) => s + x.sessions, 0),
      leads: leads.filter((l) => dayOf(l.createdAt) === day).length,
      signups: families.filter((f) => dayOf(f.createdAt) === day).length,
    }));
    const byPath = new Map<string, number>();
    for (const x of views) byPath.set(x.path, (byPath.get(x.path) ?? 0) + x.views);
    const inCarts = new Map<string, number>();
    for (const c of carts) for (const l of c.lines) inCarts.set(l.serviceSlug, (inCarts.get(l.serviceSlug) ?? 0) + 1);
    const byRestaurant = new Map<string, number>();
    for (const r of restaurantRequests) {
      const name = (await ctx.db.get(r.restaurantId))?.name ?? "מסעדה שהוסרה";
      byRestaurant.set(name, (byRestaurant.get(name) ?? 0) + 1);
    }
    const leadKinds = new Map<string, number>();
    for (const l of leads) { const k = l.track === "package" ? (l.packageName ?? "חבילה") : "הפקה אישית"; leadKinds.set(k, (leadKinds.get(k) ?? 0) + 1); }
    // רק תשלומים אמיתיים נחשבים הזמנות מאושרות והכנסות; הזמנות של סביבת הבדיקה מדווחות בנפרד
    const confirmed = orders.filter((o) => o.status === "confirmed" && o.paymentMode === "live");
    const sandboxOrders = orders.filter((o) => o.paymentMode === "sandbox").length;
    const top = (m: Map<string, number>, n = 8) => [...m].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, n);
    const sum = (k: "views" | "sessions" | "leads" | "signups") => series.reduce((s, d) => s + d[k], 0);
    return {
      days: span,
      totals: {
        views: sum("views"), sessions: sum("sessions"), leads: sum("leads"), signups: sum("signups"),
        cartsWithItems: carts.filter((c) => c.lines.length > 0 && inRange(c.updatedAt)).length,
        orders: orders.filter((o) => o.paymentMode === "live").length, confirmedOrders: confirmed.length, sandboxOrders,
        revenueAgorot: confirmed.reduce((s, o) => s + o.amountAgorot, 0),
        restaurantRequests: restaurantRequests.length,
        newLeads: leads.filter((l) => l.status === "new").length,
      },
      series,
      topPages: top(byPath, 10),
      leadKinds: top(leadKinds),
      servicesInCarts: top(new Map([...inCarts].map(([slug, n]) => [title.get(slug) ?? slug, n]))),
      restaurants: top(byRestaurant),
    };
  },
});
