export const DEPOSIT_PERCENT = 10;
export const MORNING_PAYMENT_LINK = "https://pages.greeninvoice.co.il/payments/links/637e1b1c-2de7-49e0-a6c9-603df24a646f";

export function splitPayment(totalAgorot: number) {
  const depositAgorot = Math.round(totalAgorot * DEPOSIT_PERCENT / 100);
  return { depositAgorot, balanceAgorot: totalAgorot - depositAgorot };
}
