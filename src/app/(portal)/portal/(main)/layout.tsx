// Owner: Megan (shared). The frame around every main portal screen: sidebar on
// desktop, bottom tabs and "Need help?" on phones, and the age check.
import { Suspense } from "react";
import { AgeGate } from "@/components/volunteer/age-gate";
import { BottomTabs, Sidebar } from "@/components/volunteer/nav";
import { Tour } from "@/components/volunteer/tour";
import { Skeleton } from "@/components/volunteer/ui";

export default function MainPortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 items-start">
      <Suspense fallback={<div className="hidden w-62 shrink-0 desk:block" />}>
        <Sidebar />
      </Suspense>
      <main className="mx-auto flex w-full max-w-[1080px] min-w-0 flex-col gap-4 px-5 pt-5 pb-40 desk:gap-5 desk:px-8 desk:pt-7 desk:pb-10">
        <Suspense fallback={<Skeleton />}>
          <AgeGate>
            {children}
            <Tour />
          </AgeGate>
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <BottomTabs />
      </Suspense>
    </div>
  );
}
