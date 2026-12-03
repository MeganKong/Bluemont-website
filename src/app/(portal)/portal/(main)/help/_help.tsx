"use client";
// Owner: Megan.
import { DemoBar } from "@/components/volunteer/demo-bar";
import { Skeleton, pageTitle } from "@/components/volunteer/ui";
import { useDemo } from "@/lib/volunteer/store";
import { HelpPanel } from "../_help-panel";

export function Help() {
  const state = useDemo();
  if (!state) return <Skeleton />;
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <DemoBar />
      <h1 className={pageTitle}>Help &amp; messages</h1>
      <p className="text-sm text-portal-muted">Message the Bluemont team. We usually reply within a day.</p>
      <HelpPanel state={state} />
    </div>
  );
}
