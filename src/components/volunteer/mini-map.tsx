// Owner: Megan (shared). A miniature of the Adventure Map, shown on Home and My
// Plushies: a small picture for each stop, with a lock until it's unlocked.
import Link from "next/link";
import { stopState, type State, type StopState } from "@/lib/volunteer/game";
import { firstPath, type Project } from "@/lib/volunteer/projects";
import { ProjectPicture } from "./art";
import { Icon } from "./icons";
import { Card, focusRing, heading, textLink } from "./ui";

const words: Record<StopState, string> = { done: "Done", current: "Here", open: "Open", locked: "Locked" };

export function MiniMap({ state }: { state: State }) {
  return (
    <Card aria-labelledby="map">
      <div className="flex items-center justify-between gap-3">
        <h2 id="map" className={`${heading} text-lg`}>Your Adventure Map</h2>
        <Link href="/portal/learn" className={`${textLink} flex min-h-11 items-center text-sm`}>Open map</Link>
      </div>
      {/* Three across on a phone so the pictures stay big enough to see. */}
      <ol className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
        {firstPath.map((project) => (
          <li key={project.slug}>
            <Stop project={project} stop={stopState(state, project.slug)} />
          </li>
        ))}
      </ol>
    </Card>
  );
}

function Stop({ project, stop }: { project: Project; stop: StopState }) {
  const locked = stop === "locked";
  const inside = (
    <>
      <span aria-hidden="true" className="relative block">
        <ProjectPicture project={project} faded={locked} className="aspect-square w-full rounded-xl!" />
        {locked && (
          <span className="absolute inset-0 grid place-items-center">
            <span className="grid size-8 place-items-center rounded-full bg-portal-surface"><Icon name="lock" className="size-4" /></span>
          </span>
        )}
        {stop === "done" && (
          <span className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-portal-mint text-portal-mint-ink"><Icon name="check" className="size-3.5" /></span>
        )}
      </span>
      <span className="text-xs leading-tight font-extrabold">{project.title}</span>
      <span className={`text-[11px] font-bold ${stop === "current" ? "text-portal-blue" : stop === "done" ? "text-portal-mint-ink" : "text-portal-muted"}`}>{words[stop]}</span>
    </>
  );
  const box = `flex h-full flex-col gap-1 rounded-2xl border p-1.5 text-center ${
    stop === "current" ? "border-2 border-portal-blue ring-4 ring-portal-blue-tint" : locked ? "border-dashed border-portal-dash" : "border-portal-line"}`;
  return locked ? <div className={box}>{inside}</div> : <Link href={`/portal/learn/${project.slug}`} className={`${box} ${focusRing}`}>{inside}</Link>;
}
