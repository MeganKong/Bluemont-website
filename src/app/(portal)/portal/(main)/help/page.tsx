// Owner: Megan. Help & messages at "/portal/help" (mockups: Help).
//
// What this page will do:
// - Send a help message by topic, read replies and book a call.
// Done when: a message reaches the right officer.
//
// Empty for now: built in Phase 5.
import type { Metadata } from "next";
import { EmptyState, pageTitle } from "@/components/volunteer/ui";

export const metadata: Metadata = { title: "Help & messages" };

export default function HelpPage() {
  return (
    <>
      <h1 className={pageTitle}>Help & messages</h1>
      <EmptyState title="Still on the hook" text="This page is being made. It arrives in build phase 5." />
    </>
  );
}
