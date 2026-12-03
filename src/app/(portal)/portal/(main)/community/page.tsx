// Owner: Megan. Community at "/portal/community" (mockups: Community, DCommunity).
//
// What this page will do:
// - Show the plushie wall, resources and questions.
// Done when: posts appear only after an officer approves them.
//
// Empty for now: built in Phase 6.
import type { Metadata } from "next";
import { EmptyState, pageTitle } from "@/components/volunteer/ui";

export const metadata: Metadata = { title: "Community" };

export default function CommunityPage() {
  return (
    <>
      <h1 className={pageTitle}>Community</h1>
      <EmptyState title="Still on the hook" text="This page is being made. It arrives in build phase 6." />
    </>
  );
}
