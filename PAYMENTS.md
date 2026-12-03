# Connecting donations

**Owner:** Adhya (CFO) picks the provider. Money must land in the Relay account.

## Today: test mode
- The form on `/donate` shows on your computer with a **TEST MODE** banner.
- The live site keeps the old "Donate now" button until `PAYMENT_PROVIDER` is
  set, so nobody thinks they paid when they didn't.
- Nothing is charged, saved or emailed.

## To plug in a provider
1. Choose one that pays out to Relay and handles monthly gifts and receipts.
2. In `src/app/(public)/donate/actions.ts`, at the `TODO`, create the
   provider's hosted checkout page and send the donor there. Never collect card
   numbers on our site.
3. Add a webhook at `src/app/api/donations/webhook/route.ts` that:
   - checks the provider's signature (reject anything unsigned),
   - writes one row to `donations` with the secret key, using `provider_ref` so
     the same payment is never counted twice (add a unique index on it first),
   - adds the amount to the active fundraiser's `raised_cents`.
4. Replace the `[$ raised]`, `[$ goal]` and `[$ amount]` placeholders on the form
   with the fundraiser from the database and the confirmed kit cost (Iris).
5. Put keys in Vercel's settings, never in the code. Set `PAYMENT_PROVIDER` last.
6. Test with the provider's test cards before going live, and get Megan's OK.
