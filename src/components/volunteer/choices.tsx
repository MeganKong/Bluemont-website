"use client";
// Owner: Megan (shared). Pieces that react to taps, so they run in the browser.
import { useEffect } from "react";
import { focusRing } from "./ui";

// Two or more choices side by side, like "First Friends | Master Makers".
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-[14px] bg-portal-sand p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`min-h-11 flex-1 cursor-pointer rounded-[11px] px-4 text-sm font-extrabold whitespace-nowrap ${focusRing} ${
            option.value === value ? "bg-portal-surface text-portal-ink" : "text-portal-muted"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

// A short message at the bottom of the screen that goes away by itself.
export function Toast({ message, detail, onDone }: { message: string; detail?: string; onDone: () => void }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDone, 4000);
    return () => clearTimeout(timer);
  }, [message, onDone]);

  return (
    // Always on the page, so screen readers hear new messages.
    <div role="status" className="fixed inset-x-5 bottom-24 z-30 desk:right-8 desk:bottom-7 desk:left-auto">
      {message && (
        <p className="flex items-center justify-between gap-4 rounded-[14px] bg-portal-ink px-4 py-3 text-sm font-extrabold text-portal-surface">
          <span>{message}</span>
          {detail && <span className="text-portal-butter">{detail}</span>}
        </p>
      )}
    </div>
  );
}
