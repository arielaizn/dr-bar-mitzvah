import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, internalQuery, query } from "./_generated/server";
import { splitPayment } from "./lib/deposit";
import { fail } from "./lib/errors";
import { priceCart, type PricedService } from "./lib/pricing";

const linesValidator = v.array(v.object({ serviceSlug: v.string(), selections: v.record(v.string(), v.number()) }));
export const automaticPayment = query({
  args: {},
  handler: () => Boolean(process.env.MORNING_CLIENT_ID && process.env.MORNING_CLIENT_SECRET),
});

const clientValidator = v.object({ name: v.string(), email: v.string() });

export const amount = internalQuery({
  args: { lines: linesValidator },
  handler: async (ctx, { lines }) => {
    if (!lines.length || lines.length > 25 || new Set(lines.map((line) => line.serviceSlug)).size !== lines.length) fail("VALIDATION");
    const services = new Map<string, PricedService>();
    for (const { serviceSlug } of lines) {
      const service = await ctx.db.query("services").withIndex("by_slug", (q) => q.eq("slug", serviceSlug)).first();
      if (!service || service.slug === "zoom" || service.publicationStatus !== "published") fail("PRICE_CHANGED");
      services.set(serviceSlug, service);
    }
    const quote = priceCart(services, lines, { approvedCentralCities: [] });
    if (!quote.allPriced || quote.totalAgorot <= 0) fail("QUOTE_REQUIRED");
    return quote.totalAgorot;
  },
});

export const start = action({
  args: { lines: linesValidator, expectedTotalAgorot: v.number(), client: v.optional(clientValidator) },
  handler: async (ctx, { lines, expectedTotalAgorot, client }): Promise<{ url: string } | null> => {
    const total: number = await ctx.runQuery(internal.guestCheckout.amount, { lines });
    if (total !== expectedTotalAgorot) fail("PRICE_CHANGED");
    const clientId = process.env.MORNING_CLIENT_ID;
    const clientSecret = process.env.MORNING_CLIENT_SECRET;
    if (!clientId || !clientSecret) return null;
    if (!client || !client.name.trim() || client.name.length > 100 || client.email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client.email)) fail("VALIDATION");
    const auth = await fetch("https://api.morning.co/idp/v1/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ grant_type: "client_credentials", client_id: clientId, client_secret: clientSecret }),
    });
    if (!auth.ok) fail("PROVIDER_UNAVAILABLE");
    const { accessToken } = await auth.json();
    if (typeof accessToken !== "string" || !accessToken) fail("PROVIDER_UNAVAILABLE");
    const response = await fetch("https://api.greeninvoice.co.il/api/v1/payments/form", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({
        description: "מקדמה לבר מצווה",
        type: 600,
        amount: splitPayment(total).depositAgorot / 100,
        currency: "ILS",
        vatType: 0,
        lang: "he",
        client: { name: client.name.trim(), emails: [client.email] },
      }),
    });
    if (!response.ok) fail("PROVIDER_UNAVAILABLE");
    const form: { success?: boolean; url?: string } = await response.json();
    if (!form.success || typeof form.url !== "string" || !form.url.startsWith("https://")) fail("PROVIDER_UNAVAILABLE");
    return { url: form.url };
  },
});
