import type { QueryCtx, MutationCtx } from "../_generated/server";

export type LeadTimeMode = "calendarDays7" | "hours168";

export type BusinessSettings = {
  checkoutEnabled: boolean;
  leadTimeMode: LeadTimeMode | null;
  holdMinutes: number | null;
  ezratIsraelOpenMinute: number | null;
  fridayCloseMinute: number | null;
  ceremonyDurationMinutes: number | null;
  blackoutDates: string[];
  approvedCentralCities: string[];
  monthCancellationDefinition: string | null;
  forceMajeureDefinition: string | null;
  policyApproved: boolean;
  contactPhone: string | null;
  contactEmail: string | null;
  businessLegalName: string | null;
  officialLogoAssetId: string | null;
};

/** Mirrors data/business-settings-template.json: unknown business decisions stay null. */
export const DEFAULT_SETTINGS: BusinessSettings = {
  checkoutEnabled: false,
  leadTimeMode: null,
  holdMinutes: null,
  ezratIsraelOpenMinute: null,
  fridayCloseMinute: null,
  ceremonyDurationMinutes: null,
  blackoutDates: [],
  approvedCentralCities: [],
  monthCancellationDefinition: null,
  forceMajeureDefinition: null,
  policyApproved: false,
  contactPhone: null,
  contactEmail: null,
  businessLegalName: null,
  officialLogoAssetId: null,
};

/**
 * Values used ONLY in sandbox mode so the flow can be demonstrated end to end.
 * They are not business policy, are never persisted as settings and are shown
 * in the UI with a "sandbox" label.
 */
export const SANDBOX_DEMO_VALUES = {
  leadTimeMode: "calendarDays7" as LeadTimeMode,
  holdMinutes: 15,
  ezratIsraelOpenMinute: 8 * 60,
  ceremonyDurationMinutes: 60,
};

export type PaymentMode = "sandbox" | "live";
export function paymentMode(): PaymentMode {
  return process.env.PAYMENT_MODE === "live" ? "live" : "sandbox";
}

export async function readSettings(ctx: QueryCtx | MutationCtx): Promise<BusinessSettings> {
  const row = await ctx.db
    .query("settings")
    .withIndex("by_key", (q) => q.eq("key", "business"))
    .first();
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<BusinessSettings>) ?? {}) };
}

export type EffectiveRules = {
  mode: PaymentMode;
  leadTimeMode: LeadTimeMode | null;
  holdMinutes: number | null;
  ezratIsraelOpenMinute: number | null;
  fridayCloseMinute: number | null;
  ceremonyDurationMinutes: number | null;
  blackoutDates: string[];
  approvedCentralCities: string[];
  /** Which values come from sandbox demo defaults rather than approved settings. */
  demoFields: string[];
  checkoutOpen: boolean;
  checkoutClosedReasons: string[];
};

export function effectiveRules(s: BusinessSettings, mode: PaymentMode = paymentMode()): EffectiveRules {
  const demoFields: string[] = [];
  const pick = <K extends keyof typeof SANDBOX_DEMO_VALUES>(key: K, value: (typeof SANDBOX_DEMO_VALUES)[K] | null) => {
    if (value !== null) return value;
    if (mode === "sandbox") {
      demoFields.push(key);
      return SANDBOX_DEMO_VALUES[key];
    }
    return null;
  };
  const leadTimeMode = pick("leadTimeMode", s.leadTimeMode);
  const holdMinutes = pick("holdMinutes", s.holdMinutes);
  const ezratIsraelOpenMinute = pick("ezratIsraelOpenMinute", s.ezratIsraelOpenMinute);
  const ceremonyDurationMinutes = pick("ceremonyDurationMinutes", s.ceremonyDurationMinutes);

  const reasons: string[] = [];
  if (mode === "live") {
    if (!s.checkoutEnabled) reasons.push("CHECKOUT_SWITCH_OFF");
    if (!s.policyApproved) reasons.push("POLICY_NOT_APPROVED");
    if (s.leadTimeMode === null) reasons.push("LEAD_TIME_UNDECIDED");
    if (s.holdMinutes === null) reasons.push("HOLD_MINUTES_UNDECIDED");
    if (s.ceremonyDurationMinutes === null) reasons.push("CEREMONY_DURATION_UNDECIDED");
    if (!process.env.PAYMENT_PROVIDER_SECRET || !process.env.PAYMENT_PROVIDER_BASE_URL) reasons.push("PROVIDER_NOT_CONFIGURED");
  }
  return {
    mode,
    leadTimeMode,
    holdMinutes,
    ezratIsraelOpenMinute,
    fridayCloseMinute: s.fridayCloseMinute,
    ceremonyDurationMinutes,
    blackoutDates: s.blackoutDates,
    approvedCentralCities: s.approvedCentralCities,
    demoFields,
    checkoutOpen: reasons.length === 0,
    checkoutClosedReasons: reasons,
  };
}
