"use client";
// Owner: Megan. One project: video, steps, "I did it!" and "Feeling stuck?".
import Link from "next/link";
import { useCallback, useState } from "react";
import { ProjectPicture } from "@/components/volunteer/art";
import { Toast } from "@/components/volunteer/choices";
import { DemoBar } from "@/components/volunteer/demo-bar";
import { Icon } from "@/components/volunteer/icons";
import { Button, Card, ProgressBar, Skeleton, button, focusRing, heading, pageTitle, textLink } from "@/components/volunteer/ui";
import { points } from "@/lib/volunteer/config";
import { ME, advanceMyKit, balance, completeStep, isUnlocked, stepsDone } from "@/lib/volunteer/game";
import { clock, materials, projectBySlug, type Project, type Step } from "@/lib/volunteer/projects";
import { saveKitAdvance, saveStep } from "@/lib/volunteer/live-actions";
import { withPhoto } from "@/lib/volunteer/photo";
import { perform, useDemo, useLive } from "@/lib/volunteer/store";

export function ProjectView({ slug }: { slug: string }) {
  const state = useDemo();
  const live = useLive();
  const [saving, setSaving] = useState(false);
  const project = projectBySlug(slug)!;
  const [viewing, setViewing] = useState<number | null>(null); // null = current step
  const [photo, setPhoto] = useState<File | null>(null);
  const [stuck, setStuck] = useState(false);
  const [left, setLeft] = useState(false);
  const [toast, setToast] = useState("");
  const clearToast = useCallback(() => setToast(""), []);
  if (!state) return <Skeleton />;

  const total = project.steps.length;
  const done = stepsDone(state, slug);
  const finished = done >= total;
  const unlocked = isUnlocked(state, slug);
  const shown = Math.min(viewing ?? done, total - 1);
  const step = project.steps[shown];
  const percent = Math.round((done / total) * 100);
  const kit = state.kits.find((k) => k.volunteer === ME && k.slug === slug);
  const videoId = step.video ?? (left && project.youtubeIdLeft ? project.youtubeIdLeft : project.youtubeId);

  async function sendToKid(id: string, status: string) {
    setSaving(true);
    // A received kit moves to "In progress" first, then "Finished".
    await perform(
      (s) => advanceMyKit(status === "received" ? advanceMyKit(s, id) : s, id, !!photo),
      async () => {
        if (status === "received") {
          const started = await saveKitAdvance(id, "received");
          if (started.error) return started;
        }
        return withPhoto(photo, (path) => saveKitAdvance(id, "in_progress", path));
      },
    );
    setPhoto(null);
    setSaving(false);
  }

  async function didIt() {
    const added = !!photo;
    const last = done + 1 === total;
    setSaving(true);
    const saved = await perform((s) => completeStep(s, slug, added), () => withPhoto(photo, (path) => saveStep(slug, done + 1, path)));
    setSaving(false);
    if (!saved) return;
    const gained = points.step + (added ? points.progressPhoto : 0);
    setToast(last ? `Plushie finished! +${gained + (project.track === "warmup" ? points.warmUp : points.finishPlushie)}` : `Step done! +${gained}`);
    setPhoto(null);
    setStuck(false);
    setViewing(null);
  }

  return (
    <>
      <DemoBar />
      <Link href="/portal/learn" className={`${textLink} self-start py-2 text-sm`}>‹ Adventure Map</Link>

      <header className="flex flex-wrap items-center gap-4">
        <ProjectPicture project={project} className="size-24" />
        <div className="min-w-0 flex-[1_1_200px]">
          <h1 className={pageTitle}>{project.title}</h1>
          <p className="text-sm text-portal-muted">{project.line}</p>
        </div>
        <div className="flex w-full flex-col gap-1.5 desk:w-64">
          <p className="text-[13px] font-extrabold">{project.plushie} is {percent}% done</p>
          <ProgressBar value={percent} label={`${project.title} progress`} />
        </div>
      </header>

      <div className="flex flex-col gap-4 desk:flex-row desk:items-start desk:gap-5">
        <div className="flex min-w-0 flex-[2] flex-col gap-4">
          {!unlocked ? (
            <Card className="items-center text-center">
              <Icon name="lock" className="size-8" />
              <p>Finish the project before this one to unlock it.</p>
              <Link href="/portal/learn" className={button("secondary")}>Back to the map</Link>
            </Card>
          ) : finished && viewing === null ? (
            <section className="flex flex-col items-center gap-3 rounded-[20px] bg-portal-mint p-6 text-center text-portal-mint-ink">
              <h2 className={`${heading} text-2xl`}>{project.plushie} is finished!</h2>
              <p className="text-sm">
                +{project.track === "warmup" ? points.warmUp : points.finishPlushie} pts for finishing. Donate {project.plushie} for +{points.donated} more.
              </p>
              {kit && (kit.status === "received" || kit.status === "in_progress") ? (
                <>
                  <PhotoPicker label="Add a finished photo (optional)" file={photo} onPick={setPhoto} />
                  <Button className="w-full bg-portal-mint-ink!" disabled={saving} onClick={() => sendToKid(kit.id, kit.status)}>
                    Send {project.plushie} to a kid
                  </Button>
                </>
              ) : (
                <Link href="/portal/plushies" className={`${button("primary")} bg-portal-mint-ink!`}>Go to My Plushies</Link>
              )}
            </section>
          ) : (
            <Card>
              <Video project={project} id={videoId} step={step} />
              {project.youtubeIdLeft && (
                <Button look="secondary" className="self-start" aria-pressed={left} onClick={() => setLeft(!left)}>
                  {left ? "Show right-handed video" : "Left-handed? Switch video"}
                </Button>
              )}
              <h2 className={`${heading} text-xl`}>Step {shown + 1}: {step.title}</h2>
              <p className="rounded-xl bg-portal-butter px-3.5 py-3 text-sm text-portal-butter-ink"><b>Tip:</b> {step.tip}</p>
              {shown === done && !finished ? (
                <>
                  <Button data-tour="did-it" className="min-h-12 text-base" disabled={saving} onClick={didIt}>I did it! +{points.step} pts</Button>
                  <PhotoPicker label={`Add photo (+${points.progressPhoto} pts)`} file={photo} onPick={setPhoto} />
                  <Button data-tour="stuck" look="ghost" className="bg-portal-pink text-portal-pink-ink!" aria-expanded={stuck} onClick={() => setStuck(!stuck)}>
                    Feeling stuck?
                  </Button>
                  {stuck && <Stuck id={videoId} step={step} />}
                </>
              ) : (
                <Button look="secondary" onClick={() => setViewing(null)}>{finished ? "Close" : "Back to my current step"}</Button>
              )}
            </Card>
          )}
          <p className="text-xs text-portal-faint">
            Video, pattern and pictures: <a href={project.creditUrl} target="_blank" rel="noreferrer" className="underline">{project.title} by {project.designer}</a> [{project.source}].
          </p>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <Card aria-labelledby="steps">
            <h2 id="steps" className={`${heading} text-lg`}>Steps</h2>
            <ol className="flex flex-col gap-1">
              {project.steps.map((s, i) => {
                const isDone = i < done;
                const on = unlocked && i === shown && !(finished && viewing === null);
                return (
                  <li key={s.title}>
                    <button
                      type="button"
                      disabled={!unlocked || i > done}
                      aria-current={on ? "step" : undefined}
                      onClick={() => { setViewing(i === done ? null : i); window.scrollTo({ top: 0 }); }}
                      className={`flex min-h-12 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left enabled:cursor-pointer ${focusRing} ${on ? "bg-portal-blue-tint" : ""}`}
                    >
                      <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-extrabold ${
                        isDone ? "bg-portal-mint text-portal-mint-ink" : i === done && unlocked ? "bg-portal-blue text-portal-surface" : "bg-portal-sand text-portal-muted"}`}>
                        {isDone ? "✓" : i + 1}
                      </span>
                      <span className="flex flex-col">
                        <span className={`text-sm font-extrabold ${i > done ? "text-portal-faint" : ""}`}>{s.title}</span>
                        <span className="text-xs text-portal-muted">
                          {isDone ? "Done" : !unlocked || i > done ? "Locked" : "Now"}
                          {` · ${s.video ? "part 2, " : ""}video starts at ${clock(s.at)}`}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </Card>
          {live?.myPhotos.some((p) => p.slug === slug) && (
            <Card aria-labelledby="photos">
              <h2 id="photos" className={`${heading} text-lg`}>Your photos</h2>
              <ul className="grid grid-cols-3 gap-2">
                {live.myPhotos.filter((p) => p.slug === slug).map((p) => (
                  <li key={p.url}>
                    {/* A private, short-lived link, so next/image can't cache it. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt={`Your progress photo for step ${p.step}`} className="aspect-square w-full rounded-xl object-cover" />
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Card aria-labelledby="materials">
            <h2 id="materials" className={`${heading} text-lg`}>Materials</h2>
            <ul className="flex flex-col gap-1.5 text-sm">
              {(live?.materials[slug] ?? materials).map(([name, text]) => <li key={name}><b>{name}:</b> {text}</li>)}
            </ul>
            <p className="rounded-[10px] bg-portal-lavender px-2.5 py-2 text-[13px] text-portal-lavender-deep">Swap freely. A purple pup is still a great pup!</p>
            <Link href="/portal/help?topic=kit" className={`${textLink} py-2 text-sm`}>Missing something? Ask for it</Link>
          </Card>
        </div>
      </div>
      <Toast message={toast} detail={`${balance(state)} pts`} onDone={clearToast} />
    </>
  );
}

function Video({ project, id, step }: { project: Project; id: string; step: Step }) {
  return (
    <figure data-tour="video" className="flex flex-col gap-1.5">
      <iframe
        key={`${id}-${step.at}`}
        src={`https://www.youtube-nocookie.com/embed/${id}?start=${step.at}`}
        title={`${project.title} tutorial: ${step.title}`}
        allow="encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="aspect-video w-full rounded-[14px] bg-portal-ink"
      />
      <figcaption className="text-xs text-portal-muted">
        <b>Real tutorial video</b> · YouTube · {project.designer} · starts at {clock(step.at)}
      </figcaption>
    </figure>
  );
}

// Signed in, the photo is uploaded when the step is saved. In practice mode
// nothing is uploaded.
function PhotoPicker({ label, file, onPick }: { label: string; file: File | null; onPick: (file: File | null) => void }) {
  return (
    <div data-tour="photo" className="flex flex-col gap-1">
      <label className={`${button("secondary")} cursor-pointer focus-within:outline-2 focus-within:outline-portal-blue`}>
        {file ? `Photo added: ${file.name.slice(0, 24)}` : label}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => onPick(e.target.files?.[0] ?? null)} />
      </label>
      <p className="text-center text-xs text-portal-muted">Photograph your crochet only: no faces, names or school logos.</p>
    </div>
  );
}

function Stuck({ id, step }: { id: string; step: Step }) {
  const row = `flex min-h-12 items-center rounded-xl bg-portal-surface px-3 text-sm font-extrabold ${focusRing}`;
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-portal-pink p-3.5">
      <p className="font-extrabold text-portal-pink-ink">No worries, everyone gets stuck. Try one of these:</p>
      <a href={`https://www.youtube.com/watch?v=${id}&t=${step.at}s`} target="_blank" rel="noreferrer" className={row}>
        Rewatch at half speed (use the player&apos;s ⚙ Speed setting)
      </a>
      <Link href="/portal/community?tab=ask" className={row}>Ask in the community chat</Link>
      <Link href="/portal/help?topic=stuck" className={row}>Message an officer</Link>
      <Link href="/portal/help?topic=stuck#call" className={row}>Book a 10-min call</Link>
      <p className="text-[13px] text-portal-pink-ink"><b>Common fix:</b> {step.fix ?? "Go back one step and compare with the video."}</p>
    </div>
  );
}
