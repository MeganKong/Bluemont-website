"use client";
// Owner: Megan. Notifications with filters.
import Link from "next/link";
import { useState } from "react";
import { DemoBar } from "@/components/volunteer/demo-bar";
import { Button, Card, Chip, EmptyState, NotificationRow, Skeleton, button, pageTitle } from "@/components/volunteer/ui";
import { daysBetween, shortDate, today } from "@/lib/volunteer/game";
import { calendarFile, markRead, myNotes, unreadCount, type Note, type NoteType } from "@/lib/volunteer/social";
import { saveRead } from "@/lib/volunteer/live-actions";
import { perform, update, useDemo, useLive } from "@/lib/volunteer/store";
import { HelpPanel } from "../_help-panel";

const filters: { label: string; types: NoteType[] | null }[] = [
  { label: "All", types: null },
  { label: "Messages", types: ["message", "community"] },
  { label: "Drop-offs & kits", types: ["drop_off", "kit"] },
  { label: "Fundraisers", types: ["fundraiser"] },
  { label: "Events", types: ["event"] },
  { label: "Rewards", types: ["reward"] },
];

const kinds: Record<NoteType, [string, "blue" | "mint" | "butter" | "pink" | "sand"]> = {
  message: ["Message", "blue"], drop_off: ["Drop-off", "mint"], kit: ["Kit", "sand"],
  fundraiser: ["Fund-raiser", "pink"], event: ["Event", "blue"], reward: ["Reward", "butter"], community: ["Post", "mint"],
};

const ago = (date: string) => {
  const days = daysBetween(date, today());
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : days < 7 ? `${days} days ago` : shortDate(date);
};

function download(note: Note) {
  const url = URL.createObjectURL(new Blob([calendarFile(note)], { type: "text/calendar" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: "bluemont-event.ics" });
  link.click();
  URL.revokeObjectURL(url);
}

export function Inbox() {
  const state = useDemo();
  const live = useLive();
  const [filter, setFilter] = useState("All");
  if (!state) return <Skeleton />;

  const types = filters.find((f) => f.label === filter)!.types;
  const notes = myNotes(state).filter((n) => !types || types.includes(n.type));

  return (
    <>
      <DemoBar />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={pageTitle}><span className="desk:hidden">Inbox</span><span className="hidden desk:inline">Inbox &amp; help</span></h1>
          <p className="text-sm text-portal-muted">Messages, drop-offs, kits, fundraisers and events, all in one place.</p>
        </div>
        <Button look="secondary" disabled={unreadCount(state) === 0} onClick={() => { const ids = myNotes(state).map((n) => n.id).filter((id) => !state.read.includes(id)); perform((s) => markRead(s, ids), () => saveRead(ids)); }}>Mark all as read</Button>
      </div>

      <div className="flex flex-col gap-5 desk:flex-row desk:items-start">
        <section aria-label="Notifications" data-tour="notes" className="flex min-w-0 flex-[3] flex-col gap-3">
          <div role="group" aria-label="Filter" className="flex flex-wrap gap-1.5">
            {filters.map((f) => <Chip key={f.label} selected={f.label === filter} onClick={() => setFilter(f.label)}>{f.label}</Chip>)}
          </div>
          {notes.length === 0 && <EmptyState title="Nothing here yet" text="New updates will show up here." />}
          {notes.map((n) => {
            const unread = !state.read.includes(n.id);
            const read = () => perform((s) => markRead(s, [n.id]), () => saveRead([n.id]));
            const action = n.action && (
              n.eventDate ? (
                <Button onClick={() => { read(); download(n); }}>{n.action.label}</Button>
              ) : (
                <Link href={n.action.href} onClick={read} className={button("primary")}>{n.action.label}</Link>
              )
            );
            return (
              <NotificationRow key={n.id} kind={kinds[n.type][0]} tone={kinds[n.type][1]} title={n.title} body={n.body}
                when={n.eventDate ? `${ago(n.date)} · happens ${shortDate(n.eventDate)}` : ago(n.date)} unread={unread} action={action} />
            );
          })}
          {!live && (
            <Card className="flex-row! flex-wrap items-center justify-between">
              <div>
                <p className="text-sm font-extrabold">Also send these to my email or phone</p>
                <p className="text-xs text-portal-muted">Sending isn&apos;t switched on yet.</p>
              </div>
              <Button look="secondary" aria-pressed={state.emailToo} className={state.emailToo ? "bg-portal-mint!" : ""} onClick={() => update((s) => ({ ...s, emailToo: !s.emailToo }))}>
                {state.emailToo ? "On" : "Off"}
              </Button>
            </Card>
          )}
        </section>
        <section aria-label="Help" data-tour="help" className="hidden min-w-0 flex-[2] desk:block">
          <HelpPanel state={state} />
        </section>
      </div>
    </>
  );
}
