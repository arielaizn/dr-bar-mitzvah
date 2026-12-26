import type { MutationCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";

const SENSITIVE = /card|cvv|pan|secret|token|password/i;

function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = SENSITIVE.test(k) ? "[redacted]" : redact(v);
    return out;
  }
  return value;
}

/** Append-only audit trail. Only server code writes here. */
export async function audit(
  ctx: MutationCtx,
  actorUserId: Id<"users"> | undefined,
  operation: string,
  entityType: string,
  entityId: string,
  diff: unknown,
) {
  const text = JSON.stringify(redact(diff) ?? null);
  await ctx.db.insert("auditLog", {
    actorUserId,
    operation,
    entityType,
    entityId,
    redactedDiff: text.length > 4000 ? text.slice(0, 4000) + "…" : text,
    occurredAt: Date.now(),
  });
}

export async function enqueueNotification(
  ctx: MutationCtx,
  n: { familyId?: Id<"families">; audience: "family" | "admin"; type: string; payload: unknown; dedupeKey: string },
) {
  const existing = await ctx.db
    .query("notifications")
    .withIndex("by_dedupeKey", (q) => q.eq("dedupeKey", n.dedupeKey))
    .first();
  if (existing) return existing._id;
  const enabled = process.env.NOTIFICATIONS_ENABLED === "true";
  return await ctx.db.insert("notifications", {
    familyId: n.familyId,
    audience: n.audience,
    type: n.type,
    payload: JSON.stringify(n.payload),
    status: enabled ? "queued" : "disabled",
    attempts: 0,
    dedupeKey: n.dedupeKey,
    createdAt: Date.now(),
  });
}
