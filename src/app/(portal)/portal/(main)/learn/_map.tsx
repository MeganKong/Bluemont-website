"use client";
// Owner: Megan. The two tracks of the Adventure Map.
import Link from "next/link";
import { useState } from "react";
import { ProjectPicture } from "@/components/volunteer/art";
import { SegmentedControl } from "@/components/volunteer/choices";
import { DemoBar } from "@/components/volunteer/demo-bar";
import { Icon } from "@/components/volunteer/icons";
import { Button, Card, ProgressBar, Skeleton, button, focusRing, heading, pageTitle, textLink } from "@/components/volunteer/ui";
import { points } from "@/lib/volunteer/config";
import { balance, isFinished, mastersUnlocked, myKits, shortDate, stepsDone, stopState, type State, type StopState } from "@/lib/volunteer/game";
import { firstPath, projects, type Project } from "@/lib/volunteer/projects";
import { saveJoin } from "@/lib/volunteer/live-actions";
import { perform, useDemo, useLive } from "@/lib/volunteer/store";

export function LearnMap() {
  const state = useDemo();
  const [track, setTrack] = useState<"first" | "master">("first");
  if (!state) return <Skeleton />;

  const done = firstPath.filter((p) => isFinished(state, p.slug)).length;

  return (
    <>
      <DemoBar />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={pageTitle}>Adventure Map</h1>
        <Link href="/portal/rewards" className={`flex min-h-11 items-center rounded-full bg-portal-butter px-3.5 text-xs font-extrabold text-portal-butter-ink ${focusRing}`}>
          {balance(state)} pts · Rewards
        </Link>
      </div>
      <div data-tour="learn" className="desk:self-start">
        <SegmentedControl
          label="Track"
          value={track}
          onChange={setTrack}
          options={[{ value: "first", label: "First Friends" }, { value: "master", label: "Master Makers" }]}
        />
      </div>

      {track === "first" ? (
        <>
          <ol className="grid gap-4 desk:grid-cols-[repeat(auto-fill,minmax(230px,1fr))]">
            {firstPath.map((project, i) => (
              <Stop key={project.slug} state={state} project={project} number={i} />
            ))}
          </ol>
          <p className="flex flex-wrap justify-between gap-2 rounded-2xl bg-portal-butter px-4 py-3.5 text-sm text-portal-butter-ink">
            <span><b>Finish the warm-up and all 4 First Friends</b> to unlock the Master Makers track.</span>
            <b>{done} of {firstPath.length} done</b>
          </p>
        </>
      ) : (
        <Masters state={state} />
      )}

      <details className="rounded-2xl border border-portal-line bg-portal-surface px-4 py-3 text-sm">
        <summary className={`cursor-pointer font-extrabold ${focusRing}`}>Sources (videos and pictures)</summary>
        <ol className="mt-2 flex flex-col gap-1">
          {[...projects].sort((a, b) => a.source - b.source).map((p) => (
            <li key={p.slug}>
              [{p.source}] <a href={p.creditUrl} target="_blank" rel="noreferrer" className={textLink}>{p.designer}, {p.title}</a>
            </li>
          ))}
        </ol>
      </details>
    </>
  );
}

function Stop({ state, project, number }: { state: State; project: Project; number: number }) {
  const stop: StopState = stopState(state, project.slug);
  const done = stepsDone(state, project.slug);
  const donated = myKits(state).find((k) => k.slug === project.slug && k.status === "donated");
  const earnedHere = state.ledger.filter((e) => e.key.endsWith(project.slug) && /^(finish|donated)/.test(e.key)).reduce((sum, e) => sum + e.amount, 0);
  const label = `${number === 0 ? "Warm-up" : `Stop ${number}`} · ${{ done: "Done", current: "You are here", open: "Open", locked: "Locked" }[stop]}`;
  const look = {
    done: "border-portal-line bg-portal-surface",
    current: "border-2 border-portal-blue bg-portal-surface ring-4 ring-portal-blue-tint",
    open: "border-portal-line bg-portal-surface",
    locked: "border-dashed border-portal-dash bg-portal-surface",
  }[stop];

  return (
    <li className={`flex flex-col gap-2.5 rounded-[18px] border p-4 ${look}`}>
      <div className="flex items-center gap-3 desk:flex-col desk:items-start">
        <span className="relative block shrink-0 desk:w-full">
          <ProjectPicture project={project} faded={stop === "locked"} className="size-20 desk:h-32 desk:w-full" />
          {stop === "locked" && (
            <span className="absolute inset-0 grid place-items-center">
              <span className="grid size-9 place-items-center rounded-full bg-portal-surface"><Icon name="lock" /></span>
            </span>
          )}
        </span>
        <div className="flex min-w-0 flex-col">
          <p className={`text-xs font-extrabold uppercase ${stop === "done" ? "text-portal-mint-ink" : stop === "current" ? "text-portal-blue" : "text-portal-muted"}`}>
            {stop === "done" && "✓ "}{label}
          </p>
          <h2 className={`${heading} text-lg ${stop === "locked" ? "text-portal-muted" : ""}`}>{project.title}</h2>
          <p className="text-[13px] text-portal-muted">
            {stop === "done" ? `${donated?.dates.donated ? `Donated ${shortDate(donated.dates.donated)}` : "Finished"} · +${earnedHere} pts`
              : stop === "locked" ? `Finish ${firstPath[number - 1]?.title} to unlock`
                : `Teaches ${project.teaches.toLowerCase()}`}
          </p>
        </div>
      </div>
      {stop === "current" && (
        <>
          <ProgressBar value={(done / project.steps.length) * 100} label={`${project.title} progress`} />
          <Link href={`/portal/learn/${project.slug}`} data-tour="open-project" className={button("primary")}>
            {done ? "Continue" : "Start"}: step {done + 1} of {project.steps.length}
          </Link>
        </>
      )}
      {(stop === "done" || stop === "open") && (
        <Link href={`/portal/learn/${project.slug}`} className={button("secondary")}>
          {stop === "done" ? "Watch again" : "Open"}
        </Link>
      )}
    </li>
  );
}

function Masters({ state }: { state: State }) {
  const open = mastersUnlocked(state);
  const live = useLive();
  const challenge = live ? live.challenges[0] : { id: "", title: "Winter Friends challenge", description: "Make any snowy animal by Dec 31.", joined: state.joinedChallenge };
  const joined = !!challenge?.joined;
  const tile = "flex flex-col gap-2 rounded-[18px] border border-portal-line bg-portal-surface p-3.5";

  return (
    <>
      {!open && (
        <Card className="flex-row! items-center border-dashed!">
          <Icon name="lock" />
          <p className="text-sm">Finish all First Friends to unlock Master Makers. Here&apos;s a peek.</p>
        </Card>
      )}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-portal-pink p-4 text-portal-pink-ink desk:p-5">
        <div>
          <p className="text-xs font-extrabold uppercase">Monthly theme · {points.themeChallenge} pts</p>
          <h2 className={`${heading} text-xl desk:text-2xl`}>{challenge?.title ?? "No challenge right now"}</h2>
          <p className="text-sm">{challenge?.description ?? "Check back soon for the next one."}</p>
        </div>
        {challenge && (
          <Button disabled={!open || joined} onClick={() => perform((s) => ({ ...s, joinedChallenge: true }), () => saveJoin(challenge.id))} className="bg-portal-pink-ink!">
            {joined ? "Joined!" : "Join challenge"}
          </Button>
        )}
      </section>
      <ul className="grid grid-cols-2 gap-3 desk:grid-cols-4">
        {projects.filter((p) => p.track === "master_makers").map((p) => (
          <li key={p.slug} className={tile}>
            <ProjectPicture project={p} faded={!open} className="h-20 w-full desk:h-28" />
            <h3 className={`${heading} text-base`}>{p.title}</h3>
            <p className="text-xs text-portal-muted">{p.teaches} · {p.hours}</p>
            {open ? <Link href={`/portal/learn/${p.slug}`} className={`${textLink} py-2 text-sm`}>Start project</Link> : <p className="py-2 text-sm text-portal-muted">Locked</p>}
          </li>
        ))}
        <li className={tile}>
          <span className="h-20 rounded-xl bg-portal-lavender desk:h-28" />
          <h3 className={`${heading} text-base`}>Design your own</h3>
          <p className="text-xs text-portal-muted">The best ones join the map</p>
          <Link href="/portal/help" className={`${textLink} py-2 text-sm`}>Submit an idea</Link>
        </li>
        <li className={tile}>
          <span className="h-20 rounded-xl bg-portal-blue-tint desk:h-28" />
          <h3 className={`${heading} text-base`}>Mentor a beginner</h3>
          <p className="text-xs text-portal-muted">+{points.mentor} pts for each first finish</p>
          <Link href="/portal/help" className={`${textLink} py-2 text-sm`}>Find someone</Link>
        </li>
      </ul>
    </>
  );
}
