// Owner: Megan. The volunteer home at "/portal" (mockups: Main and DHome).
//
// What this page will do:
// - Greet the volunteer and show one next step, their kit, the Adventure Map,
//   their newest badge and a streak nudge.
// Done when: it shows those for the real person.
//
// Prototype: the first name is real when signed in; the rest is sample data
// kept in the browser (src/lib/volunteer/store.ts).
import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/volunteer/ui";
import { getViewer } from "@/lib/volunteer/me";
import { HomeView } from "./_home";

export const metadata: Metadata = { title: "Portal home" };

export default function PortalHome() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  const { firstName } = await getViewer();
  return <HomeView firstName={firstName ?? "Maya"} />;
}
