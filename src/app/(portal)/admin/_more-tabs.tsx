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
import { saveAnnouncement, saveCallDone, saveReply, saveReview, saveShelterStatus, saveThreadClosed, savePostReply, removeAnnouncement } from "@/lib/volunteer/live-actions";
import { perform, useLive } from "@/lib/volunteer/store";
import { Cell, Table } from "./_table";

const name = (volunteer: string) => (volunteer === ME ? "Maya (you)" : volunteer);
const field = `min-h-11 w-full min-w-0 rounded-xl border-[1.5px] border-portal-line bg-portal-surface px-3 text-base ${focusRing}`;
const inChapter = (chapter: string) => (x: { chapter: string }) => chapter === "All" || x.chapter === chapter;

export function Messages({ state, chapter }: { state: State; chapter: string }) {
  const live = useLive();
  const readOnly = !!live && !live.officer;
  const threads = state.threads.filter((t) => t.open).filter(inChapter(chapter));
  const calls = state.calls.filter((c) => !c.done).filter(inChapter(chapter));
  return (
    <>
      {calls.map((c) => (
        <Card key={c.id} className="flex-row! flex-wrap items-center justify-between">
          <p className="text-sm"><b>{c.name ?? name(c.volunteer)}</b> ({c.chapter}) asked for a 10-minute call · {shortDate(c.date)}</p>
          {!readOnly && <Button onClick={() => perform((s) => finishCall(s, c.id), () => saveCallDone(c.id))}>Call done</Button>}
        </Card>
      ))}
      {threads.length === 0 && calls.length === 0 && <EmptyState title="All caught up" text="No open messages or call requests." />}
      {threads.map((t) => (
        <Card key={t.id}>
          <h2 className={`${heading} text-base`}>{t.name ?? name(t.volunteer)} · {topics[t.topic].label}</h2>
          <p className="text-xs text-portal-muted">{t.chapter} · goes to {topics[t.topic].goesTo}</p>
          {t.messages.map((m, i) => (
            <p key={i} className={`rounded-xl px-3 py-2 text-sm break-words ${m.officer ? "bg-portal-sand" : "bg-portal-blue-tint"}`}>
              <b>{m.officer ? m.from : (t.name ?? name(t.volunteer))}:</b> {m.body}
              {m.photo && <a href={m.photo} target="_blank" rel="noreferrer" className="ml-2 font-bold underline">See photo</a>}
            </p>
          ))}
          {!readOnly && (
            <>
              <ReplyBox onSend={(body) => perform((s) => officerReply(s, t.id, body, "Test Officer"), () => saveReply(t.id, body))} />
              <Button look="ghost" className="self-start" onClick={() => perform((s) => closeThread(s, t.id), () => saveThreadClosed(t.id))}>Close conversation</Button>
            </>
          )}
        </Card>
      ))}
    </>
  );
}

function ReplyBox({ onSend }: { onSend: (body: string) => Promise<boolean> }) {
  const [text, setText] = useState("");
  return (
    <form className="flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); if (await onSend(text)) setText(""); }}>
      <input aria-label="Your reply" value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} placeholder="Write a reply" className={`${field} flex-[1_1_220px]`} />
      <Button type="submit" disabled={!text.trim()}>Send reply</Button>
    </form>
  );
}

export function CommunityReview({ state, chapter }: { state: State; chapter: string }) {
  const session = useLive();
  const posts = state.posts.filter((p) => !p.gallery).filter(inChapter(chapter));
  const readOnly = !!session && !session.officer;
  const judge = (id: string, status: "approved" | "hidden") => perform((s) => reviewPost(s, id, status), () => saveReview("community_posts", id, status));
  const judgeReply = (post: string, id: string, status: "approved" | "hidden") => perform((s) => reviewReply(s, post, id, status), () => saveReview("post_replies", id, status));
  if (readOnly) return <EmptyState title="Officers review posts" text="Ask an officer if something needs attention." />;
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
          <p className="min-w-0 flex-[1_1_200px] text-sm break-words"><b>{p.title}</b><br />{p.kind === "question" ? "chat message" : p.kind} by {p.name ?? name(p.author)} · {p.chapter}</p>
          <Button onClick={() => judge(p.id, "approved")}>Approve</Button>
          <Button look="secondary" onClick={() => judge(p.id, "hidden")}>Hide</Button>
        </Card>
      ))}
      {replies.map(({ p, r }) => (
        <Card key={r.id} className="flex-row! flex-wrap items-center">
          <p className="min-w-0 flex-[1_1_200px] text-sm break-words"><b>Reply by {r.name ?? name(r.author)}</b> to “{p.title}”<br />{r.body}</p>
          <Button onClick={() => judgeReply(p.id, r.id, "approved")}>Approve</Button>
          <Button look="secondary" onClick={() => judgeReply(p.id, r.id, "hidden")}>Hide</Button>
        </Card>
      ))}
      {session && state.posts.filter((p) => p.kind === "question" && p.status === "approved").map((p) => (
        <Card key={`answer-${p.id}`}>
          <p className="text-sm break-words"><b>Chat:</b> {p.title} ({p.replies.length} replies)</p>
          <ReplyBox onSend={(body) => perform((s) => s, () => savePostReply(p.id, body))} />
        </Card>
      ))}
      <details className="rounded-2xl border border-portal-line bg-portal-surface px-4 py-3 text-sm">
        <summary className={`cursor-pointer font-extrabold ${focusRing}`}>Posts that are showing ({live.length})</summary>
        <ul className="mt-2 flex flex-col gap-2">
          {live.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3">
              <span>{p.title} · {p.name ?? name(p.author)}</span>
              <Button look="secondary" onClick={() => judge(p.id, "hidden")}>Hide</Button>
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}

export function Shelters({ state }: { state: State }) {
  const live = useLive();
  if (live && !live.officer) return <EmptyState title="Officers handle shelter requests" text="Ask an officer if you can help." />;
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
              <select aria-label={`Status for ${x.organization}`} value={x.status} onChange={(e) => { const status = e.target.value as ShelterStatus; perform((s) => setShelterStatus(s, x.id, status), () => saveShelterStatus(x.id, status)); }} className={`${field} w-auto! text-sm font-bold`}>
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
  const live = useLive();
  const [type, setType] = useState<NoteType>("drop_off");
  const [to, setTo] = useState("all");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [date, setDate] = useState("");
  const [sent, setSent] = useState(false);
  const dated = type === "drop_off" || type === "event";
  if (live && !live.officer) return null;
  return (
    <details className="rounded-2xl border border-portal-line bg-portal-surface px-4 py-3">
      <summary className={`cursor-pointer text-sm font-extrabold ${focusRing}`}>Post an announcement</summary>
      <form className="mt-3 flex flex-col gap-3 text-sm font-bold" onSubmit={async (e) => {
        e.preventDefault();
        const [, , label, href] = noteTypes.find((t) => t[0] === type)!;
        const eventDate = dated && date ? date : undefined;
        const action = { label: dated && !date ? "Read" : label, href };
        const ok = await perform(
          (s) => notify(s, { to, type, title: title.trim(), body: body.trim(), eventDate, action }),
          () => saveAnnouncement({ to, type, title, body, eventDate, ...action }),
        );
        if (ok) { setTitle(""); setBody(""); setDate(""); setSent(true); }
      }}>
        <div role="group" aria-label="Kind" className="flex flex-wrap gap-1.5">
          {noteTypes.map(([value, label]) => <Chip key={value} selected={value === type} onClick={() => setType(value)}>{label}</Chip>)}
        </div>
        <label className="flex flex-col gap-1">Send to
          <select value={to} onChange={(e) => setTo(e.target.value)} className={field}>
            <option value="all">All volunteers</option>
            {chapterNames.map((c) => <option key={c}>{c}</option>)}
            {live ? live.people.map((p) => <option key={p.id} value={`person:${p.id}`}>{p.name}</option>) : <option value={ME}>Maya (you)</option>}
          </select>
        </label>
        <label className="flex flex-col gap-1">Title<input required maxLength={120} value={title} onChange={(e) => { setTitle(e.target.value); setSent(false); }} className={field} /></label>
        <label className="flex flex-col gap-1">Message<textarea required maxLength={1000} rows={3} value={body} onChange={(e) => setBody(e.target.value)} className={`${field} py-2`} /></label>
        {dated && <label className="flex flex-col gap-1">Date<input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={field} /></label>}
        <Button type="submit" className="self-start">Send notification</Button>
        {live && live.sent.length > 0 && (
          <ul className="flex flex-col gap-1 border-t border-portal-line pt-2 font-normal">
            {live.sent.map((n) => (
              <li key={n.id} className="flex items-center justify-between gap-2">
                <span className="break-words">{n.title} · {n.to} · {shortDate(n.date)}</span>
                <Button look="ghost" onClick={() => { if (window.confirm(`Remove "${n.title}" from inboxes?`)) perform((s) => s, () => removeAnnouncement(n.id)); }}>Remove</Button>
              </li>
            ))}
          </ul>
        )}
        <p role="status" className="text-portal-mint-ink">{sent && (live ? "Sent. It's in volunteers' inboxes now." : "Sent (practice: it appears in the sample inbox).")}</p>
      </form>
    </details>
  );
}
