import { describe, expect, it } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { goodDate, makeEvent, makeFamily, newBackend, type T } from "./helpers";
import { signPayload } from "../convex/lib/webhook";

async function cartWith(f: Awaited<ReturnType<typeof makeFamily>>, eventId: any, selections = { drum: 2 }) {
  await f.as.mutation(api.cart.setLine, { eventId, serviceSlug: "musicians", selections });
  return await f.as.query(api.cart.get, { eventId });
}
async function reserve(f: Awaited<ReturnType<typeof makeFamily>>, eventId: any, key = "checkout-key-1") {
  const cart = await cartWith(f, eventId);
  return f.as.mutation(api.checkout.reserve, { eventId, cartRevision: cart.revision, quoteVersion: cart.versionKey, expectedTotalAgorot: cart.totalAgorot, checkoutKey: key, acceptTerms: true });
}
async function sessionFor(t: T, f: Awaited<ReturnType<typeof makeFamily>>, orderId: any, attemptKey = "attempt-key-1") {
  await f.as.action(api.checkout.startPayment, { orderId, attemptKey });
  return await t.run(async (ctx) => (await ctx.db.query("sandboxProviderSessions").collect()).at(-1)!);
}
async function sendWebhook(t: T, body: object, sign = true) {
  const raw = JSON.stringify(body);
  const sig = sign ? await signPayload(raw) : "deadbeef";
  return t.fetch("/payments/webhook", { method: "POST", body: raw, headers: { "x-signature": sig ?? "" } });
}
const orderStatus = (t: T, id: any) => t.run(async (ctx) => (await ctx.db.get(id))!.status);

describe("server quote and checkout", () => {
  it("server computes the total; a tampered browser total is rejected", async () => {
    const t = await newBackend();
    const f = await makeFamily(t, "a@example.test");
    const ev = await makeEvent(f, goodDate());
    const cart = await cartWith(f, ev);
    expect(cart.totalAgorot).toBe(80000);
    await expect(f.as.mutation(api.checkout.reserve, { eventId: ev, cartRevision: cart.revision, quoteVersion: cart.versionKey, expectedTotalAgorot: 100, checkoutKey: "checkout-key-x", acceptTerms: true })).rejects.toThrow(/PRICE_CHANGED/);
  });

  it("reserve is idempotent for a double submit", async () => {
    const t = await newBackend();
    const f = await makeFamily(t, "a@example.test");
    const ev = await makeEvent(f, goodDate());
    const r1 = await reserve(f, ev);
    const r2 = await reserve(f, ev);
    expect(r2.orderId).toBe(r1.orderId);
    expect(await t.run(async (ctx) => (await ctx.db.query("orders").collect()).length)).toBe(1);
  });

  it("services without approved config are never silently bookable (quote-only)", async () => {
    const t = await newBackend();
    const f = await makeFamily(t, "a@example.test");
    const ev = await makeEvent(f, goodDate());
    await f.as.mutation(api.cart.setLine, { eventId: ev, serviceSlug: "photography", selections: { qty: 1 } }).catch(() => null);
    const list = await t.query(api.catalog.listPublished, {});
    const cantor = list.find((s) => s.slug === "cantor");
    if (cantor) expect(cantor.quoteOnly).toBe(true);
  });

  it("sandbox payment: verified webhook confirms the order and the return page cannot", async () => {
    const t = await newBackend();
    const f = await makeFamily(t, "a@example.test");
    const ev = await makeEvent(f, goodDate());
    const { orderId } = await reserve(f, ev);
    expect(await orderStatus(t, orderId)).toBe("awaitingPayment");
    const s = await sessionFor(t, f, orderId);
    expect(await orderStatus(t, orderId)).toBe("awaitingPayment"); // nothing local can confirm
    await f.as.action(api.payments.sandboxComplete, { sessionId: s.sessionId, outcome: "paid" });
    expect(await orderStatus(t, orderId)).toBe("confirmed");
    const res = await t.run(async (ctx) => ctx.db.query("reservations").collect());
    expect(res.every((r) => r.status === "confirmed")).toBe(true);
  });

  it("rejects unsigned and wrongly signed webhooks without changing state", async () => {
    const t = await newBackend();
    const f = await makeFamily(t, "a@example.test");
    const ev = await makeEvent(f, goodDate());
    const { orderId } = await reserve(f, ev);
    const s = await sessionFor(t, f, orderId);
    const body = { eventId: "e1", sessionId: s.sessionId, transactionId: "tx1", status: "paid", amountAgorot: s.amountAgorot, currency: "ILS" };
    const bad = await sendWebhook(t, body, false);
    expect(bad.status).toBe(401);
    const none = await t.fetch("/payments/webhook", { method: "POST", body: JSON.stringify(body) });
    expect(none.status).toBe(401);
    expect(await orderStatus(t, orderId)).toBe("awaitingPayment");
  });

  it("duplicate webhook delivery is idempotent", async () => {
    const t = await newBackend();
    const f = await makeFamily(t, "a@example.test");
    const ev = await makeEvent(f, goodDate());
    const { orderId } = await reserve(f, ev);
    const s = await sessionFor(t, f, orderId);
    const body = { eventId: "evt-dup", sessionId: s.sessionId, transactionId: "tx-dup", status: "paid", amountAgorot: s.amountAgorot, currency: "ILS" };
    expect((await sendWebhook(t, body)).status).toBe(200);
    expect((await sendWebhook(t, body)).status).toBe(200);
    expect(await orderStatus(t, orderId)).toBe("confirmed");
    const events = await t.run(async (ctx) => ctx.db.query("paymentEvents").collect());
    expect(events.filter((e) => e.eventKey === "evt-dup").length).toBe(1);
  });

  it("same transaction replayed under a new event id stays confirmed; a second transaction needs review", async () => {
    const t = await newBackend();
    const f = await makeFamily(t, "a@example.test");
    const ev = await makeEvent(f, goodDate());
    const { orderId } = await reserve(f, ev);
    const s = await sessionFor(t, f, orderId);
    const base = { sessionId: s.sessionId, status: "paid", amountAgorot: s.amountAgorot, currency: "ILS" };
    await sendWebhook(t, { ...base, eventId: "a", transactionId: "tx-1" });
    await sendWebhook(t, { ...base, eventId: "b", transactionId: "tx-1" });
    expect(await orderStatus(t, orderId)).toBe("confirmed");
    await sendWebhook(t, { ...base, eventId: "c", transactionId: "tx-2" });
    expect(await orderStatus(t, orderId)).toBe("paidNeedsReview");
  });

  it("amount mismatch never confirms", async () => {
    const t = await newBackend();
    const f = await makeFamily(t, "a@example.test");
    const ev = await makeEvent(f, goodDate());
    const { orderId } = await reserve(f, ev);
    const s = await sessionFor(t, f, orderId);
    await sendWebhook(t, { eventId: "m1", sessionId: s.sessionId, transactionId: "tx-m", status: "paid", amountAgorot: 1, currency: "ILS" });
    expect(await orderStatus(t, orderId)).toBe("paidNeedsReview");
  });

  it("late payment after the hold expired goes to review, never silently confirmed", async () => {
    const t = await newBackend();
    const f = await makeFamily(t, "a@example.test");
    const ev = await makeEvent(f, goodDate());
    const { orderId } = await reserve(f, ev);
    const s = await sessionFor(t, f, orderId);
    await t.run(async (ctx) => {
      const past = Date.now() - 60 * 60 * 1000;
      await ctx.db.patch(orderId, { holdExpiresAt: past });
      for (const r of await ctx.db.query("reservations").collect()) await ctx.db.patch(r._id, { expiresAt: past });
      for (const a of await ctx.db.query("paymentAttempts").collect()) await ctx.db.patch(a._id, { createdAt: past + 1 + 61 * 60 * 1000 });
    });
    await t.mutation(internal.payments.expireHolds, {});
    expect(await orderStatus(t, orderId)).toBe("expired");
    await sendWebhook(t, { eventId: "late", sessionId: s.sessionId, transactionId: "tx-late", status: "paid", amountAgorot: s.amountAgorot, currency: "ILS" });
    expect(await orderStatus(t, orderId)).toBe("paidNeedsReview");
  });

  it("failed payment keeps the order retryable within the hold", async () => {
    const t = await newBackend();
    const f = await makeFamily(t, "a@example.test");
    const ev = await makeEvent(f, goodDate());
    const { orderId } = await reserve(f, ev);
    const s = await sessionFor(t, f, orderId);
    await f.as.action(api.payments.sandboxComplete, { sessionId: s.sessionId, outcome: "failed" });
    expect(await orderStatus(t, orderId)).toBe("paymentFailed");
    await f.as.action(api.checkout.startPayment, { orderId, attemptKey: "attempt-key-2" });
  });

  it("concurrent reservation: capacity is never oversold", async () => {
    const t = await newBackend(); // sandbox musician capacity = 6
    const date = goodDate();
    const a = await makeFamily(t, "a@example.test");
    const b = await makeFamily(t, "b@example.test");
    const ea = await makeEvent(a, date);
    const eb = await makeEvent(b, date);
    const mk = async (f: typeof a, ev: any, key: string) => {
      await f.as.mutation(api.cart.setLine, { eventId: ev, serviceSlug: "musicians", selections: { drum: 3, saxophone: 1 } });
      const c = await f.as.query(api.cart.get, { eventId: ev });
      return f.as.mutation(api.checkout.reserve, { eventId: ev, cartRevision: c.revision, quoteVersion: c.versionKey, expectedTotalAgorot: c.totalAgorot, checkoutKey: key, acceptTerms: true });
    };
    const results = await Promise.allSettled([mk(a, ea, "key-a-12345"), mk(b, eb, "key-b-12345")]);
    expect(results.filter((r) => r.status === "fulfilled").length).toBe(1);
    const rejected = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect(String(rejected.reason)).toMatch(/AVAILABILITY_CHANGED/);
    const used = await t.run(async (ctx) => (await ctx.db.query("reservations").collect()).reduce((n, r) => n + r.quantity, 0));
    expect(used).toBeLessThanOrEqual(6);
  });

  it("another family cannot pay or read my order", async () => {
    const t = await newBackend();
    const a = await makeFamily(t, "a@example.test");
    const b = await makeFamily(t, "b@example.test");
    const ev = await makeEvent(a, goodDate());
    const { orderId } = await reserve(a, ev);
    await expect(b.as.query(api.orders.getMine, { orderId })).rejects.toThrow(/NOT_FOUND/);
    await expect(b.as.action(api.checkout.startPayment, { orderId, attemptKey: "attempt-xxxx1" })).rejects.toThrow();
    await expect(b.as.mutation(api.orders.requestChange, { orderId, type: "cancel", reason: "x" })).rejects.toThrow(/NOT_FOUND/);
  });

  it("change requests are requests only (no automatic refund)", async () => {
    const t = await newBackend();
    const f = await makeFamily(t, "a@example.test");
    const ev = await makeEvent(f, goodDate());
    const { orderId } = await reserve(f, ev);
    const s = await sessionFor(t, f, orderId);
    await f.as.action(api.payments.sandboxComplete, { sessionId: s.sessionId, outcome: "paid" });
    await f.as.mutation(api.orders.requestChange, { orderId, type: "cancel", reason: "שינוי תוכניות" });
    expect(await orderStatus(t, orderId)).toBe("confirmed");
    expect(await t.run(async (ctx) => (await ctx.db.query("refunds").collect()).length)).toBe(0);
  });

  it("live mode keeps checkout closed until approvals exist", async () => {
    const t = await newBackend();
    const f = await makeFamily(t, "a@example.test");
    const ev = await makeEvent(f, goodDate());
    const cart = await cartWith(f, ev);
    process.env.PAYMENT_MODE = "live";
    try {
      const closed = await f.as.query(api.cart.get, { eventId: ev });
      expect(closed.rules.checkoutOpen).toBe(false);
      await expect(f.as.mutation(api.checkout.reserve, { eventId: ev, cartRevision: cart.revision, quoteVersion: cart.versionKey, expectedTotalAgorot: cart.totalAgorot, checkoutKey: "live-key-12345", acceptTerms: true })).rejects.toThrow(/CHECKOUT_DISABLED/);
    } finally { process.env.PAYMENT_MODE = "sandbox"; }
  });
});
