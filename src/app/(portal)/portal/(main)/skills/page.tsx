// Owner: Megan. The beginner's learning page at "/portal/skills".
//
// What this page will do:
// - Teach one skill at a time, with the project that practices it.
// Done when: a beginner sees which skills they've learned and what's next.
import type { Metadata } from "next";
import { Skills } from "./_skills";

export const metadata: Metadata = { title: "Skills" };

export default function SkillsPage() {
  return <Skills />;
}
