import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { auth } from "./auth";
import { processProviderWebhook } from "./lib/webhook";

const http = httpRouter();
auth.addHttpRoutes(http);

/**
 * Payment provider webhook. Authenticity is established by HMAC verification inside
 * processProviderWebhook; nothing in the body is trusted before that. A mutation is never
 * exposed publicly for this.
 */
http.route({
  path: "/payments/webhook",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const raw = await req.text();
    if (raw.length > 20_000) return new Response("too large", { status: 413 });
    const result = await processProviderWebhook(ctx, raw, req.headers.get("x-signature"));
    return new Response(JSON.stringify({ ok: result.ok }), { status: result.ok ? 200 : result.status, headers: { "content-type": "application/json" } });
  }),
});

void internal;
export default http;
