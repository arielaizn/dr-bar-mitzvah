import { describe, expect, it } from "vitest";
import { api } from "../convex/_generated/api";
import { adminSession, goodDate, makeEvent, makeFamily, newBackend } from "./helpers";
import offers from "../convex/data/packages.json";

const base = { name: "דנה כהן", phone: "050-1234567", noDateYet: true };

describe("public leads (packages and bespoke production)", () => {
  it("stores a package lead with its track and the server-side package name, without an account", async () => {
    const t = await newBackend();
    await t.mutation(api.leads.submit, { ...base, track: "package", packageId: "extended", guests: 40, clientKey: "key-00000001" });
    const rows = await t.run((ctx) => ctx.db.query("leads").collect());
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ track: "package", packageId: "extended", packageName: offers.packages.find((p) => p.id === "extended")!.name, phone: "0501234567", noDateYet: true, guests: 40, status: "new" });
  });

  it("stores a bespoke lead with budget and message", async () => {
    const t = await newBackend();
    await t.mutation(api.leads.submit, { ...base, track: "bespoke", noDateYet: false, dateText: "אביב 2027", budget: "undecided", message: "חשוב לנו טקס משפחתי", clientKey: "key-00000002" });
    const [row] = await t.run((ctx) => ctx.db.query("leads").collect());
    expect(row).toMatchObject({ track: "bespoke", budget: "undecided", dateText: "אביב 2027", message: "חשוב לנו טקס משפחתי" });
    expect(row.packageId).toBeUndefined();
  });

  it("rejects an unknown package, a bad phone, a missing date and an unknown budget", async () => {
    const t = await newBackend();
    await expect(t.mutation(api.leads.submit, { ...base, track: "package", packageId: "gold", clientKey: "key-00000003" })).rejects.toThrow(/VALIDATION/);
    await expect(t.mutation(api.leads.submit, { ...base, phone: "12", track: "package", packageId: "basic", clientKey: "key-00000004" })).rejects.toThrow(/VALIDATION/);
    await expect(t.mutation(api.leads.submit, { ...base, noDateYet: false, track: "package", packageId: "basic", clientKey: "key-00000005" })).rejects.toThrow(/VALIDATION/);
    await expect(t.mutation(api.leads.submit, { ...base, track: "bespoke", budget: "1 ₪", clientKey: "key-00000006" })).rejects.toThrow(/VALIDATION/);
    expect(await t.run((ctx) => ctx.db.query("leads").collect())).toHaveLength(0);
  });

  it("a retry with the same form key does not create a duplicate, and a phone is rate limited", async () => {
    const t = await newBackend();
    const lead = { ...base, track: "package" as const, packageId: "basic" };
    await t.mutation(api.leads.submit, { ...lead, clientKey: "key-retry-01" });
    await t.mutation(api.leads.submit, { ...lead, clientKey: "key-retry-01" });
    expect(await t.run((ctx) => ctx.db.query("leads").collect())).toHaveLength(1);
    for (let i = 2; i <= 5; i++) await t.mutation(api.leads.submit, { ...lead, clientKey: `key-retry-0${i}` });
    await expect(t.mutation(api.leads.submit, { ...lead, clientKey: "key-retry-06" })).rejects.toThrow(/RATE_LIMITED/);
    expect(await t.run((ctx) => ctx.db.query("leads").collect())).toHaveLength(5);
  });

  it("only an admin can read or update leads", async () => {
    const t = await newBackend();
    await t.mutation(api.leads.submit, { ...base, track: "package", packageId: "basic", clientKey: "key-00000007" });
    const fam = await makeFamily(t, "a@example.test");
    await expect(fam.as.query(api.leads.adminList, { adminToken: "b".repeat(64) })).rejects.toThrow(/FORBIDDEN/);
    const adminToken = await adminSession(t);
    const list = await t.query(api.leads.adminList, { adminToken });
    expect(list).toHaveLength(1);
    await t.mutation(api.leads.adminSetStatus, { adminToken, leadId: list[0].id, status: "inProgress", note: "חזרנו בטלפון" });
    expect((await t.query(api.leads.adminList, { adminToken }))[0]).toMatchObject({ status: "inProgress", adminNote: "חזרנו בטלפון" });
    expect((await t.query(api.admin.overview, { adminToken })).newLeads).toBe(0);
  });

  it("package prices edited by the admin are the single source for the site and for leads", async () => {
    const t = await newBackend();
    const adminToken = await adminSession(t);
    const offers = await t.query(api.offers.get, {});
    expect(offers.packages.map((p) => p.priceAgorot)).toEqual([385000, 1235000]);
    const next = { ...offers, bespokeFromAgorot: 3000000, packages: offers.packages.map((p) => (p.id === "basic" ? { ...p, name: "חבילת כותל", priceAgorot: 400000 } : p)) };
    await expect(t.mutation(api.offers.adminSave, { adminToken: "c".repeat(64), offers: next })).rejects.toThrow(/FORBIDDEN/);
    await expect(t.mutation(api.offers.adminSave, { adminToken, offers: { ...next, bespokeFromAgorot: -5 } })).rejects.toThrow(/VALIDATION/);
    await t.mutation(api.offers.adminSave, { adminToken, offers: next });
    const saved = await t.query(api.offers.get, {});
    expect(saved.bespokeFromAgorot).toBe(3000000);
    expect(saved.packages[0]).toMatchObject({ name: "חבילת כותל", priceAgorot: 400000 });
    await t.mutation(api.leads.submit, { ...base, track: "package", packageId: "basic", clientKey: "key-00000008" });
    expect((await t.query(api.leads.adminList, { adminToken }))[0].packageName).toBe("חבילת כותל");
    await t.mutation(api.offers.adminReset, { adminToken });
    expect((await t.query(api.offers.get, {})).packages[0].priceAgorot).toBe(385000);
  });

  it("page views are counted anonymously per day and page, and analytics are admin-only", async () => {
    const t = await newBackend();
    await t.mutation(api.analytics.track, { path: "/packages", newSession: true });
    await t.mutation(api.analytics.track, { path: "/packages?x=<script>", newSession: false });
    await t.mutation(api.analytics.track, { path: "/whatever/free-text", newSession: false });
    const rows = await t.run((ctx) => ctx.db.query("pageViews").collect());
    expect(rows.map((r) => [r.path, r.views, r.sessions]).sort()).toEqual([["/packages", 2, 1], ["other", 1, 0]]);
    await t.mutation(api.leads.submit, { ...base, track: "bespoke", clientKey: "key-00000009" });
    const a = await t.query(api.analytics.adminGet, { adminToken: await adminSession(t), days: 30 });
    expect(a.totals).toMatchObject({ views: 3, sessions: 1, leads: 1 });
    expect(a.series).toHaveLength(30);
    expect(a.leadKinds).toEqual([{ label: "הפקה אישית", value: 1 }]);
  });
});

describe("saving a portal plan into the family account", () => {
  it("puts services in the cart with server-side prices and adds coordination tasks once", async () => {
    const t = await newBackend();
    const a = await makeFamily(t, "a@example.test");
    const ev = await makeEvent(a, goodDate());
    const draft = { eventId: ev, lines: [{ serviceSlug: "musicians", selections: { drum: 1, saxophone: 1 } }, { serviceSlug: "no-such-service", selections: { qty: 1 } }], tasks: ["לתאם טקס עלייה לתורה מול הקרן למורשת הכותל המערבי"] };
    expect(await a.as.mutation(api.planner.importDraft, draft)).toEqual({ addedLines: 1, addedTasks: 1 });
    const cart = await a.as.query(api.cart.get, { eventId: ev });
    expect(cart.lines.map((l) => l.serviceSlug)).toEqual(["musicians"]);
    expect(cart.totalAgorot).toBe(40000 + 45000);
    expect(cart.lines[0].priceChanged).toBe(false);
    // saving again replaces the line and does not duplicate the task
    expect(await a.as.mutation(api.planner.importDraft, draft)).toEqual({ addedLines: 1, addedTasks: 0 });
    expect((await a.as.query(api.cart.get, { eventId: ev })).lines).toHaveLength(1);
  });

  it("another family cannot save a plan into a foreign event", async () => {
    const t = await newBackend();
    const a = await makeFamily(t, "a@example.test");
    const b = await makeFamily(t, "b@example.test");
    const ev = await makeEvent(a, goodDate());
    await expect(b.as.mutation(api.planner.importDraft, { eventId: ev, lines: [], tasks: ["x"] })).rejects.toThrow(/NOT_FOUND/);
    await expect(t.mutation(api.planner.importDraft, { eventId: ev, lines: [], tasks: [] })).rejects.toThrow(/UNAUTHENTICATED/);
  });
});
