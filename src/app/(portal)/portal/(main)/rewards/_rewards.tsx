"use client";
// Owner: Megan. Level card, streak, badges and shop.
import Link from "next/link";
import { DemoBar } from "@/components/volunteer/demo-bar";
import { BadgePatch, Button, Card, ProgressBar, Skeleton, heading, pageTitle, textLink } from "@/components/volunteer/ui";
import { levels } from "@/lib/volunteer/config";
import { allBadges, balance, claimed, earned, level, redeem, rewards, shortDate, streakInfo } from "@/lib/volunteer/game";
import { saveRedeem } from "@/lib/volunteer/live-actions";
import { perform, useDemo, useLive } from "@/lib/volunteer/store";

export function Rewards() {
  const state = useDemo();
  const live = useLive();
  if (!state) return <Skeleton />;

  const lvl = level(state);
  const total = earned(state);
  const pts = balance(state);
  const streak = streakInfo(state);
  const index = levels.findIndex((l) => l.name === lvl.name);
  // The four level names are evenly spaced, so fill the bar to match.
  const within = lvl.next ? (total - levels[index].from) / (lvl.next.from - levels[index].from) : 0;
  const filled = ((index + within) / (levels.length - 1)) * 100;

  return (
    <>
      <DemoBar />
      <Link href="/portal" className={`${textLink} self-start py-2 text-sm desk:hidden`}>‹ Home</Link>
      <h1 className={pageTitle}>Rewards</h1>
      <div className="grid gap-4 desk:grid-cols-2 desk:items-start desk:gap-5">
        <div className="flex flex-col gap-4">
          <section aria-label="Level" className="flex flex-col gap-2.5 rounded-[20px] bg-portal-lavender p-4 text-portal-lavender-deep desk:p-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold uppercase">Level {index + 1} · {lvl.name}</p>
                <p className={`${heading} text-3xl`}>{pts} pts</p>
              </div>
              <p className="text-[13px] font-bold">{lvl.next ? `${lvl.toNext} to ${lvl.next.name}` : "Top level!"}</p>
            </div>
            <ProgressBar value={filled} label="Progress through the levels" />
            <p className="flex justify-between text-[11px] font-bold"><span>Seedling</span><span>Stitcher</span><span>Maker 800</span><span>Master 2,000</span></p>
            {total !== pts && <p className="text-xs">{total} pts earned in all. Spending never lowers your level.</p>}
          </section>

          <Card aria-labelledby="streak">
            <div className="flex items-center justify-between">
              <h2 id="streak" className={`${heading} text-lg`}>Weekly streak</h2>
              <p className="text-[13px] font-extrabold text-portal-butter-ink">{streak.weeks} {streak.weeks === 1 ? "week" : "weeks"}</p>
            </div>
            <ol className="flex gap-1.5">
              {streak.lastWeeks.map((w) => (
                <li key={w.monday} className={`grid h-9 flex-1 place-items-center rounded-[10px] text-[11px] font-extrabold ${
                  w.active ? "bg-portal-butter text-portal-butter-ink" : w.current ? "border-2 border-dashed border-portal-butter-ink/40" : "bg-portal-sand text-portal-muted"}`}>
                  {w.current ? "This wk" : shortDate(w.monday)}
                  <span className="sr-only">{w.active ? " done" : " not done"}</span>
                </li>
              ))}
            </ol>
            <p className="text-xs text-portal-muted">{streak.freezesLeft} streak freeze left this month · finish 1 step by Sunday</p>
          </Card>

          <section aria-labelledby="badges" className="flex flex-col gap-2">
            <h2 id="badges" className={`${heading} text-lg`}>Badges</h2>
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {allBadges.map((name, i) => <li key={name}><BadgePatch name={name} color={i} earned={state.badges.includes(name)} /></li>)}
            </ul>
          </section>
        </div>

        <section aria-labelledby="shop" data-tour="shop" className="flex flex-col gap-2">
          <h2 id="shop" className={`${heading} text-lg`}>Rewards shop</h2>
          {(live ? live.rewards.filter((x) => x.active) : rewards).map((reward) => {
            const mine = state.redemptions.find((r) => r.volunteer === "me" && r.reward === reward.name);
            const can = pts >= reward.cost;
            return (
              <Card key={reward.name} className="flex-row! items-center">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold">{reward.name}</p>
                  <p className="text-xs text-portal-muted">{reward.cost.toLocaleString("en-US")} pts{mine && (mine.status === "sent" ? " · sent!" : " · an officer will send it")}</p>
                </div>
                <Button className="min-w-24" disabled={!!mine || !can} look={claimed(state, reward.name) || !can ? "secondary" : "primary"} onClick={() => perform((s) => redeem(s, reward.name), () => saveRedeem(reward.name))}>
                  {mine ? "Claimed" : can ? "Redeem" : "Locked"}
                </Button>
              </Card>
            );
          })}
        </section>
      </div>
    </>
  );
}
