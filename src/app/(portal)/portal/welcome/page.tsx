// Owner: Megan. The welcome quiz at "/portal/welcome" (mockup: DQuiz).
//
// What this page will do:
// - Ask four questions, one per screen, and suggest a first project.
// Done when: the skill level is saved and quiz points are given once.
//
// Prototype: the result is kept in the browser.
import type { Metadata } from "next";
import { Suspense } from "react";
import { AgeGate } from "@/components/volunteer/age-gate";
import { Skeleton, heading } from "@/components/volunteer/ui";
import { Quiz } from "./_quiz";

export const metadata: Metadata = { title: "Welcome" };

export default function WelcomePage() {
  return (
    <main className="mx-auto flex w-full max-w-[640px] flex-col gap-5 px-4 py-8">
      <p className={`${heading} text-center text-[22px] text-portal-blue`}>Bluemont</p>
      <Suspense fallback={<Skeleton />}>
        <AgeGate>
          <Quiz />
        </AgeGate>
      </Suspense>
    </main>
  );
}
