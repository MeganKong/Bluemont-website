"use client";
// Owner: Megan (shared). The guided tour for new volunteers. It spotlights real
// parts of the portal: "tap" steps wait for the volunteer to tap the thing
// themselves, "look" steps explain it (and block the tap, so the tour never
// saves anything). It opens once on each device; "How to use this" replays it.
//
// To change the tour, edit "steps". Each "spot" matches a data-tour="..." on
// something in a page.
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDemo } from "@/lib/volunteer/store";
import { Button, focusRing, heading } from "./ui";

const seen = "bluemont-portal-tour";
const replay = "bluemont:tour";

type Step = {
  spot: string;
  tap?: boolean; // the volunteer taps the spot to go on
  title: string;
  text: string;
  page?: string; // where to take them if the spot to tap isn't there
  skippable?: boolean; // not everyone has this: move on if it's missing
};

const steps: Step[] = [
  { spot: "next", title: "This is your next step", text: "Home always shows what to make next and how far along you are." },
  { spot: "kit", title: "Your kit", text: "See where your yarn and supplies are, from requested all the way to donated." },
  { spot: "/portal/learn", tap: true, page: "/portal/learn", title: "Your turn: tap Learn", text: "This is where the lessons live." },
  { spot: "learn", title: "Your learning page", text: "Here you can see what you've done and what unlocks next." },
  { spot: "open-project", tap: true, page: "/portal/learn/bouncy-chick", title: "Tap to open your project", text: "Let's look inside a lesson." },
  { spot: "video", skippable: true, title: "Watch the video", text: "It starts right at the part you're on. Pause and rewatch as much as you like." },
  { spot: "did-it", skippable: true, title: "“I did it!”", text: "After you've made this part, tap here to save it and earn points. Not yet, we're just looking!" },
  { spot: "photo", skippable: true, title: "Add a photo", text: "Show your crochet for extra points. No faces, names or school logos." },
  { spot: "stuck", skippable: true, title: "Feeling stuck?", text: "Tap this any time for tips, the community chat or a message to an officer." },
  { spot: "/portal/plushies", tap: true, page: "/portal/plushies", title: "Tap My Plushies", text: "Everything about your kits is here." },
  { spot: "materials", skippable: true, title: "Already have materials?", text: "Got yarn and a hook? This button takes you straight to making." },
  { spot: "next-kit", title: "Need materials?", text: "Choose how to get them, then request your kit. An officer packs it for you." },
  { spot: "teaser", title: "Your Adventure Map", text: "Finish a plushie to unlock the next one. Master Makers is waiting at the end." },
  { spot: "/portal/community", tap: true, page: "/portal/community", title: "Tap Community", text: "Meet other makers." },
  { spot: "share", title: "Share your plushie", text: "Post a photo of what you made. An officer checks it before others see it." },
  { spot: "tab-ask", tap: true, page: "/portal/community?tab=ask", title: "Tap Community chat", text: "Let's see where people talk." },
  { spot: "chat", title: "Say hi or ask a question", text: "Officers approve each message first. Never share your last name, school or address." },
  { spot: "nav-inbox", tap: true, page: "/portal/inbox", title: "Tap your Inbox", text: "News from Bluemont lands here." },
  { spot: "notes", title: "Your messages and news", text: "Replies, drop-off days, events and kit updates all show up here." },
  { spot: "help", title: "Need help?", text: "Send a message or ask for a short call. We usually reply within a day." },
  { spot: "/portal", tap: true, page: "/portal", title: "Tap Home", text: "One last stop." },
  { spot: "/portal/rewards", tap: true, page: "/portal/rewards", title: "Tap here for rewards", text: "Your points and badges are behind this." },
  { spot: "shop", title: "Spend your points", text: "Trade points for rewards. Spending never lowers your level." },
];

export function TourButton({ className = "" }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(replay))} className={`min-h-11 cursor-pointer rounded px-3 text-sm font-bold text-portal-blue ${focusRing} ${className}`}>
      Take the tour
    </button>
  );
}

// The visible one: phones and computers have different menus.
const find = (spot: string) =>
  [...document.querySelectorAll<HTMLElement>(`[data-tour="${spot}"]`)].find((el) => el.getClientRects().length > 0);

type Box = { top: number; left: number; width: number; height: number; screenW: number; screenH: number };

export function Tour() {
  const state = useDemo();
  const router = useRouter();
  const pathname = usePathname();
  const [at, setAt] = useState<number | null>(null); // null = not touring; steps.length = finished
  const [box, setBox] = useState<Box | null>(null);
  const [missing, setMissing] = useState(false);
  const next = useRef<HTMLButtonElement>(null);
  const ready = !!state?.skill; // after the welcome quiz

  const go = useCallback((to: number | null) => {
    setBox(null);
    setMissing(false);
    setAt(to);
  }, []);

  const end = useCallback(() => {
    try {
      localStorage.setItem(seen, "done");
    } catch {
      // It will offer the tour again next visit.
    }
    go(null);
  }, [go]);

  const start = useCallback(() => {
    router.push("/portal");
    go(0);
  }, [router, go]);

  useEffect(() => {
    window.addEventListener(replay, start);
    let first = false;
    try {
      first = ready && !localStorage.getItem(seen);
    } catch {
      // Storage is blocked: don't start by itself.
    }
    const timer = first ? window.setTimeout(start, 0) : undefined;
    return () => {
      window.removeEventListener(replay, start);
      window.clearTimeout(timer);
    };
  }, [ready, start]);

  const step = at === null ? undefined : steps[at];

  // Follow the spot as the page loads, scrolls or resizes.
  useEffect(() => {
    if (at === null || !step) return;
    const began = Date.now();
    let target: HTMLElement | undefined;
    let done = false;
    const tapped = () => {
      done = true;
      // Let the tap do its job first.
      window.setTimeout(() => go(at + 1), 0);
    };
    const look = () => {
      if (done) return;
      const found = find(step.spot);
      if (found !== target) {
        target?.removeEventListener("click", tapped);
        target = found;
        if (!target) return setBox(null);
        if (step.tap) target.addEventListener("click", tapped);
        const tall = target.getBoundingClientRect().height > window.innerHeight * 0.4;
        target.scrollIntoView({ block: tall ? "start" : "center" });
        window.setTimeout(() => (step.tap ? target : next.current)?.focus({ preventScroll: true }), 60);
      }
      if (target) {
        const r = target.getBoundingClientRect();
        setMissing(false);
        setBox({ top: r.top - 6, left: r.left - 6, width: r.width + 12, height: r.height + 12, screenW: document.documentElement.clientWidth, screenH: window.innerHeight });
      } else if (Date.now() - began > 4000) {
        if (step.skippable) {
          done = true;
          go(at + 1);
        } else setMissing(true);
      }
    };
    const timer = window.setInterval(look, 150);
    return () => {
      window.clearInterval(timer);
      target?.removeEventListener("click", tapped);
    };
  }, [at, step, go, pathname]);

  useEffect(() => {
    if (at === null) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && end();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [at, end]);

  if (at === null) return null;

  if (!step) {
    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-portal-ink/60 p-4">
        <div role="dialog" aria-labelledby="tour-title" className="flex w-full max-w-sm flex-col gap-3 rounded-3xl bg-portal-surface p-5 text-center">
          <h2 id="tour-title" className={`${heading} text-2xl`}>You know your way around!</h2>
          <p className="text-[15px]">Tap “Take the tour” on Home or in the menu to see it again.</p>
          <Button className="min-h-12" onClick={() => { end(); router.push("/portal"); }}>Start making</Button>
        </div>
      </div>
    );
  }

  const shade = "fixed z-50 bg-portal-ink/60";
  const width = box ? Math.min(340, box.screenW - 24) : 340;
  // Under the spot if there's room, otherwise above it, otherwise at the bottom.
  const place: React.CSSProperties = !box
    ? { bottom: 96, left: "50%", transform: "translateX(-50%)", width: "min(340px, calc(100vw - 24px))" }
    : {
        width,
        left: Math.max(12, Math.min(box.left, box.screenW - width - 12)),
        ...(box.screenH - box.top - box.height > 250 ? { top: box.top + box.height + 10 }
          : box.top > 250 ? { bottom: box.screenH - box.top + 10 }
            : { bottom: 12 }),
      };

  return (
    <>
      {box ? (
        <>
          <div className={shade} style={{ top: 0, left: 0, right: 0, height: Math.max(0, box.top) }} />
          <div className={shade} style={{ top: box.top + box.height, left: 0, right: 0, bottom: 0 }} />
          <div className={shade} style={{ top: Math.max(0, box.top), left: 0, width: Math.max(0, box.left), height: box.height + Math.min(0, box.top) }} />
          <div className={shade} style={{ top: Math.max(0, box.top), left: box.left + box.width, right: 0, height: box.height + Math.min(0, box.top) }} />
          <div aria-hidden="true" className={`fixed z-50 rounded-2xl border-4 border-portal-pink-strong ${step.tap ? "pointer-events-none motion-safe:animate-pulse" : ""}`} style={{ top: box.top, left: box.left, width: box.width, height: box.height }} />
        </>
      ) : (
        <div className={`${shade} inset-0`} />
      )}
      <div role="dialog" aria-labelledby="tour-title" aria-live="polite" className="fixed z-[60] flex flex-col gap-2 rounded-2xl bg-portal-surface p-4 text-portal-ink shadow-xl" style={place}>
        <p className="text-xs font-extrabold text-portal-blue">STEP {at + 1} OF {steps.length}</p>
        <h2 id="tour-title" className={`${heading} text-lg`}>{step.title}</h2>
        <p className="text-sm">{step.text}</p>
        {step.tap && !missing && <p className="rounded-lg bg-portal-butter px-3 py-2 text-sm font-extrabold text-portal-butter-ink">👆 Tap the highlighted spot</p>}
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={end} className={`min-h-11 cursor-pointer rounded px-1 text-sm font-bold text-portal-muted ${focusRing}`}>End tour</button>
          {(!step.tap || missing) && (
            <button ref={next} type="button" onClick={() => { if (missing && step.page) router.push(step.page); go(at + 1); }} className={`min-h-11 cursor-pointer rounded-xl bg-portal-blue px-5 text-sm font-extrabold text-portal-surface ${focusRing}`}>
              Next
            </button>
          )}
        </div>
      </div>
    </>
  );
}
