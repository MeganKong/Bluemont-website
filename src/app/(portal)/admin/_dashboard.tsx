"use client";
// Owner: Megan. The officer view. It shares the prototype's sample data with
// the volunteer portal, so packing a kit here shows up there.
import Link from "next/link";
import { useState } from "react";
import { DemoBar } from "@/components/volunteer/demo-bar";
import { Button, Chip, Skeleton, StatusPill, card, focusRing, heading, pageTitle } from "@/components/volunteer/ui";
import { chapterNames, kitDays } from "@/lib/volunteer/config";
import {
  ME, canExtend, canPack, collectKit, daysBetween, deliveryName, donateKit, extendKit, nudgeKit, packKit, reassignKit, receiveKit,
  sendReward, shortDate, statusName, today, type Kit, type State,
} from "@/lib/volunteer/game";
import { projectBySlug } from "@/lib/volunteer/projects";
import { kitNote, notify } from "@/lib/volunteer/social";
import { saveOfficerKit, saveRewardSent } from "@/lib/volunteer/live-actions";
import { perform, useDemo, useLive } from "@/lib/volunteer/store";
import { CommunityReview, Compose, Messages, Shelters } from "./_more-tabs";
import { Cell, Table } from "./_table";
import { Challenges, Materials, Resources, Shop } from "./_manage";

const tabs = ["Kits out", "Kit requests", "Shelter requests", "Rewards to send", "Messages", "Community review", "Kit materials", "Rewards shop", "Resources", "Challenges"] as const;
type Tab = (typeof tabs)[number];

const name = (k: Kit) => k.name ?? (k.volunteer === ME ? "Maya (you)" : k.volunteer);
const daysOut = (k: Kit) => (k.dates.received ? daysBetween(k.dates.received, today()) : 0);
const overdue = (k: Kit) => (k.status === "received" || k.status === "in_progress") && daysOut(k) >= kitDays.overdue;

export function Dashboard() {
  const state = useDemo();
  const live = useLive();
  const [tab, setTab] = useState<Tab>("Kits out");
  const [chapter, setChapter] = useState("All");
  if (!state) return <main className="p-6"><Skeleton /></main>;

  const kits = state.kits.filter((k) => chapter === "All" || k.chapter === chapter);
  const out = kits.filter((k) => ["received", "in_progress", "finished", "dropped_off"].includes(k.status));
  const requests = kits.filter((k) => k.status === "requested" || k.status === "packed");
  const toSend = state.redemptions.filter((r) => r.status === "requested" && (chapter === "All" || r.chapter === chapter));
  const donatedThisMonth = kits.filter((k) => k.dates.donated?.startsWith(today().slice(0, 7))).length;
  const newShelters = state.shelters.filter((x) => x.status === "New").length;
  const inView = (x: { chapter: string }) => chapter === "All" || x.chapter === chapter;
  const counts: Record<Tab, number> = {
    "Kits out": out.length,
    "Kit requests": requests.length,
    "Shelter requests": newShelters,
    "Rewards to send": toSend.length,
    Messages: state.threads.filter((t) => t.open && t.messages.at(-1)?.officer === false).filter(inView).length + state.calls.filter((c) => !c.done).filter(inView).length,
    "Kit materials": 0,
    "Rewards shop": 0,
    Resources: 0,
    Challenges: 0,
    "Community review": state.posts.filter(inView).reduce((n, p) => n + (p.status === "pending" ? 1 : 0) + p.replies.filter((r) => r.status === "pending").length, 0),
  };
  const tiles = [
    ["Kits out", out.length, "bg-portal-surface"],
    ["Overdue", out.filter(overdue).length, "bg-portal-pink! text-portal-pink-ink"],
    ["Donated this month", donatedThisMonth, "bg-portal-mint! text-portal-mint-ink"],
    ["New shelter requests", newShelters, "bg-portal-butter! text-portal-butter-ink"],
  ];

  return (
    <div className="flex flex-1 flex-col desk:flex-row desk:items-start">
      <nav aria-label="Officer" className="flex flex-wrap gap-1.5 px-4 pt-5 desk:w-64 desk:shrink-0 desk:flex-col desk:py-6">
        <p className={`${heading} w-full px-2.5 pb-3 text-xl text-portal-blue`}>Bluemont</p>
        {tabs.map((t) => (
          <button key={t} type="button" aria-current={t === tab ? "page" : undefined} onClick={() => setTab(t)}
            className={`flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-xl px-3 text-left text-sm font-extrabold ${focusRing} ${t === tab ? "bg-portal-blue-tint text-portal-blue-dark" : ""}`}>
            {t}
            {counts[t] > 0 && <span className="rounded-full bg-portal-surface px-2 py-0.5 text-xs text-portal-ink">{counts[t]}</span>}
          </button>
        ))}
        <Link href="/portal" className={`flex min-h-11 items-center rounded px-3 text-sm font-bold text-portal-blue ${focusRing}`}>Volunteer view</Link>
        <Link href="/admin/live" className={`flex min-h-11 items-center rounded px-3 text-sm font-bold text-portal-blue ${focusRing}`}>Accounts &amp; parent permission</Link>
        <Link href="/officer" className={`flex min-h-11 items-center rounded px-3 text-sm font-bold text-portal-blue ${focusRing}`}>Hours, stock &amp; news</Link>
      </nav>

      <main className="flex w-full min-w-0 flex-col gap-4 px-5 py-6 desk:max-w-[1100px] desk:px-7">
        <DemoBar />
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[13px] text-portal-muted">{chapter === "All" ? "All chapters" : chapter} {!live && " · sample data"}</p>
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

        {!!live?.waiting && (
          <Link href="/admin/live" className={`rounded-2xl bg-portal-butter px-4 py-3.5 text-sm font-extrabold text-portal-butter-ink underline ${focusRing}`}>
            {live.waiting} {live.waiting === 1 ? "volunteer under 13 is" : "volunteers under 13 are"} waiting for a parent&apos;s permission. Ask the parent ›
          </Link>
        )}

        <Compose />

        {tab === "Kits out" && (
          <Table head={["Volunteer", "Chapter", "Project", "Status", "Days out", "Last activity", "Actions"]} empty={out.length === 0}>
            {out.map((k) => (
              <tr key={k.id}>
                <Cell><b>{name(k)}</b><span className="block text-xs text-portal-faint">{k.level}{live && !k.dates.packed && " · added by volunteer"}</span></Cell>
                <Cell>{k.chapter}</Cell>
                <Cell>
                  {projectBySlug(k.slug)?.title}
                  {k.photoLinks?.map((url, i) => (
                    <a key={url} href={url} target="_blank" rel="noreferrer" className="block py-1 text-xs font-extrabold text-portal-blue underline">Photo {i + 1}</a>
                  ))}
                </Cell>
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
                <Cell><b>{name(k)}</b></Cell>
                <Cell>{k.chapter}</Cell>
                <Cell>{projectBySlug(k.slug)?.title}</Cell>
                <Cell>{deliveryName[k.delivery]}</Cell>
                <Cell>{k.dates.requested && shortDate(k.dates.requested)}</Cell>
                <Cell>
                  {live && !live.officer ? (
                    <span className="text-xs text-portal-muted">An officer updates this</span>
                  ) : k.status === "requested" ? (
                    <span className="flex items-center gap-2">
                      <Button disabled={!canPack(state, k)} onClick={() => perform((s) => kitNote(packKit(s, k.id), k, "packed"), () => saveOfficerKit(k.id, "pack"))}>Packed</Button>
                      {!canPack(state, k) && <span className="text-xs text-portal-muted">Waiting on their current kit</span>}
                    </span>
                  ) : (
                    <Button look="secondary" onClick={() => perform((s) => kitNote(receiveKit(s, k.id), k, "received"), () => saveOfficerKit(k.id, "receive"))}>Mark received</Button>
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
                <Cell><b>{r.name ?? (r.volunteer === ME ? "Maya (you)" : r.volunteer)}</b></Cell>
                <Cell>{r.chapter}</Cell>
                <Cell>{r.reward}</Cell>
                <Cell>{(!live || live.officer) && <Button onClick={() => perform((s) => notify(sendReward(s, r.id), { to: r.volunteer, type: "reward", title: `${r.reward} is on its way`, body: "An officer just sent your reward.", action: { label: "See rewards", href: "/portal/rewards" } }), () => saveRewardSent(r.id))}>Sent</Button>}</Cell>
              </tr>
            ))}
          </Table>
        )}

        {tab === "Shelter requests" && <Shelters state={state} />}
        {tab === "Messages" && <Messages state={state} chapter={chapter} />}
        {tab === "Community review" && <CommunityReview state={state} chapter={chapter} />}
        {tab === "Kit materials" && <Materials />}
        {tab === "Rewards shop" && <Shop />}
        {tab === "Resources" && <Resources />}
        {tab === "Challenges" && <Challenges />}
      </main>
    </div>
  );
}

function KitActions({ state, kit }: { state: State; kit: Kit }) {
  const live = useLive();
  const active = kit.status === "received" || kit.status === "in_progress";
  const others = state.kits.filter((k) => k.volunteer !== ME && k.volunteer !== kit.volunteer);
  const people: { id: string; name: string; chapter: string }[] = live
    ? live.people.filter((p) => p.id !== kit.volunteer && kit.volunteer !== ME).map((p) => ({ ...p, chapter: "" }))
    : [...new Map(others.map((k) => [k.volunteer, k.chapter]))].map(([person, chapter]) => ({ id: person, name: person, chapter }));
  if (live && !live.officer) return <span className="text-xs text-portal-muted">An officer updates this</span>;
  return (
    <span className="flex gap-1.5">
      {active && (
        <>
          <Button disabled={kit.nudged} onClick={() => perform((s) => kitNote(nudgeKit(s, kit.id), kit, "nudge"), () => saveOfficerKit(kit.id, "nudge"))}>{kit.nudged ? "Nudged" : "Nudge"}</Button>
          <Button look="secondary" disabled={!canExtend(kit)} onClick={() => perform((s) => extendKit(s, kit.id), () => saveOfficerKit(kit.id, "extend"))}>{kit.extended ? "+1 week" : "Extend"}</Button>
          <select
            aria-label={`Reassign ${name(kit)}'s kit`}
            value=""
            onChange={(e) => {
              const to = people.find((p) => p.id === e.target.value);
              if (to && window.confirm(`Move this kit to ${to.name}?`)) perform((s) => reassignKit(s, kit.id, to.id, to.chapter), () => saveOfficerKit(kit.id, "reassign", to.id));
            }}
            className={`min-h-11 rounded-xl border-[1.5px] border-portal-line bg-portal-surface px-2 text-sm font-bold ${focusRing}`}
          >
            <option value="">Reassign…</option>
            {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </>
      )}
      {kit.status === "finished" && <Button onClick={() => perform((s) => collectKit(s, kit.id), () => saveOfficerKit(kit.id, "collect"))}>Collect</Button>}
      {kit.status === "dropped_off" && <Button onClick={() => perform((s) => kitNote(donateKit(s, kit.id), kit, "donated"), () => saveOfficerKit(kit.id, "donate"))}>Mark donated</Button>}
    </span>
  );
}
