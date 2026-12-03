// Owner: Megan. Rewards at "/portal/rewards" (mockup: Rewards).
//
// What this page will do:
// - Show level, weekly streak, badges and the rewards shop.
// Done when: points, badges and redemptions are real.
//
// Prototype: all kept in the browser.
import type { Metadata } from "next";
import { Rewards } from "./_rewards";

export const metadata: Metadata = { title: "Rewards" };

export default function RewardsPage() {
  return <Rewards />;
}
