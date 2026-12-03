"use client";
// Owner: Megan. Four questions, then the result.
import Link from "next/link";
import { useState } from "react";
import { FaceArt, ProjectPicture } from "@/components/volunteer/art";
import { BadgePatch, Button, Card, button, focusRing, heading } from "@/components/volunteer/ui";
import { points } from "@/lib/volunteer/config";
import { finishQuiz, skillFor, type Delivery, type Skill } from "@/lib/volunteer/game";
import { projectBySlug } from "@/lib/volunteer/projects";
import { learnHref } from "@/lib/volunteer/skills";
import { saveQuiz } from "@/lib/volunteer/live-actions";
import { perform } from "@/lib/volunteer/store";

const questions = [
  { ask: "Have you ever held a crochet hook?", answers: ["Nope, never!", "A few times", "All the time"] },
  { ask: "What is a magic ring?", answers: ["A wizard's jewelry?", "I've heard of it", "I can make one with my eyes closed"] },
  { ask: "Which plushie could you make today?", answers: ["Nothing yet. Teach me!", "A simple ball or octopus", "Anything, if I have a pattern"] },
  { ask: "How do you want to get your kit?", answers: ["From my school chapter box", "From an officer, in person", "Mail it to me"] },
];
const deliveries: Delivery[] = ["chapter_box", "officer", "mail"];

const results: Record<Skill, { name: string; blurb: string; first: string; slug: string; why: string }> = {
  beginner: { name: "Beginner", blurb: "Welcome! We start from zero, and every lesson is a real plushie you get to keep making.", first: "Bouncy Chick (warm-up)", slug: "bouncy-chick", why: "Your first stitch, magic ring and a tiny round chick, all in one little project." },
  intermediate: { name: "Intermediate", blurb: "You know the basics. Jump in with a real plushie and learn new tricks along the way.", first: "Pocket Pup", slug: "pocket-pup", why: "Increases, bobbles and safety eyes. About 2 hours." },
  advanced: { name: "Advanced", blurb: "You're a pro. Pick any project, take on monthly challenges, and mentor beginners.", first: "Master Makers track", slug: "sad-kitty", why: "Choose your first plushie, or join this month's challenge." },
};

export function Quiz() {
  const [answers, setAnswers] = useState<number[]>([]);
  const number = answers.length;

  async function pick(choice: number) {
    const next = [...answers, choice];
    setAnswers(next);
    if (next.length === questions.length) {
      // The first three answers are worth 0, 1 or 2. The last is delivery.
      const skill = skillFor(next[0] + next[1] + next[2]);
      const saved = await perform((s) => finishQuiz(s, skill, deliveries[next[3]]), () => saveQuiz(skill, deliveries[next[3]]));
      if (!saved) setAnswers(answers);
    }
  }

  if (number < questions.length) {
    const q = questions[number];
    return (
      <Card className="gap-5! desk:p-7!">
        <div className="flex flex-col gap-2">
          <p className="text-[13px] font-extrabold text-portal-blue">QUESTION {number + 1} OF {questions.length}</p>
          <div aria-hidden="true" className="flex gap-1.5">
            {questions.map((x, i) => <span key={x.ask} className={`h-1.5 flex-1 rounded-full ${i <= number ? "bg-portal-blue" : "bg-portal-line"}`} />)}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <FaceArt />
          <h1 className={`${heading} flex-1 text-2xl`} aria-live="polite">{q.ask}</h1>
        </div>
        <div className="flex flex-col gap-2.5">
          {q.answers.map((answer, i) => (
            <button key={`${number}-${answer}`} type="button" onClick={() => pick(i)} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-[1.5px] border-portal-line bg-portal-surface px-4 text-left font-bold hover:border-portal-blue ${focusRing}`}>
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-portal-butter text-sm font-extrabold">{"ABC"[i]}</span>
              {answer}
            </button>
          ))}
        </div>
        {number > 0 && <Button look="ghost" className="self-start px-0" onClick={() => setAnswers(answers.slice(0, -1))}>Back</Button>}
      </Card>
    );
  }

  const skill = skillFor(answers[0] + answers[1] + answers[2]);
  const result = results[skill];
  return (
    <Card className="items-center gap-4! text-center desk:p-7!">
      <BadgePatch name="Hello, Maker!" color={3} showName={false} />
      <p className="text-[13px] font-extrabold text-portal-muted">YOU&apos;RE A</p>
      <h1 className={`${heading} text-4xl`}>{result.name}</h1>
      <p className="max-w-md text-portal-muted">{result.blurb}</p>
      <div className="w-full rounded-2xl bg-portal-bg p-4 text-left">
        <ProjectPicture project={projectBySlug(result.slug)!} className="mb-3 h-40 w-full" />
        <p className="text-xs font-extrabold text-portal-blue">YOUR FIRST PROJECT</p>
        <p className="text-[17px] font-extrabold">{result.first}</p>
        <p className="text-sm text-portal-muted">{result.why}</p>
      </div>
      <p className="text-sm font-extrabold text-portal-mint-ink">+{points.quiz} pts for finishing the quiz · Badge: Hello, Maker!</p>
      <Link href={learnHref(skill)} className={`${button("primary")} min-h-13 w-full text-base`}>{skill === "beginner" ? "Start learning skills" : "Start my first project"}</Link>
      <Button look="ghost" onClick={() => setAnswers([])}>Retake the quiz</Button>
    </Card>
  );
}
