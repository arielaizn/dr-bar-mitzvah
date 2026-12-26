import { describe, expect, it, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import { splitPayment } from "../convex/lib/deposit";
import { newBackend } from "./helpers";

describe("guest deposit", () => {
  const photo = { serviceSlug: "photography", selections: { fullDayTwo: 1 } };
  const album = { serviceSlug: "digital-album", selections: { qty: 1 } };

  it("recalculates the selected services on the server and splits the total in agorot", async () => {
    const backend = await newBackend();
    const total = await backend.query(internal.guestCheckout.amount, { lines: [photo, album] });
    expect(total).toBe(375000);
    expect(splitPayment(total)).toEqual({ depositAgorot: 37500, balanceAgorot: 337500 });
    expect(splitPayment(12345)).toEqual({ depositAgorot: 1235, balanceAgorot: 11110 });
  });

  it("rejects an album without photography and a stale total", async () => {
    const backend = await newBackend();
    await expect(backend.query(internal.guestCheckout.amount, { lines: [album] })).rejects.toThrow("QUOTE_REQUIRED");
    await expect(backend.action(api.guestCheckout.start, { lines: [photo, album], expectedTotalAgorot: 1 })).rejects.toThrow("PRICE_CHANGED");
  });

  it("sends only the recalculated deposit to the hosted payment form", async () => {
    const backend = await newBackend();
    vi.stubEnv("MORNING_CLIENT_ID", "test-client");
    vi.stubEnv("MORNING_CLIENT_SECRET", "test-secret");
    const http = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ accessToken: "test-token" }))
      .mockResolvedValueOnce(Response.json({ success: true, url: "https://example.test/checkout" }, { status: 201 }));
    vi.stubGlobal("fetch", http);
    try {
      await expect(backend.action(api.guestCheckout.start, {
        lines: [photo, album], expectedTotalAgorot: 375000, client: { name: "Test", email: "checkout@example.test" },
      })).resolves.toEqual({ url: "https://example.test/checkout" });
      expect(JSON.parse(String(http.mock.calls[1][1]?.body))).toMatchObject({ amount: 375, currency: "ILS" });
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  });
});
