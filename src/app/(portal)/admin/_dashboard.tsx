"use client";
// Owner: Megan. The officer view. It shares the prototype's sample data with
// the volunteer portal, so packing a kit here shows up there.
import Link from "next/link";
import { useState } from "react";
import { DemoBar } from "@/components/volunteer/demo-bar";
import { Button, Chip, EmptyState, Skeleton, StatusPill, card, focusRing, heading, pageTitle } from "@/components/volunteer/ui";
import { chapterNames, kitDays } from "@/lib/volunteer/config";
import {
  ME, canExtend, canPack, collectKit, daysBetween, deliveryName, donateKit, extendKit, nudgeKit, packKit, reassignKit, receiveKit,
  sendReward, shortDate, statusName, today, type Kit, type State,
} from "@/lib/volunteer/game";
import { projectBySlug } from "@/lib/volunteer/projects";
import { update, useDemo } from "@/lib/volunteer/store";

const tabs = ["Kits out", "Kit requests", "Shelter requests", "Rewards to send", "Messages", "Community review"] as const;
type Tab = (typeof tabs)[number];

const name = (volunteer: string) => (volunteer === ME ? "Maya (you)" : volunteer);
const daysOut = (k: Kit) => (k.dates.received ? daysBetween(k.dates.received, today()) : 0);
const overdue = (k: Kit) => (k.status === "received" || k.status === "in_progress") && daysOut(k) >= kitDays.overdue;

export function Dashboard() {
  const state = useDemo();
  const [tab, setTab] = useState<Tab>("Kits out");
  const [chapter, setChapter] = useState("All");
  if (!state) return <main className="p-6"><Skeleton /></main>;

  const kits = state.kits.filter((k) => chapter === "All" || k.chapter === chapter);
  const out = kits.filter((k) => ["received", "in_progress", "finished", "dropped_off"].includes(k.status));
  const requests = kits.filter((k) => k.status === "requested" || k.status === "packed");
  const toSend = state.redemptions.filter((r) => r.status === "requested" && (chapter === "All" || r.chapter === chapter));
  const donatedThisMonth = kits.filter((k) => k.dates.donated?.startsWith(today().slice(0, 7))).length;
  const counts: Partial<Record<Tab, number>> = { "Kits out": out.length, "Kit requests": requests.length, "Rewards to send": toSend.length };
  const tiles = [
    ["Kits out", out.length, "bg-portal-surface"],
    ["Overdue", out.filter(overdue).length, "bg-portal-pink! text-portal-pink-ink"],
    ["Donated this month", donatedThisMonth, "bg-portal-mint! text-portal-mint-ink"],
    ["New shelter requests", "–", "bg-portal-butter! text-portal-butter-ink"],
  ];

  return (
    <div className="flex flex-1 flex-col desk:flex-row desk:items-start">
      <nav aria-label="Officer" className="flex flex-wrap gap-1.5 px-4 pt-5 desk:w-64 desk:shrink-0 desk:flex-col desk:py-6">
        <p className={`${heading} w-full px-2.5 pb-3 text-xl text-portal-blue`}>Bluemont</p>
        {tabs.map((t) => (
          <button key={t} type="button" aria-current={t === tab ? "page" : undefined} onClick={() => setTab(t)}
            className={`flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-xl px-3 text-left text-sm font-extrabold ${focusRing} ${t === tab ? "bg-portal-blue-tint text-portal-blue-dark" : ""}`}>
            {t}
            {counts[t] !== undefined && <span className="rounded-full bg-portal-surface px-2 py-0.5 text-xs text-portal-ink">{counts[t]}</span>}
          </button>
        ))}
        <Link href="/portal" className={`flex min-h-11 items-center rounded px-3 text-sm font-bold text-portal-blue ${focusRing}`}>Volunteer view</Link>
        <Link href="/officer" className={`flex min-h-11 items-center rounded px-3 text-sm font-bold text-portal-blue ${focusRing}`}>Current officer dashboard</Link>
      </nav>

      <main className="flex w-full min-w-0 flex-col gap-4 px-5 py-6 desk:max-w-[1100px] desk:px-7">
        <DemoBar />
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[13px] text-portal-muted">{chapter === "All" ? "All chapters" : chapter} · sample data</p>
            <h1 className={pageTitle}>{tab}</h1>
          </div>
          <div role="group" aria-label="Chapter" className="flex flex-wrap gap-1.5">
            {["All", ...chapterNames].map((c) => <Chip key={c} selected={c === chapter} onClick={() => setChapter(c)}>{c}</Chip>)}
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {tiles.map(([label, value, look]) => (
            <li key={label} className={`${card} ${look} flex flex-col`}>
              <span className="text-xs font-extrabold uppercase">{label}</span>
              <span className={`${heading} text-3xl`}>{value}</span>
            </li>
          ))}
        </ul>

        {tab === "Kits out" && (
          <Table head={["Volunteer", "Chapter", "Project", "Status", "Days out", "Last activity", "Actions"]} empty={out.length === 0}>
            {out.map((k) => (
              <tr key={k.id}>
                <Cell><b>{name(k.volunteer)}</b><span className="block text-xs text-portal-faint">{k.level}</span></Cell>
                <Cell>{k.chapter}</Cell>
                <Cell>{projectBySlug(k.slug)?.title}</Cell>
                <Cell><StatusPill tone={overdue(k) ? "pink" : k.status === "finished" ? "mint" : "blue"}>{overdue(k) ? "Overdue" : statusName[k.status]}</StatusPill></Cell>
                <Cell><span className={overdue(k) ? "font-extrabold text-portal-pink-ink" : "font-extrabold"}>{daysOut(k)} days</span></Cell>
                <Cell>{shortDate(k.lastActivity)}</Cell>
                <Cell><KitActions state={state} kit={k} /></Cell>
              </tr>
            ))}
          </Table>
        )}

        {tab === "Kit requests" && (
          <Table head={["Volunteer", "Chapter", "Project", "Delivery", "Requested", "Action"]} empty={requests.length === 0}>
            {requests.map((k) => (
              <tr key={k.id}>
                <Cell><b>{name(k.volunteer)}</b></Cell>
                <Cell>{k.chapter}</Cell>
                <Cell>{projectBySlug(k.slug)?.title}</Cell>
                <Cell>{deliveryName[k.delivery]}</Cell>
                <Cell>{k.dates.requested && shortDate(k.dates.requested)}</Cell>
                <Cell>
                  {k.status === "requested" ? (
                    <span className="flex items-center gap-2">
                      <Button disabled={!canPack(state, k)} onClick={() => update((s) => packKit(s, k.id))}>Packed</Button>
                      {!canPack(state, k) && <span className="text-xs text-portal-muted">Waiting on their current kit</span>}
                    </span>
                  ) : (
                    <Button look="secondary" onClick={() => update((s) => receiveKit(s, k.id))}>Mark received</Button>
                  )}
                </Cell>
              </tr>
            ))}
          </Table>
        )}

        {tab === "Rewards to send" && (
          <Table head={["Volunteer", "Chapter", "Reward", "Action"]} empty={toSend.length === 0}>
            {toSend.map((r) => (
              <tr key={r.id}>
                <Cell><b>{name(r.volunteer)}</b></Cell>
                <Cell>{r.chapter}</Cell>
                <Cell>{r.reward}</Cell>
                <Cell><Button onClick={() => update((s) => sendReward(s, r.id))}>Sent</Button></Cell>
              </tr>
            ))}
          </Table>
        )}

        {(tab === "Shelter requests" || tab === "Messages" || tab === "Community review") && (
          <EmptyState title="Not built yet" text="This tab is in the second half of the plan (build phases 5 to 7)." />
        )}
      </main>
    </div>
  );
}

function KitActions({ state, kit }: { state: State; kit: Kit }) {
  const active = kit.status === "received" || kit.status === "in_progress";
  const others = state.kits.filter((k) => k.volunteer !== ME && k.volunteer !== kit.volunteer);
  const people = [...new Map(others.map((k) => [k.volunteer, k.chapter]))];
  return (
    <span className="flex gap-1.5">
      {active && (
        <>
          <Button disabled={kit.nudged} onClick={() => update((s) => nudgeKit(s, kit.id))}>{kit.nudged ? "Nudged" : "Nudge"}</Button>
          <Button look="secondary" disabled={!canExtend(kit)} onClick={() => update((s) => extendKit(s, kit.id))}>{kit.extended ? "+1 week" : "Extend"}</Button>
          <select
            aria-label={`Reassign ${name(kit.volunteer)}'s kit`}
            value=""
            onChange={(e) => {
              const to = people.find(([person]) => person === e.target.value);
              if (to && window.confirm(`Move this kit to ${to[0]}?`)) update((s) => reassignKit(s, kit.id, to[0], to[1]));
            }}
            className={`min-h-11 rounded-xl border-[1.5px] border-portal-line bg-portal-surface px-2 text-sm font-bold ${focusRing}`}
          >
            <option value="">Reassign…</option>
            {people.map(([person]) => <option key={person}>{person}</option>)}
          </select>
        </>
      )}
      {kit.status === "finished" && <Button onClick={() => update((s) => collectKit(s, kit.id))}>Collect</Button>}
      {kit.status === "dropped_off" && <Button onClick={() => update((s) => donateKit(s, kit.id))}>Mark donated</Button>}
    </span>
  );
}

// Scrolls sideways on small screens.
function Table({ head, empty, children }: { head: string[]; empty: boolean; children: React.ReactNode }) {
  if (empty) return <EmptyState title="All caught up" text="Nothing here for this chapter." />;
  return (
    <div tabIndex={0} className={`overflow-x-auto rounded-2xl border border-portal-line bg-portal-surface ${focusRing}`}>
      <table className="w-full border-collapse text-sm whitespace-nowrap">
        <thead>
          <tr>{head.map((h) => <th key={h} scope="col" className="border-b border-portal-line px-3 py-2.5 text-left text-xs font-extrabold text-portal-muted">{h}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function Cell({ children }: { children: React.ReactNode }) {
  return <td className="border-b border-portal-sand px-3 py-2.5">{children}</td>;
}
