import { ConvexError } from "convex/values";

export type ErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION"
  | "REVISION_CONFLICT"
  | "PRICE_CHANGED"
  | "AVAILABILITY_CHANGED"
  | "QUOTE_REQUIRED"
  | "PAYMENT_PENDING"
  | "PROVIDER_UNAVAILABLE"
  | "CHECKOUT_DISABLED"
  | "RATE_LIMITED"
  | "MIN_TWO_MUSICIANS"
  | "MIN_30_PORTIONS"
  | "RESTAURANT_NOT_CHECKOUT_ITEM"
  | "ADDON_REQUIRES_BASE"
  | "EXCLUSIVE_OPTION"
  | "DATE_REQUIRED";

/** Structured, stack-free error. The UI maps `code` to Hebrew copy. */
export function fail(code: ErrorCode, detail?: string): never {
  throw new ConvexError({ code, detail: detail ?? null });
}
