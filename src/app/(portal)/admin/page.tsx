// Owner: Megan. The officer and chapter lead dashboard at "/admin" (mockup:
// Officer).
//
// What this page will do:
// - Officers see every chapter; chapter leads see only theirs. Kits out, kit
//   requests, shelter requests, rewards to send, messages, community review.
// Done when: only officers and chapter leads can open it, with real data.
//
// Prototype: kits and rewards work with sample data kept in the browser.
// Shelter requests, messages and community review are not built yet.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, Skeleton, button } from "@/components/volunteer/ui";
import { canSeeAdmin } from "@/lib/volunteer/me";
import { Dashboard } from "./_dashboard";

export const metadata: Metadata = { title: "Admin" };

export default function AdminPage() {
  return (
    <Suspense fallback={<main className="p-6"><Skeleton /></main>}>
      <Admin />
    </Suspense>
  );
}

// The role is checked on the server before anything is sent.
async function Admin() {
  if (!(await canSeeAdmin())) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-5 py-10">
        <EmptyState title="This page is for officers" text="Everything you need is in your own portal.">
          <Link href="/portal" className={button("primary")}>
            Go to my portal
          </Link>
        </EmptyState>
      </main>
    );
  }
  return <Dashboard />;
}
