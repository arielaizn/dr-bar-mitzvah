import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { familyForUser, optionalUser, requireUser, activeEvent } from "./lib/authz";
import { audit } from "./lib/audit";
import * as val from "./lib/validate";
import { fail } from "./lib/errors";

export const CURRENT_POLICY_VERSION = "draft-2026-11-01";

/** Session bootstrap for the UI: who am I, do I have a family and an event. */
export const me = query({
  args: {},
  handler: async (ctx) => {
    const user = await optionalUser(ctx);
    if (!user) return null;
    const family = await familyForUser(ctx, user._id);
    const event = family ? await activeEvent(ctx, family._id) : null;
    return {
      userId: user._id,
      email: user.email ?? null,
      name: user.name ?? null,
      family: family
        ? { id: family._id, name: family.name, contactName: family.contactName, contactPhone: family.contactPhone, contactEmail: family.contactEmail }
        : null,
      eventId: event?._id ?? null,
    };
  },
});

/** Idempotent: a second call (double submit / refresh) returns the same family. */
export const ensureForCurrentUser = mutation({
  args: {
    familyName: v.string(),
    contactName: v.string(),
    contactPhone: v.string(),
    acceptTerms: v.boolean(),
    acceptPrivacy: v.boolean(),
    acceptMarketing: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const existing = await familyForUser(ctx, user._id);
    if (existing) return existing._id;
    if (!args.acceptTerms || !args.acceptPrivacy) fail("VALIDATION", "consent");
    const now = Date.now();
    const familyId = await ctx.db.insert("families", {
      name: val.text(args.familyName, "familyName", 80, true)!,
      primaryContactUserId: user._id,
      contactName: val.text(args.contactName, "contactName", 80, true)!,
      contactPhone: val.phone(args.contactPhone),
      contactEmail: user.email ?? "",
      createdAt: now,
      updatedAt: now,
    });
    await ctx.db.insert("familyMembers", { familyId, userId: user._id, role: "owner", createdAt: now });
    const purposes: ("terms" | "privacy" | "marketing")[] = ["terms", "privacy"];
    if (args.acceptMarketing) purposes.push("marketing");
    for (const purpose of purposes) {
      await ctx.db.insert("consents", { userId: user._id, policyVersion: CURRENT_POLICY_VERSION, acceptedAt: now, purpose });
    }
    await audit(ctx, user._id, "family.create", "families", familyId, { consents: purposes });
    return familyId;
  },
});

export const updateContact = mutation({
  args: { familyName: v.string(), contactName: v.string(), contactPhone: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const family = await familyForUser(ctx, user._id);
    if (!family) fail("FORBIDDEN", "NO_FAMILY");
    await ctx.db.patch(family._id, {
      name: val.text(args.familyName, "familyName", 80, true)!,
      contactName: val.text(args.contactName, "contactName", 80, true)!,
      contactPhone: val.phone(args.contactPhone),
      updatedAt: Date.now(),
    });
    await audit(ctx, user._id, "family.updateContact", "families", family._id, { fields: ["name", "contactName", "contactPhone"] });
    return null;
  },
});
