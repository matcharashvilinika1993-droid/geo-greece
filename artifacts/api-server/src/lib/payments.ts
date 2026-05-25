// Single source of truth for whether a real payment provider is wired up.
// When neither STRIPE_SECRET_KEY nor a configured escrow account is present,
// the platform is in TEST MODE — we must make this obvious in the UI and we
// must never silently mark an order as "paid".
export function getPaymentMode(): { testMode: boolean; provider: "stripe" | "none"; message: string } {
  const hasStripe = !!process.env.STRIPE_SECRET_KEY;
  if (hasStripe) {
    return { testMode: false, provider: "stripe", message: "Live payment provider connected." };
  }
  return {
    testMode: true,
    provider: "none",
    message: "TEST MODE — no live payment provider connected. Orders are placed for review only; no money moves.",
  };
}
