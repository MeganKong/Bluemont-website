"use server";
// Owner: Megan. The donation checkout. A STUB: no card is ever charged.
// To connect a real provider, follow PAYMENTS.md.

export type CheckoutResult = { error: string } | { testMode: true; amountCents: number; frequency: "once" | "monthly" };

export async function createDonationCheckout(
  amountCents: number,
  frequency: "once" | "monthly",
  name: string,
  email: string,
): Promise<CheckoutResult> {
  if (!Number.isInteger(amountCents) || amountCents < 100 || amountCents > 2_500_000) {
    return { error: "Please choose an amount from $1 to $25,000." };
  }
  if (frequency !== "once" && frequency !== "monthly") return { error: "Please choose one time or monthly." };
  if (String(name).length > 100) return { error: "Please keep your name under 100 characters." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email)) || String(email).length > 200) {
    return { error: "Please enter an email for your receipt." };
  }

  // TODO (Adhya): create the provider's checkout here and send the donor to it.
  if (process.env.PAYMENT_PROVIDER) {
    return { error: "Online checkout isn't connected yet. Please use the contact form." };
  }
  // Test mode: nothing is saved, charged or emailed.
  return { testMode: true, amountCents, frequency };
}
