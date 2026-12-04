"use client";
// Owner: Megan. Plushie wall, resources and questions. Only first names and
// chapters are shown, and everything new waits for an officer.
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { FaceArt } from "@/components/volunteer/art";
import { DemoBar } from "@/components/volunteer/demo-bar";
import { Icon } from "@/components/volunteer/icons";
import { Button, Card, Chip, EmptyState, Skeleton, StatusPill, button, focusRing, heading, pageTitle, textLink } from "@/components/volunteer/ui";
import { ME, type State } from "@/lib/volunteer/game";
import { addReply, askQuestion, sharePhoto, toggleCheer, toggleSave, type Post, type ResourceType } from "@/lib/volunteer/social";
import { saveMark, savePost, savePostReply } from "@/lib/volunteer/live-actions";
import { withPhoto } from "@/lib/volunteer/photo";
import { perform, useDemo, useLive } from "@/lib/volunteer/store";

const tabs = [["wall", "Plushie wall"], ["resources", "Resources"], ["ask", "Community chat"]] as const;
const who = (x: { author: string; name?: string }) => x.name ?? (x.author === ME ? "You" : x.author);
const visible = (p: Post) => p.status === "approved" || (p.author === ME && p.status === "pending");
const input = `min-h-12 w-full min-w-0 rounded-xl border-[1.5px] border-portal-line bg-portal-surface px-3.5 text-base ${focusRing}`;

// Shrinks a photo so it fits in the browser's storage. Redrawing it also
// drops hidden details like where it was taken.
async function shrink(file: File) {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, 480 / Math.max(picture.width, picture.height));
  const canvas = Object.assign(document.createElement("canvas"), { width: picture.width * scale, height: picture.height * scale });
  canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

export function Community() {
  const state = useDemo();
  const live = useLive();
  const asked = useSearchParams().get("tab");
  const [picked, setPicked] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  if (!state) return <Skeleton />;
  const tab = picked ?? (tabs.some(([id]) => id === asked) ? asked : "wall");

  return (
    <>
      <DemoBar />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className={pageTitle}>Community</h1>
          <p className="text-sm text-portal-muted">Makers across Berkeley, Temple City and New York{!live && " (sample)"}</p>
        </div>
        <Button data-tour="share" aria-expanded={sharing} onClick={() => setSharing(!sharing)}>Share my plushie</Button>
      </div>
      {sharing && <ShareForm />}
      <div role="group" aria-label="Community sections" className="flex flex-wrap gap-1.5 border-b border-portal-line">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" data-tour={`tab-${id}`} aria-pressed={tab === id} onClick={() => setPicked(id)}
            className={`min-h-11 cursor-pointer border-b-3 px-3.5 text-[15px] font-extrabold ${focusRing} ${tab === id ? "border-portal-blue text-portal-blue-dark" : "border-transparent text-portal-muted"}`}>
            {label}
          </button>
        ))}
      </div>
      {tab === "wall" && <Wall state={state} />}
      {tab === "resources" && <Resources state={state} />}
      {tab === "ask" && <Questions state={state} />}
      <p className="text-xs text-portal-faint">Posts show first names and chapter only. Officers review photos and posts before they appear.</p>
    </>
  );
}

function ShareForm() {
  const [title, setTitle] = useState("");
  const [image, setImage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <Card>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Plushie name
        <input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} className={input} />
      </label>
      <label className={`${button("secondary")} cursor-pointer focus-within:outline-2 focus-within:outline-portal-blue`}>
        {image ? "Photo ready. Choose another" : "Choose a photo"}
        <input type="file" accept="image/*" className="sr-only" onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try { setImage(await shrink(file)); setFile(file); setMessage(""); } catch { setMessage("Couldn't open that photo. Try another."); }
        }} />
      </label>
      <p className="text-xs text-portal-muted">Show the plushie only: no faces, names or school logos.</p>
      <Button disabled={sending || !title.trim() || !image} onClick={async () => {
        setSending(true);
        const ok = await perform((s) => sharePhoto(s, title, image), () => withPhoto(file, (path) => savePost("photo", title, path)));
        setSending(false);
        if (ok) { setTitle(""); setImage(""); setFile(null); setMessage("Photo sent for review"); }
      }}>Send for review</Button>
      <p role="status" className="text-sm font-extrabold text-portal-mint-ink">{message}</p>
    </Card>
  );
}

function Wall({ state }: { state: State }) {
  const posts = state.posts.filter((p) => p.kind === "photo" && visible(p));
  if (posts.length === 0) return <EmptyState title="No plushies yet" text="Be the first to share one." />;
  return (
    <ul className="grid grid-cols-2 gap-3 desk:grid-cols-3 desk:gap-4">
      {posts.map((p) => (
        <li key={p.id} className="flex flex-col overflow-hidden rounded-[20px] border border-portal-line bg-portal-surface">
          {p.image ? (
            // A photo kept in this browser, so there is nothing for Next to optimize.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.image} alt={p.alt ?? p.title} loading="lazy" className="aspect-square w-full object-cover" />
          ) : (
            <div className="flex h-40 flex-col items-center justify-center gap-1 bg-portal-lavender"><FaceArt className="size-16" /><span className="text-xs font-bold text-portal-muted">Sample: volunteer&apos;s photo</span></div>
          )}
          <div className="flex flex-col gap-1.5 px-3.5 py-3">
            <h2 className="text-[15px] font-extrabold">{p.title}</h2>
            <p className="text-[13px] text-portal-muted">{who(p)}{p.chapter && ` · ${p.chapter}`}</p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              {p.status === "pending" ? <StatusPill tone="butter">Waiting for review</StatusPill> : <span className="text-xs font-extrabold text-portal-blue">{p.tag}</span>}
              {p.status === "approved" && !p.gallery && (
                <button type="button" aria-pressed={!!p.cheered} aria-label={`Cheer ${p.title}, ${p.cheers} cheers`} onClick={() => perform((s) => toggleCheer(s, p.id), () => saveMark(p.id, "cheer"))}
                  className={`flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] px-3 text-[13px] font-extrabold text-portal-pink-ink ${focusRing} ${p.cheered ? "border-portal-pink-strong bg-portal-pink" : "border-portal-line"}`}>
                  <Icon name="heart" className={`size-4 ${p.cheered ? "fill-portal-pink-strong" : ""}`} />{p.cheers}
                </button>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

const kinds: [string, ResourceType | null][] = [["All", null], ["Videos", "video"], ["Free patterns", "pattern"], ["Tips", "tip"]];

function Resources({ state }: { state: State }) {
  const [kind, setKind] = useState<ResourceType | null>(null);
  const posts = state.posts.filter((p) => p.kind === "resource" && p.status === "approved" && (!kind || p.resource === kind));
  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Kind" className="flex flex-wrap gap-1.5">
        {kinds.map(([label, value]) => <Chip key={label} selected={kind === value} onClick={() => setKind(value)}>{label}</Chip>)}
      </div>
      {posts.length === 0 && <EmptyState title="Nothing here yet" text="Try another filter." />}
      {posts.map((p) => (
        <Card key={p.id} className="flex-row! flex-wrap items-center">
          <span className="grid size-11 place-items-center rounded-xl bg-portal-butter text-[11px] font-extrabold uppercase">{p.resource === "pattern" ? "PDF" : p.resource}</span>
          <div className="min-w-0 flex-[1_1_220px]">
            <p className="text-[15px] font-extrabold">{p.url ? <a href={p.url} target="_blank" rel="noreferrer" className={textLink}>{p.title}</a> : p.title}</p>
            <p className="text-[13px] text-portal-muted">Shared by {who(p)} · {p.saves} saves</p>
          </div>
          <Button look="secondary" aria-pressed={!!p.saved} className={p.saved ? "bg-portal-mint!" : ""} onClick={() => perform((s) => toggleSave(s, p.id), () => saveMark(p.id, "save"))}>{p.saved ? "Saved" : "Save"}</Button>
        </Card>
      ))}
    </div>
  );
}

function Questions({ state }: { state: State }) {
  const [text, setText] = useState("");
  const [posted, setPosted] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <Card data-tour="chat" className="flex-row! flex-wrap">
        <input aria-label="Write a message" value={text} maxLength={120} onChange={(e) => { setText(e.target.value); setPosted(false); }} placeholder="Say hi, share a tip or ask a question" className={`${input} flex-[1_1_240px]`} />
        <Button disabled={!text.trim()} onClick={async () => { if (await perform((s) => askQuestion(s, text), () => savePost("question", text))) { setText(""); setPosted(true); } }}>Post to the community</Button>
        <p role="status" className="w-full text-sm font-extrabold text-portal-mint-ink">{posted && "Sent! Everyone sees it once an officer approves it."}</p>
      </Card>
      {state.posts.filter((p) => p.kind === "question" && visible(p)).map((p) => <Question key={p.id} post={p} />)}
    </div>
  );
}

function Question({ post }: { post: Post }) {
  const [reply, setReply] = useState("");
  const replies = post.replies.filter((r) => r.status === "approved" || (r.author === ME && r.status === "pending"));
  return (
    <Card>
      <h2 className={`${heading} text-base`}>{post.title}</h2>
      <p className="text-[13px] text-portal-muted">
        {who(post)} · {post.chapter} · {replies.length} {replies.length === 1 ? "reply" : "replies"}
        {post.status === "pending" && " · waiting for review"}
      </p>
      {replies.map((r) => (
        <p key={r.id} className={`rounded-xl px-3 py-2.5 text-sm break-words ${r.officer ? "bg-portal-blue-tint" : "bg-portal-bg"}`}>
          <b>{who(r)}{r.officer ? " (officer answer)" : r.level && ` (${r.level})`}:</b> {r.body}
          {r.status === "pending" && <span className="text-xs text-portal-muted"> · waiting for review</span>}
        </p>
      ))}
      {post.status === "approved" && (
        <form className="flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); if (await perform((s) => addReply(s, post.id, reply), () => savePostReply(post.id, reply))) setReply(""); }}>
          <input aria-label={`Reply to: ${post.title}`} value={reply} maxLength={1000} onChange={(e) => setReply(e.target.value)} placeholder="Write a reply" className={`${input} flex-[1_1_200px]`} />
          <Button type="submit" look="secondary" disabled={!reply.trim()}>Reply</Button>
        </form>
      )}
    </Card>
  );
}
