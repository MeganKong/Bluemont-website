"use client";
// Owner: Megan. Officer controls for what volunteers see: kit materials, the
// rewards shop and shared resources. These work on real data only.
import { useState } from "react";
import { Button, Card, Chip, EmptyState, focusRing, heading } from "@/components/volunteer/ui";
import { saveChallenge, saveChallengeDone, saveChallengeEnded, saveMaterials, saveMentor, saveResource, saveReview, saveReward } from "@/lib/volunteer/live-actions";
import { materials, projects } from "@/lib/volunteer/projects";
import { perform, useLive } from "@/lib/volunteer/store";

const field = `min-h-11 w-full min-w-0 rounded-xl border-[1.5px] border-portal-line bg-portal-surface px-3 text-base ${focusRing}`;

function useOfficer() {
  const live = useLive();
  return live?.officer ? live : null;
}
const notHere = <EmptyState title="Sign in as an officer" text="These controls change real data, so they're off in practice mode and for chapter leads." />;
// Nothing to change in practice data: these screens only show when signed in.
const save = (action: Parameters<typeof perform>[1]) => perform((s) => s, action);

export function Materials() {
  const live = useOfficer();
  const [slug, setSlug] = useState(projects[0].slug);
  if (!live) return notHere;
  return (
    <>
      <div role="group" aria-label="Project" className="flex flex-wrap gap-1.5">
        {projects.map((p) => <Chip key={p.slug} selected={p.slug === slug} onClick={() => setSlug(p.slug)}>{p.title}</Chip>)}
      </div>
      <MaterialsForm key={slug} slug={slug} saved={live.materials[slug] ?? materials} />
    </>
  );
}

function MaterialsForm({ slug, saved }: { slug: string; saved: string[][] }) {
  const [text, setText] = useState(saved.map(([name, what]) => `${name}: ${what}`).join("\n"));
  const [done, setDone] = useState(false);
  const rows = text.split("\n").map((l) => l.trim()).filter(Boolean).map((l): [string, string] => {
    const at = l.indexOf(":");
    return at > 0 ? [l.slice(0, at).trim(), l.slice(at + 1).trim()] : ["Also", l];
  });
  return (
    <Card>
      <h2 className={`${heading} text-lg`}>What&apos;s in this kit</h2>
      <label className="flex flex-col gap-1 text-sm font-bold">
        One item per line, like “Yarn: 1 ball, any color”
        <textarea rows={8} maxLength={2000} value={text} onChange={(e) => { setText(e.target.value); setDone(false); }} className={`${field} py-2 font-normal`} />
      </label>
      <Button className="self-start" disabled={!rows.length} onClick={async () => setDone(await save(() => saveMaterials(slug, rows)))}>Save materials</Button>
      <p role="status" className="text-sm font-extrabold text-portal-mint-ink">{done && "Saved. Volunteers see this on the project page."}</p>
    </Card>
  );
}

export function Shop() {
  const live = useOfficer();
  const [name, setName] = useState("");
  const [cost, setCost] = useState("");
  if (!live) return notHere;
  return (
    <>
      {live.rewards.map((r) => <RewardRow key={`${r.name}-${r.cost}-${r.active}`} reward={r} />)}
      <Card>
        <h2 className={`${heading} text-lg`}>Add a reward</h2>
        <label className="flex flex-col gap-1 text-sm font-bold">Name<input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} className={field} /></label>
        <label className="flex flex-col gap-1 text-sm font-bold">Points<input type="number" min={1} value={cost} onChange={(e) => setCost(e.target.value)} className={field} /></label>
        <Button className="self-start" disabled={!name.trim() || !cost} onClick={async () => { if (await save(() => saveReward(name, Number(cost), true))) { setName(""); setCost(""); } }}>Add reward</Button>
      </Card>
    </>
  );
}

function RewardRow({ reward }: { reward: { name: string; cost: number; active: boolean } }) {
  const [cost, setCost] = useState(String(reward.cost));
  return (
    <Card className="flex-row! flex-wrap items-center">
      <p className="min-w-0 flex-[1_1_200px] text-sm font-extrabold">{reward.name}{!reward.active && " (hidden)"}</p>
      <input type="number" min={1} aria-label={`Points for ${reward.name}`} value={cost} onChange={(e) => setCost(e.target.value)} className={`${field} w-28!`} />
      <Button disabled={Number(cost) === reward.cost} onClick={() => save(() => saveReward(reward.name, Number(cost), reward.active))}>Save</Button>
      <Button look="secondary" onClick={() => save(() => saveReward(reward.name, reward.cost, !reward.active))}>{reward.active ? "Hide" : "Show"}</Button>
    </Card>
  );
}

export function Resources() {
  const live = useOfficer();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("tip");
  const [url, setUrl] = useState("");
  if (!live) return notHere;
  return (
    <>
      <Card>
        <h2 className={`${heading} text-lg`}>Share a resource</h2>
        <div role="group" aria-label="Kind" className="flex flex-wrap gap-1.5">
          {[["tip", "Tip"], ["video", "Video"], ["pattern", "Free pattern"]].map(([value, text]) => <Chip key={value} selected={kind === value} onClick={() => setKind(value)}>{text}</Chip>)}
        </div>
        <label className="flex flex-col gap-1 text-sm font-bold">Title<input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} className={field} /></label>
        <label className="flex flex-col gap-1 text-sm font-bold">Link (optional)<input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" className={field} /></label>
        <Button className="self-start" disabled={!title.trim()} onClick={async () => { if (await save(() => saveResource(title, kind, url.trim()))) { setTitle(""); setUrl(""); } }}>Share</Button>
      </Card>
      {live.posts.filter((p) => p.kind === "resource" && p.status === "approved").map((p) => (
        <Card key={p.id} className="flex-row! flex-wrap items-center justify-between">
          <p className="text-sm break-words">{p.title}</p>
          <Button look="secondary" onClick={() => save(() => saveReview("community_posts", p.id, "hidden"))}>Hide</Button>
        </Card>
      ))}
    </>
  );
}

export function Challenges() {
  const live = useOfficer();
  const [title, setTitle] = useState("");
  const [about, setAbout] = useState("");
  const [ends, setEnds] = useState("");
  const [mentor, setMentor] = useState("");
  const [beginner, setBeginner] = useState("");
  const [done, setDone] = useState(false);
  if (!live) return notHere;
  const people = live.people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>);
  return (
    <>
      {live.challenges.map((c) => (
        <Card key={c.id}>
          <h2 className={`${heading} text-lg`}>{c.title}</h2>
          <p className="text-sm text-portal-muted">{c.description} Ends {c.endsOn}.</p>
          {live.entries.filter((e) => e.challenge === c.id).map((e) => (
            <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <b>{e.name}</b>
              <Button onClick={() => save(() => saveChallengeDone(e.id))}>Finished it (+75)</Button>
            </div>
          ))}
          <Button look="ghost" className="self-start" onClick={() => { if (window.confirm(`End "${c.title}"?`)) save(() => saveChallengeEnded(c.id)); }}>End challenge</Button>
        </Card>
      ))}
      <Card>
        <h2 className={`${heading} text-lg`}>Start a challenge</h2>
        <label className="flex flex-col gap-1 text-sm font-bold">Name<input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} className={field} /></label>
        <label className="flex flex-col gap-1 text-sm font-bold">What to make<input value={about} maxLength={300} onChange={(e) => setAbout(e.target.value)} className={field} /></label>
        <label className="flex flex-col gap-1 text-sm font-bold">Ends on<input type="date" value={ends} onChange={(e) => setEnds(e.target.value)} className={field} /></label>
        <Button className="self-start" disabled={!title.trim() || !about.trim() || !ends} onClick={async () => { if (await save(() => saveChallenge(title, about, ends))) { setTitle(""); setAbout(""); setEnds(""); } }}>Start challenge</Button>
      </Card>
      <Card>
        <h2 className={`${heading} text-lg`}>Mentor points (+50)</h2>
        <label className="flex flex-col gap-1 text-sm font-bold">Mentor<select value={mentor} onChange={(e) => { setMentor(e.target.value); setDone(false); }} className={field}><option value="">Choose</option>{people}</select></label>
        <label className="flex flex-col gap-1 text-sm font-bold">Beginner they helped finish<select value={beginner} onChange={(e) => { setBeginner(e.target.value); setDone(false); }} className={field}><option value="">Choose</option>{people}</select></label>
        <Button className="self-start" disabled={!mentor || !beginner || mentor === beginner} onClick={async () => setDone(await save(() => saveMentor(mentor, beginner)))}>Award points</Button>
        <p role="status" className="text-sm font-extrabold text-portal-mint-ink">{done && "Points awarded."}</p>
      </Card>
    </>
  );
}
