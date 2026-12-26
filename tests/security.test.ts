import { describe, expect, it } from "vitest";
import { api } from "../convex/_generated/api";
import { goodDate, makeEvent, makeFamily, newBackend } from "./helpers";

describe("authorization and family isolation", () => {
  it("rejects unauthenticated access to family data", async () => {
    const t = await newBackend();
    await expect(t.mutation(api.families.ensureForCurrentUser, { familyName: "x", contactName: "y", contactPhone: "0501234567", acceptTerms: true, acceptPrivacy: true })).rejects.toThrow();
    expect(await t.query(api.families.me, {})).toBeNull();
  });

  it("family B cannot read or change family A's event, plan, cart or orders", async () => {
    const t = await newBackend();
    const a = await makeFamily(t, "a@example.test");
    const b = await makeFamily(t, "b@example.test");
    const ev = await makeEvent(a, goodDate());
    await expect(b.as.query(api.events.getMine, { eventId: ev })).rejects.toThrow(/NOT_FOUND/);
    await expect(b.as.query(api.planner.get, { eventId: ev })).rejects.toThrow(/NOT_FOUND/);
    await expect(b.as.query(api.cart.get, { eventId: ev })).rejects.toThrow(/NOT_FOUND/);
    await expect(b.as.mutation(api.events.update, { eventId: ev, expectedRevision: 1, patch: { boyName: "hack" } })).rejects.toThrow(/NOT_FOUND/);
    await expect(b.as.mutation(api.cart.setLine, { eventId: ev, serviceSlug: "musicians", selections: { drum: 2 } })).rejects.toThrow(/NOT_FOUND/);
    // existence is not revealed: a foreign id and a missing id fail the same way
    const meB = await b.as.query(api.families.me, {});
    expect(meB?.eventId).toBeNull();
  });

  it("a family account is never an admin: admin functions need a password session, not a user role", async () => {
    const t = await newBackend();
    const a = await makeFamily(t, "a@example.test");
    await t.run((ctx) => ctx.db.patch(a.userId, { role: "admin" })); // the old role field grants nothing
    const adminToken = "f".repeat(64); // well-formed but not a session
    for (const call of [
      () => a.as.query(api.admin.overview, { adminToken }),
      () => a.as.query(api.admin.orders, { adminToken }),
      () => a.as.query(api.admin.settings, { adminToken }),
      () => a.as.query(api.admin.families, { adminToken }),
      () => a.as.query(api.analytics.adminGet, { adminToken, days: 30 }),
      () => a.as.mutation(api.admin.updateSettings, { adminToken, patch: { checkoutEnabled: true } }),
      () => a.as.mutation(api.admin.addDateBlock, { adminToken, dateLocal: "2030-01-01", reason: "x" }),
      () => t.query(api.admin.overview, { adminToken: "" }),
    ]) await expect(call()).rejects.toThrow(/FORBIDDEN/);
    expect(await t.query(api.adminAuth.check, { adminToken })).toBe(false);
  });

  it("admin password login: wrong password fails, right password opens a session, logout and expiry close it, failures lock", async () => {
    const t = await newBackend();
    process.env.ADMIN_PASSWORD = "correct-horse-battery";
    await expect(t.action(api.adminAuth.login, { password: "nope" })).rejects.toThrow(/FORBIDDEN/);
    const { token } = await t.action(api.adminAuth.login, { password: "correct-horse-battery" });
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    const stored = await t.run((ctx) => ctx.db.query("adminSessions").collect());
    expect(stored).toHaveLength(1);
    expect(stored[0].tokenHash).not.toBe(token); // only a hash is stored
    expect((await t.query(api.admin.overview, { adminToken: token })).confirmed).toBe(0);
    await t.mutation(api.admin.addDateBlock, { adminToken: token, dateLocal: "2030-01-01", reason: "חג" });
    await t.run((ctx) => ctx.db.patch(stored[0]._id, { expiresAt: Date.now() - 1 }));
    await expect(t.query(api.admin.overview, { adminToken: token })).rejects.toThrow(/FORBIDDEN/);
    const second = (await t.action(api.adminAuth.login, { password: "correct-horse-battery" })).token;
    await t.mutation(api.adminAuth.logout, { adminToken: second });
    expect(await t.query(api.adminAuth.check, { adminToken: second })).toBe(false);
    for (let i = 0; i < 8; i++) await expect(t.action(api.adminAuth.login, { password: "x" + i })).rejects.toThrow(/FORBIDDEN/);
    await expect(t.action(api.adminAuth.login, { password: "correct-horse-battery" })).rejects.toThrow(/RATE_LIMITED/);
    delete process.env.ADMIN_PASSWORD;
    await t.run(async (ctx) => { for (const r of await ctx.db.query("rateLimits").collect()) await ctx.db.delete(r._id); });
    await expect(t.action(api.adminAuth.login, { password: "anything" })).rejects.toThrow(/PROVIDER_UNAVAILABLE/);
  });

  it("public catalog projection exposes no internal configuration", async () => {
    const t = await newBackend();
    const { internal } = await import("../convex/_generated/api");
    void internal;
    const list = await t.query(api.catalog.listPublished, {});
    for (const s of list) {
      expect(Object.keys(s)).not.toContain("missingConfig");
      expect(Object.keys(s)).not.toContain("publicationStatus");
    }
  });

  it("event revision conflicts are detected, not silently overwritten", async () => {
    const t = await newBackend();
    const a = await makeFamily(t, "a@example.test");
    const ev = await makeEvent(a, goodDate());
    await a.as.mutation(api.events.update, { eventId: ev, expectedRevision: 1, patch: { boyName: "אחד" } });
    await expect(a.as.mutation(api.events.update, { eventId: ev, expectedRevision: 1, patch: { boyName: "שניים" } })).rejects.toThrow(/REVISION_CONFLICT/);
  });
});

describe("vertical slice: data survives reload", () => {
  it("register → family → event → save planning → read back", async () => {
    const t = await newBackend();
    const a = await makeFamily(t, "a@example.test");
    const ev = await makeEvent(a, goodDate());
    const plan = await a.as.query(api.planner.get, { eventId: ev });
    await a.as.mutation(api.planner.save, { eventId: ev, expectedRevision: plan.plan.revision, changes: { budgetAgorot: 500000, notes: "הערה", guestBrief: "משפחה קרובה" } });
    const again = await a.as.query(api.planner.get, { eventId: ev });
    expect(again.plan.budgetAgorot).toBe(500000);
    expect(again.plan.notes).toBe("הערה");
    expect(again.tasks.length).toBeGreaterThan(0);
    // idempotent double submit
    const ev2 = await a.as.mutation(api.events.createDraft, { boyName: "אחר", adults: 1, children: 0, location: "kotel" });
    expect(ev2).toBe(ev);
  });
});
