// Owner: Megan (shared). The portal's building blocks. Build each look once
// here and reuse it, so every portal page matches the mockups.
import Link from "next/link";
import { FaceArt } from "./art";
import { Icon } from "./icons";

export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-portal-blue";

export const heading = "font-portal-head font-semibold text-balance";
export const pageTitle = `${heading} text-[26px] leading-tight desk:text-[32px]`;
export const textLink = `rounded font-extrabold text-portal-blue hover:text-portal-blue-dark ${focusRing}`;

// ── Card ────────────────────────────────────────────────────────────────

export const card = "rounded-[18px] border border-portal-line bg-portal-surface p-4 desk:rounded-[20px] desk:p-5";

export function Card({ className = "", ...props }: React.ComponentProps<"section">) {
  return <section {...props} className={`${card} flex flex-col gap-3 ${className}`} />;
}

// ── Buttons ─────────────────────────────────────────────────────────────

const buttonBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-center text-sm font-extrabold " +
  `cursor-pointer disabled:cursor-default ${focusRing}`;

const buttonLooks = {
  primary: "bg-portal-blue text-portal-surface hover:bg-portal-blue-dark",
  secondary: "border-[1.5px] border-portal-line bg-portal-surface text-portal-ink hover:border-portal-blue",
  pink: "bg-portal-pink-strong text-portal-surface hover:brightness-95",
  ghost: "text-portal-blue hover:text-portal-blue-dark",
};

export type ButtonLook = keyof typeof buttonLooks;

// For links that look like buttons: <Link className={button("primary")}>.
export const button = (look: ButtonLook = "primary") => `${buttonBase} ${buttonLooks[look]}`;

export function Button({
  look = "primary",
  className = "",
  type = "button",
  ...props
}: React.ComponentProps<"button"> & { look?: ButtonLook }) {
  return <button {...props} type={type} className={`${button(look)} ${className}`} />;
}

// ── Chips and pills ─────────────────────────────────────────────────────

// A rounded choice. "selected" makes it blue.
export function Chip({ selected = false, className = "", ...props }: React.ComponentProps<"button"> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      {...props}
      className={`min-h-11 cursor-pointer rounded-full border-[1.5px] px-3.5 text-[13px] font-bold ${focusRing} ${
        selected
          ? "border-portal-blue bg-portal-blue-tint text-portal-blue-dark"
          : "border-portal-line bg-portal-surface"
      } ${className}`}
    />
  );
}

const tones = {
  blue: "bg-portal-blue-tint text-portal-blue-dark",
  mint: "bg-portal-mint text-portal-mint-ink",
  butter: "bg-portal-butter text-portal-butter-ink",
  pink: "bg-portal-pink text-portal-pink-ink",
  sand: "bg-portal-sand text-portal-muted",
};

export function StatusPill({ tone = "mint", children }: { tone?: keyof typeof tones; children: React.ReactNode }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-extrabold whitespace-nowrap ${tones[tone]}`}>
      {children}
    </span>
  );
}

// ── Progress ────────────────────────────────────────────────────────────

export function ProgressBar({ value, label, onBlue = false }: { value: number; label: string; onBlue?: boolean }) {
  const percent = Math.min(100, Math.max(0, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`h-2.5 w-full overflow-hidden rounded-full ${onBlue ? "bg-portal-surface/25" : "bg-portal-line"}`}
    >
      <div className={`h-full rounded-full ${onBlue ? "bg-portal-butter" : "bg-portal-blue"}`} style={{ width: `${percent}%` }} />
    </div>
  );
}

// ── Badges ──────────────────────────────────────────────────────────────

const patches = [
  "border-portal-pink-strong bg-portal-pink text-portal-pink-ink",
  "border-portal-mint-ink bg-portal-mint text-portal-mint-ink",
  "border-portal-butter-ink bg-portal-butter text-portal-butter-ink",
  "border-portal-lavender-ink bg-portal-lavender text-portal-lavender-ink",
];

// A round badge with a dashed "stitched" edge. Unearned ones are greyed.
export function BadgePatch({ name, earned = true, color = 0, showName = true }: { name: string; earned?: boolean; color?: number; showName?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <span
        className={`grid size-14 place-items-center rounded-full border-2 border-dashed ${
          earned ? patches[color % patches.length] : "border-portal-dash bg-portal-sand text-portal-muted"
        }`}
      >
        <Icon name={earned ? "star" : "lock"} className="size-6" />
      </span>
      <span className={showName ? "text-[11px] leading-tight font-bold" : "sr-only"}>
        {name}
        {!earned && <span className="sr-only"> (not earned yet)</span>}
      </span>
    </div>
  );
}

// ── Step timeline (kit status) ──────────────────────────────────────────

export function StepTimeline({ stages, current }: { stages: { name: string; note?: string }[]; current: number }) {
  return (
    <ol className="flex flex-col">
      {stages.map((stage, i) => (
        <li key={stage.name} className="flex gap-3" aria-current={i === current ? "step" : undefined}>
          <span aria-hidden="true" className="flex w-5 flex-col items-center">
            <span
              className={`mt-0.5 size-4.5 rounded-full ${
                i < current ? "bg-portal-blue" : i === current ? "border-4 border-portal-blue" : "border-2 border-portal-dash"
              }`}
            />
            {i < stages.length - 1 && (
              <span className={`min-h-2.5 w-0.5 flex-1 ${i < current ? "bg-portal-blue" : "bg-portal-line"}`} />
            )}
          </span>
          <span className="flex flex-col pb-2.5">
            <span className={`text-sm ${i === current ? "font-extrabold" : "font-semibold"} ${i > current ? "text-portal-faint" : ""}`}>
              {stage.name}
              {i < current && <span className="sr-only"> (done)</span>}
            </span>
            {i <= current && stage.note && <span className="text-xs text-portal-faint">{stage.note}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

// ── Notification row ────────────────────────────────────────────────────

export function NotificationRow({
  kind,
  tone = "blue",
  title,
  body,
  when,
  unread,
  action,
}: {
  kind: string;
  tone?: keyof typeof tones;
  title: string;
  body: string;
  when: string;
  unread?: boolean;
  action?: { label: string; href: string };
}) {
  return (
    <article className={`${card} flex flex-wrap items-center gap-3 ${unread ? "" : "bg-portal-bg"}`}>
      <span className={`grid size-11 shrink-0 place-items-center rounded-[14px] text-center text-[10px] leading-tight font-extrabold uppercase ${tones[tone]}`}>
        {kind}
      </span>
      <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5">
        <h3 className="flex items-center gap-2 text-[15px] font-extrabold">
          {unread && (
            <>
              <span aria-hidden="true" className="size-2 rounded-full bg-portal-blue" />
              <span className="sr-only">Unread:</span>
            </>
          )}
          {title}
        </h3>
        <p className="text-sm text-portal-muted">{body}</p>
        <p className="text-xs text-portal-faint">{when}</p>
      </div>
      {action && (
        <Link href={action.href} className={button("primary")}>
          {action.label}
        </Link>
      )}
    </article>
  );
}

// ── Empty and loading states ────────────────────────────────────────────

export function EmptyState({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <Card className="items-center py-10! text-center">
      <FaceArt className="size-20" />
      <h2 className={`${heading} text-xl`}>{title}</h2>
      <p className="max-w-md text-portal-muted">{text}</p>
      {children}
    </Card>
  );
}

export function Skeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Loading…</span>
      {[24, 40, 32].map((height) => (
        <div key={height} className="rounded-[18px] bg-portal-sand motion-safe:animate-pulse" style={{ height: height * 4 }} />
      ))}
    </div>
  );
}
