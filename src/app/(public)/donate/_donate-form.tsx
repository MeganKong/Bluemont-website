"use client";
// Owner: Megan. The donation form (mockup: Donate), in the public site's look.
import Link from "next/link";
import { useState, useTransition } from "react";
import { Message } from "@/components/work/message";
import { buttonHoney, buttonOutline, field, headingSmall, input, label, moreLink, section, wrap } from "../_styles";
import { createDonationCheckout, type CheckoutResult } from "./actions";

const presets = [10, 25, 50, 100];

const choice = (on: boolean) =>
  `min-h-12 cursor-pointer rounded-xl border-[1.5px] px-3 font-bold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue ${
    on ? "border-navy bg-gold" : "border-line bg-card"
  }`;

export function DonateForm() {
  const [frequency, setFrequency] = useState<"once" | "monthly">("once");
  const [amount, setAmount] = useState<number | "other">(25);
  const [other, setOther] = useState("");
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [sending, start] = useTransition();
  const dollars = amount === "other" ? Number(other) : amount;
  const done = result && "testMode" in result;

  return (
    <section className={`${wrap} ${section} grid items-start gap-12 lg:grid-cols-2`}>
      <div className="flex flex-col gap-4">
        <h2 className={headingSmall}>Give a kid a handmade friend</h2>
        <p className="text-ink">
          Your gift buys yarn, eyes and stuffing for volunteer kits. Volunteers turn each kit into a plushie for a child in a
          shelter or hospital.
        </p>
        <div className="flex flex-col gap-2 rounded-3xl border border-rule bg-card p-6">
          <p className="flex flex-wrap justify-between gap-2 font-bold">
            <span>Holiday drive</span>
            <span className="text-muted">[$ raised] of [$ goal]</span>
          </p>
          <div aria-hidden="true" className="h-3 rounded-full bg-sand">
            <div className="h-3 w-[45%] rounded-full bg-pink" />
          </div>
          <p className="text-sm text-muted">[$ amount] covers one plushie kit.</p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-4 rounded-3xl border border-rule bg-card p-6 sm:p-9">
        <p className="rounded-xl border-2 border-dashed border-navy bg-gold-pale px-4 py-2 text-center font-extrabold">
          TEST MODE: no money is taken
        </p>
        {done ? (
          <div role="status" className="flex flex-col items-center gap-3 text-center">
            <h3 className={headingSmall}>Thank you!</h3>
            <p className="text-ink">
              This was a test of a ${result.amountCents / 100} {result.frequency === "monthly" ? "monthly gift" : "gift"}. Nothing
              was charged and no receipt was sent.
            </p>
            <Link href="/faq#contact" className={moreLink}>
              To give for real today, contact us →
            </Link>
            <button type="button" className={buttonOutline} onClick={() => setResult(null)}>
              Back to the form
            </button>
          </div>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              start(async () => {
                try {
                  setResult(
                    await createDonationCheckout(Math.round(dollars * 100), frequency, String(data.get("name")), String(data.get("email"))),
                  );
                } catch {
                  setResult({ error: "Couldn't start checkout. Try again." });
                }
              });
            }}
          >
            <div role="group" aria-label="How often" className="grid grid-cols-2 gap-2">
              {(["once", "monthly"] as const).map((value) => (
                <button key={value} type="button" aria-pressed={frequency === value} onClick={() => setFrequency(value)} className={choice(frequency === value)}>
                  {value === "once" ? "One time" : "Monthly"}
                </button>
              ))}
            </div>
            <div role="group" aria-label="Amount" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {[...presets, "other" as const].map((value) => (
                <button key={value} type="button" aria-pressed={amount === value} onClick={() => setAmount(value)} className={choice(amount === value)}>
                  {value === "other" ? "Other" : `$${value}`}
                </button>
              ))}
            </div>
            {amount === "other" && (
              <div className={field}>
                <label htmlFor="d-other" className={label}>Amount in dollars</label>
                <input id="d-other" type="number" min={1} max={25000} step="0.01" inputMode="decimal" required value={other} onChange={(e) => setOther(e.target.value)} className={input} />
              </div>
            )}
            <div className={field}>
              <label htmlFor="d-name" className={label}>Name (optional)</label>
              <input id="d-name" name="name" maxLength={100} autoComplete="name" placeholder="Shown as Anonymous if blank" className={input} />
            </div>
            <div className={field}>
              <label htmlFor="d-email" className={label}>Email for your receipt</label>
              <input id="d-email" name="email" type="email" required maxLength={200} autoComplete="email" className={input} />
            </div>
            {result && "error" in result && <Message kind="error">{result.error}</Message>}
            <button type="submit" disabled={sending || !(dollars >= 1)} className={`${buttonHoney} disabled:cursor-not-allowed disabled:opacity-60`}>
              {dollars >= 1 ? `Donate $${dollars}${frequency === "monthly" ? " a month" : ""}` : "Choose an amount"}
            </button>
            <p className="text-center text-sm text-muted">
              Secure checkout through [payment provider]. Money goes straight to our Relay account. Bluemont Children Foundation
              is a 501(c)(3) nonprofit.
            </p>
          </form>
        )}
      </div>
    </section>
  );
}
