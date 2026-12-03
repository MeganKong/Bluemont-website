// Owner: Megan. Inbox at "/portal/inbox" (mockups: Inbox, DInbox).
//
// What this page will do:
// - List every notification, with filters; on desktop it also has the help panel.
// Done when: a volunteer sees real notifications and messages.
//
// Empty for now: built in Phase 5.
import type { Metadata } from "next";
import { EmptyState, pageTitle } from "@/components/volunteer/ui";

export const metadata: Metadata = { title: "Inbox" };

export default function InboxPage() {
  return (
    <>
      <h1 className={pageTitle}>Inbox</h1>
      <EmptyState title="Still on the hook" text="This page is being made. It arrives in build phase 5." />
    </>
  );
}
