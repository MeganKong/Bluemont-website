// Owner: Megan. Help at "/portal/help" (mockup: Help).
//
// What this page will do:
// - Send a help message by topic, read replies and book a call.
// Done when: a message reaches the right officer.
//
// Prototype: messages stay in the browser. Nothing is sent.
import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/volunteer/ui";
import { Help } from "./_help";

export const metadata: Metadata = { title: "Help & messages" };

export default function HelpPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Help />
    </Suspense>
  );
}
