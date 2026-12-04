"use client";
// Owner: Megan (shared). The portal's navigation: a sidebar on desktop, and
// bottom tabs plus a "Need help?" button on phones. "use client" is needed to
// highlight the page you're on.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { streakInfo } from "@/lib/volunteer/game";
import { learnHref } from "@/lib/volunteer/skills";
import { unreadCount } from "@/lib/volunteer/social";
import { useDemo } from "@/lib/volunteer/store";
import { Icon, type IconName } from "./icons";
import { TourButton } from "./tour";
import { button, focusRing, heading } from "./ui";

type Item = { href: string; label: string; icon: IconName; inbox?: boolean };

const tabs: Item[] = [
  { href: "/portal", label: "Home", icon: "home" },
  { href: "/portal/learn", label: "Learn", icon: "learn" },
  { href: "/portal/plushies", label: "My Plushies", icon: "heart" },
  { href: "/portal/community", label: "Community", icon: "people" },
  { href: "/portal/inbox", label: "Inbox", icon: "bell", inbox: true },
];

const sidebar: Item[] = [
  { href: "/portal", label: "Home", icon: "home" },
  { href: "/portal/learn", label: "Learn", icon: "learn" },
  { href: "/portal/plushies", label: "My Plushies", icon: "heart" },
  { href: "/portal/rewards", label: "Rewards", icon: "star" },
  { href: "/portal/inbox", label: "Inbox & help", icon: "bell", inbox: true },
  { href: "/portal/community", label: "Community", icon: "people" },
];

function isOn(pathname: string, href: string) {
  // "Learn" covers both learning pages.
  if (href === "/portal/learn" && pathname === "/portal/skills") return true;
  return href === "/portal" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar() {
  const pathname = usePathname();
  const state = useDemo();
  const unread = state ? unreadCount(state) : 0;
  const streakWeeks = state ? streakInfo(state).weeks : 0;
  return (
    <nav aria-label="Portal" className="sticky top-0 hidden h-dvh w-62 shrink-0 flex-col gap-1 overflow-y-auto px-4 py-6 desk:flex">
      <Link href="/portal" className={`${heading} rounded px-3 pb-4 text-[22px] text-portal-blue ${focusRing}`}>
        Bluemont
      </Link>
      {sidebar.map((item) => {
        const on = isOn(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.label === "Learn" ? learnHref(state?.skill ?? null) : item.href}
            aria-current={on ? "page" : undefined}
            data-tour={item.inbox ? "nav-inbox" : item.href}
            className={`flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-[15px] ${focusRing} ${
              on ? "bg-portal-blue-tint font-extrabold text-portal-blue-dark" : "font-bold hover:bg-portal-sand"
            }`}
          >
            <Icon name={item.icon} />
            {item.label}
            {item.inbox && unread > 0 && (
              <span className="ml-auto rounded-full bg-portal-pink-strong px-2 py-0.5 text-[11px] font-extrabold text-portal-surface">
                {unread}
                <span className="sr-only"> unread</span>
              </span>
            )}
          </Link>
        );
      })}
      <Link href="/donate" className={`${button("pink")} mt-3`}>
        Donate
      </Link>
      <Link href="/dashboard" className={`flex min-h-11 items-center rounded px-3 text-sm font-bold text-portal-blue ${focusRing}`}>
        Hours &amp; shared work
      </Link>
      <TourButton className="text-left" />
      {pathname === "/portal" && streakWeeks > 0 && (
        <div className="mt-5 flex flex-col gap-1 rounded-2xl bg-portal-butter p-3.5 text-portal-butter-ink">
          <span className="text-sm font-extrabold">{streakWeeks}-week streak</span>
          <span className="text-xs">Do 1 step by Sunday to keep it.</span>
        </div>
      )}
    </nav>
  );
}

export function BottomTabs() {
  const pathname = usePathname();
  const state = useDemo();
  const unread = state ? unreadCount(state) : 0;
  return (
    <>
      {pathname !== "/portal/help" && (
        <Link
          href="/portal/help"
          aria-label="Need help? Message us"
          data-tour="help"
          className={`${button("pink")} fixed right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-20 min-h-12 rounded-full! shadow-lg desk:hidden`}
        >
          <Icon name="chat" className="size-4.5" />
          Need help?
        </Link>
      )}
      <nav
        aria-label="Portal"
        className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-portal-line bg-portal-surface pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))] desk:hidden"
      >
        {tabs.map((item) => {
          const on = isOn(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.label === "Learn" ? learnHref(state?.skill ?? null) : item.href}
              aria-current={on ? "page" : undefined}
              data-tour={item.inbox ? "nav-inbox" : item.href}
              className={`relative flex min-h-12 min-w-15 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] ${focusRing} ${
                on ? "font-extrabold text-portal-blue" : "font-bold text-portal-faint"
              }`}
            >
              <Icon name={item.icon} className="size-5.5" />
              {item.label}
              {item.inbox && unread > 0 && (
                <span className="absolute top-0 right-2.5 grid h-4 min-w-4 place-items-center rounded-full bg-portal-pink-strong text-[10px] font-extrabold text-portal-surface">
                  {unread}
                  <span className="sr-only"> unread</span>
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
