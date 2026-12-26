import { fail } from "./errors";
import { parseDateLocal } from "./calendar";

export function text(value: string | undefined, field: string, max: number, required = false): string | undefined {
  if (value === undefined) {
    if (required) fail("VALIDATION", field);
    return undefined;
  }
  const t = value.trim();
  if (required && t.length === 0) fail("VALIDATION", field);
  if (t.length > max) fail("VALIDATION", field);
  // Strip control characters; rich text is never rendered as HTML.
  return t.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

export function count(value: number, field: string, max: number, min = 0): number {
  if (!Number.isInteger(value) || value < min || value > max) fail("VALIDATION", field);
  return value;
}

export function phone(value: string): string {
  const t = value.replace(/[\s-]/g, "");
  if (!/^\+?\d{9,15}$/.test(t)) fail("VALIDATION", "phone");
  return t;
}

export function dateLocal(value: string | undefined, field = "date"): string | undefined {
  if (value === undefined || value === "") return undefined;
  if (!parseDateLocal(value)) fail("VALIDATION", field);
  return value;
}

export function minuteOfDay(value: number | undefined, field = "time"): number | undefined {
  if (value === undefined) return undefined;
  if (!Number.isInteger(value) || value < 0 || value >= 24 * 60) fail("VALIDATION", field);
  return value;
}

export function safeUrl(value: string | undefined, field: string): string | undefined {
  if (value === undefined || value.trim() === "") return undefined;
  let u: URL;
  try {
    u = new URL(value.trim());
  } catch {
    fail("VALIDATION", field);
  }
  if (u.protocol !== "https:") fail("VALIDATION", field);
  return u.toString();
}

export function slug(value: string): string {
  const s = value.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(s)) fail("VALIDATION", "slug");
  return s;
}
