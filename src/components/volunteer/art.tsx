// Owner: Megan (shared). Project pictures, and a friendly face for empty pages.
// Project pictures are YouTube's thumbnails of the credited videos. We never
// download or copy a designer's photo; our own photos can replace these later.

import { thumbnail, type Project } from "@/lib/volunteer/projects";

// Pass the size in className, e.g. "size-18" or "h-32 w-full".
export function ProjectPicture({ project, className = "", faded = false }: { project: Project; className?: string; faded?: boolean }) {
  return (
    <span className={`block shrink-0 overflow-hidden rounded-2xl ${project.color} ${className}`}>
      {/* A plain <img>: the picture stays on YouTube's server. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={thumbnail(project)}
        alt={`${project.title}, from the video by ${project.designer}`}
        loading="lazy"
        referrerPolicy="no-referrer"
        className={`size-full object-cover ${faded ? "opacity-50 grayscale" : ""}`}
      />
    </span>
  );
}

const eyes = (
  <>
    <circle cx="26" cy="34" r="2.4" className="fill-portal-ink" />
    <circle cx="38" cy="34" r="2.4" className="fill-portal-ink" />
  </>
);

// A friendly blank face for empty pages.
export function FaceArt({ className = "size-18" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-hidden="true">
      <rect width="64" height="64" rx="18" className="fill-portal-lavender" />
      <circle cx="32" cy="36" r="18" className="fill-portal-surface" />
      {eyes}
      <path d="M27 41q5 4 10 0" strokeWidth="2" fill="none" strokeLinecap="round" className="stroke-portal-ink" />
      <circle cx="21" cy="40" r="3" fill="#F2A7B8" />
      <circle cx="43" cy="40" r="3" fill="#F2A7B8" />
    </svg>
  );
}
