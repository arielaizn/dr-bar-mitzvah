/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { internal, api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { checkDate, localToUtc, addDays, todayLocal } from "../convex/lib/calendar";
import { effectiveRules, DEFAULT_SETTINGS } from "../convex/lib/settings";

export const modules = import.meta.glob("../convex/**/*.*s");

process.env.PAYMENT_MODE = "sandbox";
process.env.PAYMENT_WEBHOOK_SECRET = "test-webhook-secret";
process.env.PUBLIC_SITE_URL = "http://localhost:3000";

export async function newBackend() {
  const t = convexTest(schema, modules);
  await t.mutation(internal.seed.run, {});
  return t;
}
export type T = Awaited<ReturnType<typeof newBackend>>;

export async function makeFamily(t: T, email: string) {
  const userId = await t.run(async (ctx) => ctx.db.insert("users", { email }));
  const as = t.withIdentity({ subject: `${userId}|session-${email}`, issuer: "test" });
  const familyId = await as.mutation(api.families.ensureForCurrentUser, { familyName: "כהן", contactName: "דנה", contactPhone: "050-1234567", acceptTerms: true, acceptPrivacy: true });
  return { userId, as, familyId };
}

/** A Monday/Thursday far enough ahead that the sandbox demo rules accept it. */
export function goodDate(skip = 0) {
  const rules = effectiveRules(DEFAULT_SETTINGS, "sandbox");
  const now = Date.now();
  let found = 0;
  for (let i = 10; i < 200; i++) {
    const d = addDays(todayLocal(now), i);
    if (checkDate(d, rules, now, localToUtc(d, 9 * 60)).ok) {
      if (found++ === skip) return d;
    }
  }
  throw new Error("no good date");
}

export async function makeEvent(f: Awaited<ReturnType<typeof makeFamily>>, dateLocal: string, minute = 9 * 60) {
  return await f.as.mutation(api.events.createDraft, { boyName: "יוסי", adults: 20, children: 10, location: "kotel", dateLocal, ceremonyStartMinute: minute, departureCity: "תל אביב" });
}
/** A valid admin session, as created by a successful password login. */
export async function adminSession(t: T) {
  const token = "a".repeat(64);
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const tokenHash = Array.from(new Uint8Array(d)).map((x) => x.toString(16).padStart(2, "0")).join("");
  await t.run((ctx) => ctx.db.insert("adminSessions", { tokenHash, createdAt: Date.now(), expiresAt: Date.now() + 3600_000 }));
  return token;
}
export type { Id };
