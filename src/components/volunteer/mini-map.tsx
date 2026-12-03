// Owner: Megan (shared). The small Adventure Map, shown on Home and My Plushies.
// Each stop opens its project once it's unlocked.
import Link from "next/link";
import { stopState, type State } from "@/lib/volunteer/game";
import { firstPath } from "@/lib/volunteer/projects";
import { Icon } from "./icons";
import { Card, focusRing, heading, textLink } from "./ui";

export function MiniMap({ state }: { state: State }) {
  return (
    <Card aria-labelledby="map">
      <div className="flex items-center justify-between gap-3">
        <h2 id="map" className={`${heading} text-lg`}>Your Adventure Map</h2>
        <Link href="/portal/learn" className={`${textLink} flex min-h-11 items-center text-sm`}>Open map</Link>
      </div>
      <ol className="flex">
        {firstPath.map((p, i) => {
          const stop = stopState(state, p.slug);
          return (
            <li key={p.slug} className="relative flex flex-1 flex-col items-center gap-1.5">
              {i > 0 && <span aria-hidden="true" className="absolute top-5.5 right-1/2 h-0.5 w-full bg-portal-line" />}
              <Dot href={stop === "locked" ? null : `/portal/learn/${p.slug}`} label={`${p.title} (${stop})`} className={`relative z-10 grid size-11 place-items-center rounded-full font-extrabold ${
                stop === "done" ? "bg-portal-mint text-portal-mint-ink"
                  : stop === "current" ? "bg-portal-blue text-portal-surface ring-4 ring-portal-blue-tint"
                    : "bg-portal-sand text-portal-muted"}`}>
                {stop === "done" ? <Icon name="check" /> : stop === "locked" ? <Icon name="lock" /> : i}
              </Dot>
              <span className="text-[11px] font-bold">
                {p.title.split(" ").pop()}
              </span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

function Dot({ href, label, className, children }: { href: string | null; label: string; className: string; children: React.ReactNode }) {
  if (!href) return <span className={className}><span className="sr-only">{label}</span><span aria-hidden="true">{children}</span></span>;
  return <Link href={href} aria-label={label} className={`${className} ${focusRing}`}>{children}</Link>;
}
