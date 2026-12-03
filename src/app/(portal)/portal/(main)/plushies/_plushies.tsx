"use client";
// Owner: Megan. Kit tracker, next kit and donated plushies.
import Link from "next/link";
import { useState } from "react";
import { ProjectPicture } from "@/components/volunteer/art";
import { DemoBar } from "@/components/volunteer/demo-bar";
import { MiniMap } from "@/components/volunteer/mini-map";
import { Button, Card, Chip, Skeleton, StatusPill, StepTimeline, button, focusRing, heading, pageTitle, textLink } from "@/components/volunteer/ui";
import { points } from "@/lib/volunteer/config";
import {
  advanceMyKit, canExtend, canRequest, deliveryName, extendKit, hasRoom, haveKit, isFinished, kitStatuses, kitsICanAdd, myKits, nextKitProject, requestKit, shortDate,
  statusName, stepsDone, volunteerNext, type Delivery, type Kit, type State,
} from "@/lib/volunteer/game";
import { projectBySlug } from "@/lib/volunteer/projects";
import { saveHaveKit, saveKitAdvance, saveKitExtend, saveKitRequest } from "@/lib/volunteer/live-actions";
import { perform, useDemo } from "@/lib/volunteer/store";

export function Plushies() {
  const state = useDemo();
  const [choice, setChoice] = useState<Delivery | null>(null);
  if (!state) return <Skeleton />;

  const open = myKits(state).filter((k) => k.status !== "donated");
  const donated = myKits(state).filter((k) => k.status === "donated");
  const next = nextKitProject(state);
  const delivery = choice ?? state.delivery;
  const waiting = myKits(state).find((k) => k.status === "requested");

  return (
    <>
      <DemoBar />
      <h1 className={pageTitle}>My Plushies</h1>
      <MiniMap state={state} />
      <div className="grid gap-4 desk:grid-cols-2 desk:items-start desk:gap-5">
        <div className="flex flex-col gap-4">
          {open.length === 0 && (
            <Card><p className="text-portal-muted">No kit right now. Request one to start your next plushie.</p></Card>
          )}
          {open.map((kit) => <KitTracker key={kit.id} state={state} kit={kit} />)}
        </div>
        <div className="flex flex-col gap-4">
          <Card aria-labelledby="next-kit">
            <h2 id="next-kit" className={`${heading} text-lg`}>Get your next kit</h2>
            {waiting ? (
              <p className="text-sm">
                <b>Requested: {projectBySlug(waiting.slug)?.title}</b> · {deliveryName[waiting.delivery]}
              </p>
            ) : next ? (
              <>
                <p className="text-sm text-portal-muted">Next up: {next.title}. How should we get it to you?</p>
                <div role="group" aria-label="Delivery" className="flex flex-wrap gap-1.5">
                  {(Object.keys(deliveryName) as Delivery[]).map((d) => (
                    <Chip key={d} selected={d === delivery} onClick={() => setChoice(d)}>{deliveryName[d]}</Chip>
                  ))}
                </div>
                <Button look="secondary" className="border-portal-blue! text-portal-blue!" disabled={!canRequest(state)} onClick={() => perform((s) => requestKit(s, delivery), () => saveKitRequest(delivery))}>
                  Request {next.title} kit
                </Button>
              </>
            ) : (
              <p className="text-sm text-portal-muted">You have a kit for every project that&apos;s unlocked. Wow!</p>
            )}
            <p className="text-xs text-portal-faint">One kit at a time (two from Maker level). A request is packed once your current plushie is finished.</p>
          </Card>

          <HaveKit state={state} />

          <section aria-labelledby="donated" className="flex flex-col gap-2">
            <h2 id="donated" className={`${heading} text-lg`}>Donated</h2>
            {donated.length === 0 && <p className="text-sm text-portal-muted">Your first donated plushie will show up here.</p>}
            {donated.map((kit) => {
              const project = projectBySlug(kit.slug)!;
              const got = state.ledger.filter((e) => e.key === `finish:${kit.slug}` || e.key === `donated:${kit.id}`).reduce((sum, e) => sum + e.amount, 0);
              return (
                <Card key={kit.id} className="flex-row! items-center">
                  <ProjectPicture project={project} className="size-14" />
                  <div className="flex-1">
                    <p className="text-sm font-extrabold">{project.plushie} the {project.title}</p>
                    <p className="text-xs text-portal-muted">Went to a family shelter · {kit.dates.donated && shortDate(kit.dates.donated)}</p>
                  </div>
                  <span className="text-xs font-extrabold text-portal-mint-ink">+{got}</span>
                </Card>
              );
            })}
          </section>
        </div>
      </div>
    </>
  );
}

// For volunteers who got a kit before, or in person.
function HaveKit({ state }: { state: State }) {
  const [slug, setSlug] = useState("");
  const [saving, setSaving] = useState(false);
  const choices = kitsICanAdd(state);
  // A kit already packed for them doesn't take up a second space.
  const packed = myKits(state).some((k) => k.slug === slug && k.status === "packed");
  const full = !hasRoom(state) && !packed;
  if (choices.length === 0) return null;

  return (
    <Card aria-labelledby="have-kit">
      <h2 id="have-kit" className={`${heading} text-lg`}>Already have a kit?</h2>
      <p className="text-sm text-portal-muted">If you got one before, add it here and start making.</p>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Which kit do you have?
        <select value={slug} onChange={(e) => setSlug(e.target.value)} className={`min-h-12 w-full rounded-xl border-[1.5px] border-portal-line bg-portal-surface px-3 text-base ${focusRing}`}>
          <option value="">Choose a project</option>
          {choices.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}
        </select>
      </label>
      <Button
        disabled={saving || !slug || full}
        onClick={async () => {
          setSaving(true);
          if (await perform((s) => haveKit(s, slug), () => saveHaveKit(slug))) setSlug("");
          setSaving(false);
        }}
      >
        I already have this kit
      </Button>
      {full && <p className="text-xs text-portal-muted">Finish the kit you have first. From Maker level you can have two.</p>}
    </Card>
  );
}

function KitTracker({ state, kit }: { state: State; kit: Kit }) {
  const project = projectBySlug(kit.slug)!;
  const to = volunteerNext(kit);
  const needsSteps = to === "finished" && !isFinished(state, kit.slug);
  const notes: Partial<Record<Kit["status"], string>> = {
    in_progress: `Step ${Math.min(stepsDone(state, kit.slug) + 1, project.steps.length)} of ${project.steps.length}`,
    finished: kit.photo ? "Photo added" : undefined,
    dropped_off: "Ready for its new home",
    donated: `A kid gets ${project.plushie}!`,
  };
  const waitingFor = { requested: "An officer packs it next.", packed: "An officer marks it received when you get it.", dropped_off: `An officer marks it donated (+${points.donated} pts).` };

  return (
    <Card aria-label={`${project.title} kit`}>
      <ProjectPicture project={project} className="h-36 w-full" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold text-portal-blue uppercase">{kit.status === "requested" ? "Next kit" : "Current kit"}</p>
          <h2 className={`${heading} text-xl`}>{project.plushie} the {project.title}</h2>
          <p className="text-[13px] text-portal-muted">{kit.due ? `Due ${shortDate(kit.due)} · ` : ""}{deliveryName[kit.delivery]}</p>
        </div>
        <StatusPill tone="butter">{statusName[kit.status]}</StatusPill>
      </div>
      <StepTimeline
        current={kitStatuses.indexOf(kit.status)}
        stages={kitStatuses.map((s) => ({ name: statusName[s], note: [kit.dates[s] && shortDate(kit.dates[s]!), notes[s]].filter(Boolean).join(" · ") }))}
      />
      {to ? (
        <Button disabled={needsSteps} onClick={() => perform((s) => advanceMyKit(s, kit.id), () => saveKitAdvance(kit.id, kit.status))}>Mark as {statusName[to].toLowerCase()}</Button>
      ) : (
        <p className="text-sm text-portal-muted">{waitingFor[kit.status as keyof typeof waitingFor]}</p>
      )}
      {needsSteps && <Link href={`/portal/learn/${kit.slug}`} className={`${textLink} text-sm`}>Finish all the steps first ›</Link>}
      {(canExtend(kit) || kit.extended) && (
        <Button look="secondary" disabled={kit.extended} onClick={() => perform((s) => extendKit(s, kit.id), () => saveKitExtend(kit.id))}>
          {kit.extended ? `Extended to ${shortDate(kit.due!)}` : "Need more time?"}
        </Button>
      )}
      <Link href={`/portal/learn/${kit.slug}`} className={button("ghost")}>Open the project</Link>
    </Card>
  );
}
