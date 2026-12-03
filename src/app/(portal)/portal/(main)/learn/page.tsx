// Owner: Megan. The Adventure Map at "/portal/learn" (mockups: Map, DMap).
//
// What this page will do:
// - Show the First Friends and Master Makers tracks, with stops that unlock
//   in order.
// Done when: a volunteer sees their real progress on the map.
//
// Prototype: progress is kept in the browser.
import type { Metadata } from "next";
import { LearnMap } from "./_map";

export const metadata: Metadata = { title: "Adventure Map" };

export default function LearnPage() {
  return <LearnMap />;
}
