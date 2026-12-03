// Owner: Megan. My Plushies at "/portal/plushies" (mockup: Plushies).
//
// What this page will do:
// - Show the current kit and its status, request the next kit, and list
//   donated plushies.
// Done when: a volunteer can request a kit and move it along.
//
// Prototype: kits are kept in the browser.
import type { Metadata } from "next";
import { Plushies } from "./_plushies";

export const metadata: Metadata = { title: "My Plushies" };

export default function PlushiesPage() {
  return <Plushies />;
}
