import type { ActionCtx } from "../_generated/server";
import { internal } from "../_generated/api";

async function hmacHex(secret: string, body: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function signPayload(body: string) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret) return null;
  return hmacHex(secret, body);
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export type NormalizedEvent = {
  eventId: string;
  sessionId: string;
  transactionId: string;
  status: "paid" | "failed";
  amountAgorot: number;
  currency: string;
};

/** Verify signature, normalise, then hand over to the internal state-transition mutation. */
export async function processProviderWebhook(ctx: ActionCtx, raw: string, signature: string | null): Promise<{ ok: boolean; status: number }> {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret) return { ok: false, status: 503 };
  if (!signature) return { ok: false, status: 401 };
  const expected = await hmacHex(secret, raw);
  if (!safeEqual(expected, signature.toLowerCase())) return { ok: false, status: 401 };
  let parsed: Partial<NormalizedEvent>;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, status: 400 };
  }
  if (
    typeof parsed.eventId !== "string" ||
    typeof parsed.sessionId !== "string" ||
    typeof parsed.transactionId !== "string" ||
    (parsed.status !== "paid" && parsed.status !== "failed") ||
    typeof parsed.amountAgorot !== "number" ||
    typeof parsed.currency !== "string"
  )
    return { ok: false, status: 400 };
  const hash = await hmacHex("payload", raw);
  await ctx.runMutation(internal.payments.applyVerifiedEvent, {
    provider: process.env.PAYMENT_MODE === "live" ? "live" : "sandbox",
    event: parsed as NormalizedEvent,
    payloadHash: hash,
  });
  return { ok: true, status: 200 };
}
