// Owner: Megan. Community at "/portal/community" (mockups: Community,
// DCommunity).
//
// What this page will do:
// - Show the plushie wall, resources and questions.
// Done when: posts appear only after an officer approves them.
//
// Prototype: posts and photos stay in this browser.
import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/volunteer/ui";
import { Community } from "./_community";

export const metadata: Metadata = { title: "Community" };

export default function CommunityPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Community />
    </Suspense>
  );
}
