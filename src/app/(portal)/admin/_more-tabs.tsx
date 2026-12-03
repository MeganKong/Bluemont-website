"use client";
// Owner: Megan. The officer tabs for messages, community review, shelter
// requests and writing notifications.
import { useState } from "react";
import { Button, Card, Chip, EmptyState, focusRing, heading } from "@/components/volunteer/ui";
import { chapterNames } from "@/lib/volunteer/config";
import { ME, shortDate, type State } from "@/lib/volunteer/game";
import {
  closeThread, finishCall, notify, officerReply, reviewPost, reviewReply, setShelterStatus, shelterStatuses, topics,
  type NoteType, type ShelterStatus,
} from "@/lib/volunteer/social";
import { update } from "@/lib/volunteer/store";
import { Cell, Table } from "./_table";

const name = (volunteer: string) => (volunteer === ME ? "Maya (you)" : volunteer);
const field = `min-h-11 w-full min-w-0 rounded-xl border-[1.5px] border-portal-line bg-portal-surface px-3 text-base ${focusRing}`;
const inChapter = (chapter: string) => (x: { chapter: string }) => chapter === "All" || x.chapter === chapter;

export function Messages({ state, chapter }: { state: State; chapter: string }) {
  const threads = state.threads.filter((t) => t.open).filter(inChapter(chapter));
  const calls = state.calls.filter((c) => !c.done).filter(inChapter(chapter));
  return (
    <>
      {calls.map((c) => (
        <Card key={c.id} className="flex-row! flex-wrap items-center justify-between">
          <p className="text-sm"><b>{name(c.volunteer)}</b> ({c.chapter}) asked for a 10-minute call · {shortDate(c.date)}</p>
          <Button onClick={() => update((s) => finishCall(s, c.id))}>Call done</Button>
        </Card>
      ))}
      {threads.length === 0 && calls.length === 0 && <EmptyState title="All caught up" text="No open messages or call requests." />}
      {threads.map((t) => (
        <Card key={t.id}>
          <h2 className={`${heading} text-base`}>{name(t.volunteer)} · {topics[t.topic].label}</h2>
          <p className="text-xs text-portal-muted">{t.chapter} · goes to {topics[t.topic].goesTo}</p>
          {t.messages.map((m, i) => (
            <p key={i} className={`rounded-xl px-3 py-2 text-sm break-words ${m.officer ? "bg-portal-sand" : "bg-portal-blue-tint"}`}>
              <b>{m.officer ? m.from : name(t.volunteer)}:</b> {m.body}{m.photo && ` (photo: ${m.photo})`}
            </p>
          ))}
          <ReplyBox onSend={(body) => update((s) => officerReply(s, t.id, body, "Test Officer"))} />
          <Button look="ghost" className="self-start" onClick={() => update((s) => closeThread(s, t.id))}>Close conversation</Button>
        </Card>
      ))}
    </>
  );
}

function ReplyBox({ onSend }: { onSend: (body: string) => void }) {
  const [text, setText] = useState("");
  return (
    <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); onSend(text); setText(""); }}>
      <input aria-label="Your reply" value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} placeholder="Write a reply" className={`${field} flex-[1_1_220px]`} />
      <Button type="submit" disabled={!text.trim()}>Send reply</Button>
    </form>
  );
}

export function CommunityReview({ state, chapter }: { state: State; chapter: string }) {
  const posts = state.posts.filter(inChapter(chapter));
  const pending = posts.filter((p) => p.status === "pending");
  const replies = posts.flatMap((p) => p.replies.filter((r) => r.status === "pending").map((r) => ({ p, r })));
  const live = posts.filter((p) => p.status === "approved");
  return (
    <>
      {pending.length === 0 && replies.length === 0 && <EmptyState title="All caught up" text="Nothing is waiting for review." />}
      {pending.map((p) => (
        <Card key={p.id} className="flex-row! flex-wrap items-center">
          {p.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.image} alt={`Waiting for review: ${p.title}`} className="size-24 rounded-xl object-cover" />
          )}
          <p className="min-w-0 flex-[1_1_200px] text-sm break-words"><b>{p.title}</b><br />{p.kind} by {name(p.author)} · {p.chapter}</p>
          <Button onClick={() => update((s) => reviewPost(s, p.id, "approved"))}>Approve</Button>
          <Button look="secondary" onClick={() => update((s) => reviewPost(s, p.id, "hidden"))}>Hide</Button>
        </Card>
      ))}
      {replies.map(({ p, r }) => (
        <Card key={r.id} className="flex-row! flex-wrap items-center">
          <p className="min-w-0 flex-[1_1_200px] text-sm break-words"><b>Reply by {name(r.author)}</b> to “{p.title}”<br />{r.body}</p>
          <Button onClick={() => update((s) => reviewReply(s, p.id, r.id, "approved"))}>Approve</Button>
          <Button look="secondary" onClick={() => update((s) => reviewReply(s, p.id, r.id, "hidden"))}>Hide</Button>
        </Card>
      ))}
      <details className="rounded-2xl border border-portal-line bg-portal-surface px-4 py-3 text-sm">
        <summary className={`cursor-pointer font-extrabold ${focusRing}`}>Posts that are showing ({live.length})</summary>
        <ul className="mt-2 flex flex-col gap-2">
          {live.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3">
              <span>{p.title} · {name(p.author)}</span>
              <Button look="secondary" onClick={() => update((s) => reviewPost(s, p.id, "hidden"))}>Hide</Button>
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}

export function Shelters({ state }: { state: State }) {
  return (
    <>
      <p className="text-xs text-portal-muted">Shelter requests aren&apos;t split by chapter.</p>
      <Table head={["Organization", "Type", "Children", "Accepts handmade", "Needed by", "Status"]} empty={state.shelters.length === 0}>
        {state.shelters.map((x) => (
          <tr key={x.id}>
            <Cell><b>{x.organization}</b></Cell>
            <Cell>{x.type}</Cell>
            <Cell>{x.children} · {x.ages}</Cell>
            <Cell>{x.handmade}</Cell>
            <Cell>{x.neededBy ? shortDate(x.neededBy) : "No date"}</Cell>
            <Cell>
              <select aria-label={`Status for ${x.organization}`} value={x.status} onChange={(e) => update((s) => setShelterStatus(s, x.id, e.target.value as ShelterStatus))} className={`${field} w-auto! text-sm font-bold`}>
                {shelterStatuses.map((status) => <option key={status}>{status}</option>)}
              </select>
            </Cell>
          </tr>
        ))}
      </Table>
    </>
  );
}

const noteTypes: [NoteType, string, string, string][] = [
  ["drop_off", "Drop-off day", "Add to calendar", "/portal/inbox"],
  ["fundraiser", "Fundraiser", "Donate or share", "/donate"],
  ["event", "Event", "Add to calendar", "/portal/inbox"],
  ["message", "Custom message", "Read", "/portal/inbox"],
];

export function Compose() {
  const [type, setType] = useState<NoteType>("drop_off");
  const [to, setTo] = useState("all");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [date, setDate] = useState("");
  const [sent, setSent] = useState(false);
  const dated = type === "drop_off" || type === "event";
  return (
    <details className="rounded-2xl border border-portal-line bg-portal-surface px-4 py-3">
      <summary className={`cursor-pointer text-sm font-extrabold ${focusRing}`}>Write a notification</summary>
      <form className="mt-3 flex flex-col gap-3 text-sm font-bold" onSubmit={(e) => {
        e.preventDefault();
        const [, , label, href] = noteTypes.find((t) => t[0] === type)!;
        update((s) => notify(s, { to, type, title: title.trim(), body: body.trim(), eventDate: dated && date ? date : undefined, action: { label: dated && !date ? "Read" : label, href } }));
        setTitle(""); setBody(""); setDate(""); setSent(true);
      }}>
        <div role="group" aria-label="Kind" className="flex flex-wrap gap-1.5">
          {noteTypes.map(([value, label]) => <Chip key={value} selected={value === type} onClick={() => setType(value)}>{label}</Chip>)}
        </div>
        <label className="flex flex-col gap-1">Send to
          <select value={to} onChange={(e) => setTo(e.target.value)} className={field}>
            <option value="all">All volunteers</option>
            {chapterNames.map((c) => <option key={c}>{c}</option>)}
            <option value={ME}>Maya (you)</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">Title<input required maxLength={120} value={title} onChange={(e) => { setTitle(e.target.value); setSent(false); }} className={field} /></label>
        <label className="flex flex-col gap-1">Message<textarea required maxLength={1000} rows={3} value={body} onChange={(e) => setBody(e.target.value)} className={`${field} py-2`} /></label>
        {dated && <label className="flex flex-col gap-1">Date<input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={field} /></label>}
        <Button type="submit" className="self-start">Send notification</Button>
        <p role="status" className="text-portal-mint-ink">{sent && "Sent (prototype: it appears in the sample inbox)."}</p>
      </form>
    </details>
  );
}
