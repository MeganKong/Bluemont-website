// Owner: Megan (shared). A small copy of the Adventure Map for My Plushies: the
// same stops, pictures and locks, plus a peek at Master Makers.
import Link from "next/link";
import { mastersUnlocked, stopState, type State, type StopState } from "@/lib/volunteer/game";
import { firstPath, projects } from "@/lib/volunteer/projects";
import { ProjectPicture } from "./art";
import { Icon } from "./icons";
import { Card, button, focusRing, heading } from "./ui";

const words: Record<StopState, string> = { done: "✓ Done", current: "You are here", open: "Open", locked: "Locked" };
const looks: Record<StopState, string> = {
  done: "border-portal-line", open: "border-portal-line", locked: "border-dashed border-portal-dash",
  current: "border-2 border-portal-blue ring-4 ring-portal-blue-tint",
};

function Lock() {
  return (
    <span className="absolute inset-0 grid place-items-center">
      <span className="grid size-6 place-items-center rounded-full bg-portal-surface"><Icon name="lock" className="size-3.5" /></span>
    </span>
  );
}

export function MapTeaser({ state }: { state: State }) {
  const masters = projects.filter((p) => p.track === "master_makers");
  const open = mastersUnlocked(state);

  return (
    <Card aria-labelledby="teaser" data-tour="teaser">
      <h2 id="teaser" className={`${heading} text-lg`}>Your Adventure Map</h2>
      <ol className="grid gap-2 desk:grid-cols-5">
        {firstPath.map((project, i) => {
          const stop = stopState(state, project.slug);
          const inside = (
            <>
              <span aria-hidden="true" className="relative block shrink-0 desk:w-full">
                <ProjectPicture project={project} faded={stop === "locked"} className="size-14 rounded-xl! desk:h-20 desk:w-full" />
                {stop === "locked" && <Lock />}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className={`text-[10px] font-extrabold uppercase ${stop === "current" ? "text-portal-blue" : stop === "done" ? "text-portal-mint-ink" : "text-portal-muted"}`}>
                  {i === 0 ? "Warm-up" : `Stop ${i}`} · {words[stop]}
                </span>
                <span className={`${heading} text-sm ${stop === "locked" ? "text-portal-muted" : ""}`}>{project.title}</span>
              </span>
            </>
          );
          const box = `flex h-full items-center gap-3 rounded-2xl border p-2 desk:flex-col desk:items-start desk:gap-2 ${looks[stop]}`;
          return (
            <li key={project.slug}>
              {stop === "locked" ? <div className={box}>{inside}</div> : <Link href={`/portal/learn/${project.slug}`} className={`${box} ${focusRing}`}>{inside}</Link>}
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-portal-lavender p-3 text-portal-lavender-deep">
        <ul aria-label="Master Makers projects" className="flex gap-2">
          {masters.map((p) => (
            <li key={p.slug} className="relative">
              <ProjectPicture project={p} faded={!open} className="size-14 rounded-xl!" />
              {!open && <Lock />}
            </li>
          ))}
        </ul>
        <p className="flex-[1_1_180px] text-sm">
          <b>{open ? "Master Makers is open!" : "Coming up: Master Makers."}</b>{" "}
          {open ? "Bigger plushies are waiting for you." : "Finish all your First Friends to unlock bigger plushies."}
        </p>
      </div>
      <Link href="/portal/learn" className={button("secondary")}>See the whole map</Link>
    </Card>
  );
}
