"use client";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";

/**
 * מקור אחד למחיר ולתכולה של החבילות: השאילתה offers.get בשרת (מה שהמנהל שמר באזור הניהול,
 * ואם לא שמר, הצעות המחיר שב־convex/data/packages.json). כל התצוגות קוראות מכאן.
 */
export function useOffers() {
  return useQuery(api.offers.get);
}
export type Offers = NonNullable<ReturnType<typeof useOffers>>;
export type Pkg = Offers["packages"][number];

export const BUDGET_OPTIONS: { id: string; label: string }[] = [
  { id: "25-40", label: "25,000 עד 40,000 ₪" },
  { id: "40-60", label: "40,000 עד 60,000 ₪" },
  { id: "60-100", label: "60,000 עד 100,000 ₪" },
  { id: "100+", label: "מעל 100,000 ₪" },
  { id: "undecided", label: "עדיין מגבשים תקציב" },
];
export const budgetLabel = (id: string | null) => BUDGET_OPTIONS.find((b) => b.id === id)?.label ?? "";
