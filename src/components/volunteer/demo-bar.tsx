"use client";
// Owner: Megan (shared). The "this is a prototype" strip. Delete it from a
// screen once that screen saves to the database.
import { useRouter } from "next/navigation";
import { startAsNew, startOver, useLive } from "@/lib/volunteer/store";
import { focusRing } from "./ui";

export function DemoBar() {
  const router = useRouter();
  const live = useLive();
  if (live) return null;
  const link = `min-h-8 cursor-pointer rounded px-1 font-extrabold text-portal-blue underline ${focusRing}`;
  return (
    <p className="flex flex-wrap items-center gap-x-2 rounded-xl border border-dashed border-portal-dash px-3 py-1 text-xs text-portal-muted">
      <span>Prototype with sample data. Clicks are saved only in this browser.</span>
      <button type="button" className={link} onClick={startOver}>
        Reset sample
      </button>
      <button type="button" className={link} onClick={() => { startAsNew(); router.push("/portal/welcome"); }}>
        Try as a new volunteer
      </button>
    </p>
  );
}
