// Owner: Megan (shared). Cartoon plushie drawings from the mockups. They are
// stand-ins until we have our own photos (never copy a designer's photo).

const eyes = (
  <>
    <circle cx="26" cy="34" r="2.4" className="fill-portal-ink" />
    <circle cx="38" cy="34" r="2.4" className="fill-portal-ink" />
  </>
);

export function PupArt({ className = "size-18", label }: { className?: string; label?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`shrink-0 ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <rect width="64" height="64" rx="16" fill="#FBF3E8" />
      <ellipse cx="17" cy="27" rx="7" ry="11" fill="#C99A6B" />
      <ellipse cx="47" cy="27" rx="7" ry="11" fill="#C99A6B" />
      <circle cx="32" cy="36" r="18" fill="#E8C9A3" />
      {eyes}
      <ellipse cx="32" cy="40" rx="3" ry="2.2" className="fill-portal-ink" />
      <circle cx="21" cy="41" r="2.8" fill="#F2A7B8" />
      <circle cx="43" cy="41" r="2.8" fill="#F2A7B8" />
    </svg>
  );
}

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
