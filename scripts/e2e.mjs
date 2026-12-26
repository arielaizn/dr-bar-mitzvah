// End-to-end journey against a running Convex deployment (local or dev):
//   npx convex dev   (separate terminal, after scripts/setup-local-env.mjs + `npx convex run seed:run`)
//   NEXT_PUBLIC_CONVEX_URL=... npm run test:e2e
// Uses the real Convex Auth password flow, real functions and the real signed-webhook path.
import { ConvexHttpClient } from "convex/browser";
import { anyApi } from "convex/server";
import { readFileSync } from "node:fs";

const url = process.env.NEXT_PUBLIC_CONVEX_URL ?? readFileSync(".env.local", "utf8").match(/NEXT_PUBLIC_CONVEX_URL=(\S+)/)?.[1];
if (!url) throw new Error("NEXT_PUBLIC_CONVEX_URL missing");
const api = anyApi;
let failures = 0;
const check = (name, ok, extra = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  " + extra : ""}`); if (!ok) failures++; };
const expectThrow = async (name, fn, re) => { try { await fn(); check(name, false, "did not throw"); } catch (e) { const m = String(e?.data ? JSON.stringify(e.data) : e?.message ?? e); check(name, re.test(m), re.test(m) ? "" : m.slice(0, 200)); } };

async function newUser(email) {
  const c = new ConvexHttpClient(url);
  const r = await c.action(api.auth.signIn, { provider: "password", params: { email, password: "correct-horse-1", flow: "signUp" } });
  c.setAuth(r.tokens.token);
  return c;
}
const stamp = Date.now();
const a = await newUser(`a${stamp}@example.test`);
const b = await newUser(`b${stamp}@example.test`);

await b.mutation(api.families.ensureForCurrentUser, { familyName: "לוי", contactName: "רן", contactPhone: "052-7654321", acceptTerms: true, acceptPrivacy: true });
check("me is empty before onboarding", (await a.query(api.families.me, {})).family === null);
await a.mutation(api.families.ensureForCurrentUser, { familyName: "כהן", contactName: "דנה", contactPhone: "050-1234567", acceptTerms: true, acceptPrivacy: true });

// find a valid ceremony date from the server's own schedule check
let eventId, date;
for (let i = 10; i < 120 && !date; i++) {
  const d = new Date(Date.now() + i * 86400000).toISOString().slice(0, 10);
  const day = new Date(d + "T12:00:00Z").getUTCDay();
  if (day !== 1 && day !== 4) continue;
  eventId ??= await a.mutation(api.events.createDraft, { boyName: "יוסי", adults: 20, children: 10, location: "kotel", dateLocal: d, ceremonyStartMinute: 540 });
  await a.mutation(api.events.update, { eventId, expectedRevision: (await a.query(api.events.getMine, { eventId })).revision, patch: { dateLocal: d, ceremonyStartMinute: 540 } });
  await a.mutation(api.cart.setLine, { eventId, serviceSlug: "musicians", selections: { drum: 1, saxophone: 1 } });
  const cart = await a.query(api.cart.get, { eventId });
  if (cart.schedule.ok) date = d;
}
check("found a schedule-valid date", !!date, date);

const plan = await a.query(api.planner.get, { eventId });
await a.mutation(api.planner.save, { eventId, expectedRevision: plan.plan.revision, changes: { budgetAgorot: 500000, notes: "נשמר" } });
check("planning persisted in Convex", (await a.query(api.planner.get, { eventId })).plan.notes === "נשמר");

const cart = await a.query(api.cart.get, { eventId });
check("server price for drum+sax = 850 ILS", cart.totalAgorot === 85000, String(cart.totalAgorot));
await expectThrow("family B cannot read A's event", () => b.query(api.planner.get, { eventId }), /NOT_FOUND/);
await expectThrow("non-admin cannot read admin overview", () => a.query(api.admin.overview, { adminToken: "0".repeat(64) }), /FORBIDDEN/);

const { orderId } = await a.mutation(api.checkout.reserve, { eventId, cartRevision: cart.revision, quoteVersion: cart.versionKey, expectedTotalAgorot: cart.totalAgorot, checkoutKey: `co_${stamp}`, acceptTerms: true });
check("order awaiting payment", (await a.query(api.checkout.status, { orderId })).status === "awaitingPayment");
const pay = await a.action(api.checkout.startPayment, { orderId, attemptKey: `at_${stamp}` });
check("sandbox redirect URL issued", pay.sandbox === true && pay.redirectUrl.includes("/checkout/sandbox/"));
const sessionId = pay.redirectUrl.split("/checkout/sandbox/")[1].split("?")[0];
check("still not confirmed before the provider event", (await a.query(api.checkout.status, { orderId })).status === "awaitingPayment");
const unsigned = await fetch(`${url.replace(/:3212$/, ":3213")}/payments/webhook`, { method: "POST", body: JSON.stringify({ eventId: "x", sessionId, transactionId: "t", status: "paid", amountAgorot: 85000, currency: "ILS" }) });
check("unsigned webhook rejected (401)", unsigned.status === 401, String(unsigned.status));
await a.action(api.payments.sandboxComplete, { sessionId, outcome: "paid" });
check("order confirmed after verified webhook", (await a.query(api.checkout.status, { orderId })).status === "confirmed");
const o = await a.query(api.orders.getMine, { orderId });
check("order detail has items and no provider ids", o.items.length === 1 && !("attempts" in o) && !JSON.stringify(o).includes("sbx_"));
await expectThrow("family B cannot read A's order", () => b.query(api.orders.getMine, { orderId }), /NOT_FOUND/);
console.log(failures ? `\n${failures} FAILED` : "\nAll E2E checks passed");
process.exit(failures ? 1 : 0);
