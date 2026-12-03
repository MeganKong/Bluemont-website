// Owner: Megan. The Inbox at "/portal/inbox" (mockups: Inbox, DInbox).
//
// What this page will do:
// - List every notification, with filters; on desktop it also has the help
//   panel.
// Done when: a volunteer sees real notifications and messages.
//
// Prototype: kept in the browser. No emails or texts are sent.
import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/volunteer/ui";
import { Inbox } from "./_inbox";

export const metadata: Metadata = { title: "Inbox" };

export default function InboxPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Inbox />
    </Suspense>
  );
}
