"use client";
// Owner: Megan. What Home shows. It runs in the browser because the prototype
// keeps its data there.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ProjectPicture } from "@/components/volunteer/art";
import { DemoBar } from "@/components/volunteer/demo-bar";
import { Icon } from "@/components/volunteer/icons";
import { BadgePatch, Button, Card, ProgressBar, Skeleton, StatusPill, button, focusRing, heading, pageTitle, textLink } from "@/components/volunteer/ui";
import { streak as streakRules } from "@/lib/volunteer/config";
import {
  allBadges, balance, canExtend, claimed, currentKit, currentProject, daysBetween, extendKit, kitStatuses, level, myKits,
  redeem, rewards, shortDate, statusName, stepsDone, stopState, streakInfo, today, type State,
} from "@/lib/volunteer/game";
import { clock, firstPath, projectBySlug } from "@/lib/volunteer/projects";
import { unreadCount } from "@/lib/volunteer/social";
import { saveKitExtend, saveRedeem } from "@/lib/volunteer/live-actions";
import { perform, useDemo, useLive } from "@/lib/volunteer/store";

export function HomeView({ firstName }: { firstName: string }) {
  const state = useDemo();
  const router = useRouter();
  const live = useLive();
  // Haven't taken the quiz yet? Go there first.
  const needsQuiz = state !== null && state.skill === null;
  useEffect(() => {
    if (needsQuiz) router.replace("/portal/welcome");
  }, [needsQuiz, router]);

  if (!state || needsQuiz) return <Skeleton />;

  const lvl = level(state);
  const pts = balance(state);
  const weeks = streakInfo(state).weeks;
  const project = currentProject(state);
  const done = stepsDone(state, project.slug);
  const step = project.steps[Math.min(done, project.steps.length - 1)];
  const nextReward = (live ? live.rewards.filter((r) => r.active) : rewards).find((r) => !claimed(state, r.name));
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: streakRules.timeZone }).format(new Date()));
  const pill = "hidden rounded-full border border-portal-line bg-portal-surface px-3.5 py-2 text-sm font-extrabold desk:block";

  return (
    <>
      <DemoBar />
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-portal-muted">{hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"}</p>
          <h1 className={pageTitle}>Hi, {firstName}!</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className={pill}>{lvl.name}</span>
          <span className={pill}>{pts} pts</span>
          <Link href="/portal/inbox" aria-label={`Inbox, ${unreadCount(state)} unread`} className={`relative grid size-11 place-items-center rounded-full border border-portal-line bg-portal-surface desk:hidden ${focusRing}`}>
            <Icon name="bell" />
            {unreadCount(state) > 0 && (
              <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 grid size-4.5 place-items-center rounded-full bg-portal-pink-strong text-[10px] font-extrabold text-portal-surface">{unreadCount(state)}</span>
            )}
          </Link>
          <Link href="/portal/rewards" aria-label="Your profile and rewards" className={`${heading} grid size-11 place-items-center rounded-full bg-portal-lavender text-portal-lavender-ink ${focusRing}`}>
            {firstName[0]}
          </Link>
        </div>
      </header>

      <Link href="/portal/rewards" className={`flex flex-col gap-1.5 rounded-[14px] desk:hidden ${focusRing}`}>
        <span className="grid grid-cols-3 gap-2">
          {[["Level", lvl.name], ["Points", `${pts} pts`], ["Streak", `${weeks} ${weeks === 1 ? "week" : "weeks"}`]].map(([name, value]) => (
            <span key={name} className={`flex flex-col rounded-[14px] px-3 py-2.5 ${name === "Streak" ? "bg-portal-butter text-portal-butter-ink" : "border border-portal-line bg-portal-surface"}`}>
              <span className="text-xs">{name}</span>
              <span className="text-[15px] font-extrabold">{value}</span>
            </span>
          ))}
        </span>
        <span className="self-end text-[13px] font-extrabold text-portal-blue">See badges and rewards ›</span>
      </Link>

      <section aria-labelledby="next" className="flex flex-col gap-3 rounded-[20px] bg-portal-blue p-4.5 text-portal-surface desk:flex-row desk:items-center desk:gap-5 desk:p-6">
        <div className="flex min-w-0 flex-1 items-center gap-3.5 desk:gap-5">
          <ProjectPicture project={project} className="size-18 desk:size-33" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <p className="text-xs font-extrabold tracking-widest text-portal-blue-tint uppercase">Your next step</p>
            <h2 id="next" className={`${heading} text-xl desk:text-[28px]`}>{project.title}</h2>
            <p className="text-sm desk:text-[15px]">
              Step {Math.min(done + 1, project.steps.length)} of {project.steps.length}: {step.title}
              <span className="hidden desk:inline"> · video starts at {clock(step.at)}</span>
            </p>
            <div className="max-w-md">
              <ProgressBar value={(done / project.steps.length) * 100} label={`${project.title} progress`} onBlue />
            </div>
          </div>
        </div>
        <Link href={`/portal/learn/${project.slug}`} className={`${button("secondary")} min-h-12 border-0 px-7 text-base`}>
          {done >= project.steps.length ? `See ${project.plushie}` : `Continue step ${done + 1}`}
        </Link>
      </section>

      <div className="grid gap-4 desk:grid-cols-2 desk:gap-5">
        <KitCard state={state} />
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
                  <span className={`relative z-10 grid size-11 place-items-center rounded-full font-extrabold ${
                    stop === "done" ? "bg-portal-mint text-portal-mint-ink"
                      : stop === "current" ? "bg-portal-blue text-portal-surface ring-4 ring-portal-blue-tint"
                        : "bg-portal-sand text-portal-muted"}`}>
                    {stop === "done" ? <Icon name="check" /> : stop === "locked" ? <Icon name="lock" /> : i}
                  </span>
                  <span className="text-[11px] font-bold">
                    {p.title.split(" ").pop()}
                    <span className="sr-only"> ({stop})</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </Card>
      </div>

      <section aria-label="Badges and rewards" className="flex flex-wrap items-center gap-3 rounded-[18px] bg-portal-lavender p-4 text-portal-lavender-deep desk:gap-4 desk:p-5">
        <div className="flex gap-2">
          {state.badges.slice(-3).map((name) => (
            <BadgePatch key={name} name={name} color={allBadges.indexOf(name)} showName={false} />
          ))}
        </div>
        <p className="flex-[1_1_200px] text-sm">
          {state.badges.length > 0 && <b>Newest badge: {state.badges.at(-1)}. </b>}
          Do 1 step by Sunday to keep your streak.
          {lvl.next && <span className="hidden desk:inline"> {lvl.toNext} pts to {lvl.next.name}.</span>}
        </p>
        {nextReward && (
          <div className="hidden desk:block">
            <Button disabled={pts < nextReward.cost} onClick={() => perform((s) => redeem(s, nextReward.name), () => saveRedeem(nextReward.name))}>
              {pts < nextReward.cost ? `${nextReward.cost - pts} pts to ${nextReward.name.toLowerCase()}` : `Claim ${nextReward.name.toLowerCase()}`}
            </Button>
          </div>
        )}
      </section>

      <div className="flex gap-2 desk:hidden">
        <Link href="/portal/help" className={`${button("secondary")} min-h-12 flex-1`}>
          <Icon name="chat" className="size-4.5" />
          Help &amp; messages
        </Link>
        <Link href="/donate" className={`${button("pink")} min-h-12 flex-1`}>Donate</Link>
      </div>
      <Link href="/dashboard" className={`${textLink} py-2 text-center text-sm desk:hidden`}>Hours &amp; shared work</Link>
    </>
  );
}

function KitCard({ state }: { state: State }) {
  const kit = currentKit(state);
  const donated = myKits(state).filter((k) => k.status === "donated").at(-1);
  const left = kit?.due ? daysBetween(today(), kit.due) : null;

  return (
    <Card aria-labelledby="kit">
      <div className="flex items-center justify-between gap-3">
        <h2 id="kit" className={`${heading} text-lg`}>Your kit</h2>
        {kit && <StatusPill>{statusName[kit.status]}</StatusPill>}
      </div>
      {!kit ? (
        <>
          <p className="text-sm text-portal-muted">Yarn, stuffing and eyes for your next plushie.</p>
          <Link href="/portal/plushies" className={button("primary")}>
            {donated ? "Get your next kit" : "Get your first kit"}
          </Link>
        </>
      ) : (
        <>
          <p className="text-sm text-portal-muted">
            {projectBySlug(kit.slug)?.plushie} the {projectBySlug(kit.slug)?.title}
            {kit.dates.received && ` · received ${shortDate(kit.dates.received)}`}
            {kit.due && ` · due ${shortDate(kit.due)}`}
            {left !== null && (left >= 0 ? ` · ${left} days left` : ` · ${-left} days past due`)}
          </p>
          <div role="img" aria-label={`Kit stage: ${statusName[kit.status]}`} className="flex gap-1">
            {kitStatuses.map((status, i) => (
              <span key={status} className={`h-2 flex-1 rounded-full ${i <= kitStatuses.indexOf(kit.status) ? "bg-portal-blue" : "bg-portal-line"}`} />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/portal/plushies" className={`${button("secondary")} flex-1 border-portal-blue! text-portal-blue!`}>
              Update status
            </Link>
            {(canExtend(kit) || kit.extended) && (
              <Button look="secondary" className="flex-1" disabled={kit.extended} onClick={() => perform((s) => extendKit(s, kit.id), () => saveKitExtend(kit.id))}>
                {kit.extended ? `Extended to ${shortDate(kit.due!)}` : "Need more time?"}
              </Button>
            )}
          </div>
        </>
      )}
      {donated && (
        <p className="border-t border-portal-sand pt-2.5 text-[13px] text-portal-muted">
          Donated so far: {projectBySlug(donated.slug)?.plushie} the {projectBySlug(donated.slug)?.title}
        </p>
      )}
    </Card>
  );
}
