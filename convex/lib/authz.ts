import { getAuthUserId } from "@convex-dev/auth/server";
import type { QueryCtx, MutationCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { fail } from "./errors";

type Ctx = QueryCtx | MutationCtx;

export async function requireUser(ctx: Ctx): Promise<Doc<"users">> {
  const userId = await getAuthUserId(ctx);
  if (!userId) fail("UNAUTHENTICATED");
  const user = await ctx.db.get(userId);
  if (!user || user.active === false) fail("UNAUTHENTICATED");
  return user;
}

export async function optionalUser(ctx: Ctx): Promise<Doc<"users"> | null> {
  const userId = await getAuthUserId(ctx);
  if (!userId) return null;
  const user = await ctx.db.get(userId);
  if (!user || user.active === false) return null;
  return user;
}

export async function sha256Hex(text: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(d)).map((x) => x.toString(16).padStart(2, "0")).join("");
}

export type AdminActor = { _id: Id<"users"> | undefined; sessionId: Id<"adminSessions"> };

/**
 * אזור הניהול נפרד מחשבונות המשפחות: ההרשאה היא אסימון של כניסת מנהל בסיסמה
 * (convex/adminAuth.ts), ולא תפקיד של משתמש. חשבון משפחה לא יכול להפוך למנהל.
 */
export async function requireAdmin(ctx: Ctx, adminToken: string): Promise<AdminActor> {
  if (typeof adminToken !== "string" || adminToken.length < 32 || adminToken.length > 128) fail("FORBIDDEN");
  const tokenHash = await sha256Hex(adminToken);
  const session = await ctx.db.query("adminSessions").withIndex("by_tokenHash", (q) => q.eq("tokenHash", tokenHash)).first();
  if (!session || session.expiresAt <= Date.now()) fail("FORBIDDEN");
  return { _id: undefined, sessionId: session._id };
}

/** Family is derived from the authenticated identity, never from a client-supplied id. */
export async function familyForUser(ctx: Ctx, userId: Id<"users">): Promise<Doc<"families"> | null> {
  const membership = await ctx.db
    .query("familyMembers")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .first();
  if (!membership) return null;
  return await ctx.db.get(membership.familyId);
}

export async function requireFamily(ctx: Ctx): Promise<{ user: Doc<"users">; family: Doc<"families"> }> {
  const user = await requireUser(ctx);
  const family = await familyForUser(ctx, user._id);
  if (!family) fail("FORBIDDEN", "NO_FAMILY");
  return { user, family };
}

/**
 * Ownership check. Returns NOT_FOUND (not FORBIDDEN) for foreign ids so the
 * existence of another family's record is not revealed.
 */
export async function requireOwnedEvent(ctx: Ctx, eventId: Id<"events">) {
  const { user, family } = await requireFamily(ctx);
  const event = await ctx.db.get(eventId);
  if (!event || event.familyId !== family._id) fail("NOT_FOUND");
  return { user, family, event };
}

export async function requireOwnedOrder(ctx: Ctx, orderId: Id<"orders">) {
  const { user, family } = await requireFamily(ctx);
  const order = await ctx.db.get(orderId);
  if (!order || order.familyId !== family._id) fail("NOT_FOUND");
  return { user, family, order };
}

export async function activeEvent(ctx: Ctx, familyId: Id<"families">) {
  const active = await ctx.db
    .query("events")
    .withIndex("by_family_status", (q) => q.eq("familyId", familyId).eq("status", "active"))
    .first();
  if (active) return active;
  return await ctx.db
    .query("events")
    .withIndex("by_family_status", (q) => q.eq("familyId", familyId).eq("status", "draft"))
    .first();
}
