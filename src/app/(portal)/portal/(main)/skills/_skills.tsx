"use client";
// Owner: Megan. Skills first, then the project being made.
import Link from "next/link";
import { ProjectPicture } from "@/components/volunteer/art";
import { DemoBar } from "@/components/volunteer/demo-bar";
import { Card, ProgressBar, Skeleton, StatusPill, button, heading, pageTitle, textLink } from "@/components/volunteer/ui";
import { currentProject, isUnlocked, stepsDone } from "@/lib/volunteer/game";
import { clock, projectBySlug } from "@/lib/volunteer/projects";
import { skills } from "@/lib/volunteer/skills";
import { useDemo } from "@/lib/volunteer/store";

export function Skills() {
  const state = useDemo();
  if (!state) return <Skeleton />;

  const list = skills.map((skill) => ({
    ...skill,
    project: projectBySlug(skill.slug)!,
    learned: stepsDone(state, skill.slug) > skill.step,
    open: isUnlocked(state, skill.slug),
  }));
  const learned = list.filter((s) => s.learned).length;
  const next = list.find((s) => !s.learned && s.open);
  const project = currentProject(state);
  const done = stepsDone(state, project.slug);

  return (
    <>
      <DemoBar />
      <h1 className={pageTitle}>Your skills</h1>
      <div data-tour="learn" className="flex flex-col gap-1.5">
        <p className="text-sm font-extrabold">{learned} of {list.length} skills learned</p>
        <ProgressBar value={(learned / list.length) * 100} label="Skills learned" />
      </div>

      {next && (
        <section aria-labelledby="practice" className="flex flex-col gap-2 rounded-[20px] bg-portal-blue p-4.5 text-portal-surface desk:p-6">
          <p className="text-xs font-extrabold tracking-widest text-portal-blue-tint uppercase">Practice next</p>
          <h2 id="practice" className={`${heading} text-2xl`}>{next.name}</h2>
          <p className="text-sm">{next.about} You&apos;ll practice it on {next.project.title}, at {clock(next.project.steps[next.step].at)} in the video.</p>
          <Link href={`/portal/learn/${next.slug}`} data-tour="open-project" className={`${button("secondary")} min-h-12 self-start border-0 px-7 text-base`}>Practice this skill</Link>
        </section>
      )}

      <ul className="grid gap-3 desk:grid-cols-3">
        {list.map((skill) => (
          <li key={skill.name}>
            <Card className="h-full">
              <div className="flex items-start justify-between gap-2">
                <h2 className={`${heading} text-lg`}>{skill.name}</h2>
                <StatusPill tone={skill.learned ? "mint" : skill.open ? "blue" : "sand"}>{skill.learned ? "Learned" : skill.open ? "Ready" : "Later"}</StatusPill>
              </div>
              <p className="text-sm text-portal-muted">{skill.about}</p>
              {skill.open ? (
                <Link href={`/portal/learn/${skill.slug}`} className={`${textLink} mt-auto py-2 text-sm`}>{skill.learned ? "Practice again" : `In ${skill.project.title}`}</Link>
              ) : (
                <p className="mt-auto py-2 text-sm text-portal-faint">Opens with {skill.project.title}</p>
              )}
            </Card>
          </li>
        ))}
      </ul>

      <Card aria-labelledby="making" className="desk:flex-row! desk:items-center">
        <ProjectPicture project={project} className="size-20" />
        <div className="min-w-0 flex-1">
          <h2 id="making" className={`${heading} text-lg`}>Your project: {project.title}</h2>
          <p className="text-sm text-portal-muted">{done} of {project.steps.length} steps done</p>
        </div>
        <Link href={`/portal/learn/${project.slug}`} className={button("primary")}>{done ? "Keep making" : "Start making"}</Link>
        <Link href="/portal/learn" className={button("secondary")}>All projects</Link>
      </Card>
    </>
  );
}
