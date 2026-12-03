// Owner: Megan. A project page at "/portal/learn/[slug]" (mockups: Project,
// DProject).
//
// What this page will do:
// - Show materials, steps and the real tutorial video, with "I did it!".
// Done when: finishing a step saves it and adds points.
//
// Prototype: progress is kept in the browser, and photos aren't uploaded.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/volunteer/ui";
import { projectBySlug, projects } from "@/lib/volunteer/projects";
import { ProjectView } from "./_project";

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/portal/learn/[slug]">): Promise<Metadata> {
  return { title: projectBySlug((await params).slug)?.title ?? "Project" };
}

export default function ProjectPage({ params }: PageProps<"/portal/learn/[slug]">) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Project params={params} />
    </Suspense>
  );
}

async function Project({ params }: Pick<PageProps<"/portal/learn/[slug]">, "params">) {
  const { slug } = await params;
  if (!projectBySlug(slug)) notFound();
  return <ProjectView key={slug} slug={slug} />;
}
