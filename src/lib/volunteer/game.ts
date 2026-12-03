// Owner: Megan (shared). The portal's rules, with no screens and no database:
// each function takes the current state and returns a new one. The prototype
// keeps the state in your browser. Later, database functions follow these rules.
import { kitDays, levelFor, points, streak as streakRules } from "./config";
import { firstPath, projectBySlug, projects } from "./projects";
import { sampleSocial, type Call, type Note, type Post, type Shelter, type Thread } from "./social";

export type Skill = "beginner" | "intermediate" | "advanced";
export type Delivery = "chapter_box" | "officer" | "mail";
export type KitStatus = "requested" | "packed" | "received" | "in_progress" | "finished" | "dropped_off" | "donated";

export const kitStatuses: KitStatus[] = ["requested", "packed", "received", "in_progress", "finished", "dropped_off", "donated"];
export const statusName: Record<KitStatus, string> = {
  requested: "Requested", packed: "Packed", received: "Received", in_progress: "In progress",
  finished: "Finished", dropped_off: "Dropped off", donated: "Donated",
};
export const deliveryName: Record<Delivery, string> = {
  chapter_box: "School chapter box", officer: "Officer handoff", mail: "Mail to me",
};

export type Kit = {
  id: string;
  volunteer: string; // who it belongs to; ME is the person looking
  name?: string; // first name, for saved kits (practice kits use "volunteer")
  level: string;
  chapter: string;
  slug: string;
  delivery: Delivery;
  status: KitStatus;
  dates: Partial<Record<KitStatus, string>>; // "YYYY-MM-DD"
  due?: string;
  extended?: boolean;
  nudged?: boolean;
  photo?: boolean;
  photoLinks?: string[]; // private links to this kit's saved photos
  lastActivity: string;
};

export type Entry = { key: string; amount: number; reason: string; date: string };
export type Redemption = { id: string; name?: string; volunteer: string; chapter: string; reward: string; status: "requested" | "sent" };

export type State = {
  version: 5;
  skill: Skill | null; // empty until the quiz
  delivery: Delivery;
  ledger: Entry[];
  steps: Record<string, number>; // project slug → steps done
  photos: number;
  activeDays: string[];
  badges: string[]; // badge names, oldest first
  kits: Kit[];
  redemptions: Redemption[];
  joinedChallenge: boolean;
  // Inbox, help, community and shelter requests (see social.ts).
  notes: Note[];
  read: string[];
  emailToo: boolean;
  threads: Thread[];
  calls: Call[];
  posts: Post[];
  shelters: Shelter[];
};

export const ME = "me";

export const rewards = [
  { name: "Sticker pack", cost: 300 },
  { name: "Instagram shoutout with your plushie", cost: 500 },
  { name: "Exclusive pattern or early access", cost: 800 },
  { name: "Bluemont keychain or tote", cost: 1200 },
  { name: "Volunteer-hours certificate + name on the Makers Wall", cost: 2000 },
]; // [PLACEHOLDER: prize budget]

export const allBadges = [
  "Hello, Maker!", "First Stitch", "First Friend", "Speedy Maker", "Streak Star",
  "Photo Star", "Mentor", "Theme Champion", "Master Maker",
];

// ── Dates (California time) ─────────────────────────────────────────────

export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: streakRules.timeZone }).format(new Date());

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);

// The Monday that starts the week.
export const weekOf = (date: string) => addDays(date, -((new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7));

export const shortDate = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

// ── Points, levels, streak ──────────────────────────────────────────────

export const balance = (s: State) => s.ledger.reduce((sum, e) => sum + e.amount, 0);
// Spending doesn't count against your level.
export const earned = (s: State) => s.ledger.reduce((sum, e) => sum + Math.max(0, e.amount), 0);
export const level = (s: State) => levelFor(earned(s));

// A week counts with at least one step. One missed week per calendar month is
// forgiven (a "streak freeze"). This week only counts once a step is done.
export function streakInfo(s: State, now = today()) {
  const active = new Set(s.activeDays.map(weekOf));
  const oldest = [...active].sort()[0];
  const used = new Set<string>(); // months whose freeze is spent
  let week = weekOf(now);
  if (!active.has(week)) week = addDays(week, -7);
  let weeks = 0;
  while (oldest && week >= oldest) {
    if (active.has(week)) weeks++;
    else if (!used.has(week.slice(0, 7))) used.add(week.slice(0, 7));
    else break;
    week = addDays(week, -7);
  }
  const lastWeeks = [-3, -2, -1, 0].map((n) => {
    const monday = addDays(weekOf(now), n * 7);
    return { monday, active: active.has(monday), current: n === 0 };
  });
  return { weeks, freezesLeft: used.has(now.slice(0, 7)) ? 0 : streakRules.freezesPerMonth, lastWeeks };
}

// Adds points once per key, so nothing is ever paid twice.
function award(s: State, key: string, amount: number, reason: string): State {
  if (s.ledger.some((e) => e.key === key)) return s;
  return { ...s, ledger: [...s.ledger, { key, amount, reason, date: today() }] };
}

function badge(s: State, name: string, when = true): State {
  return when && !s.badges.includes(name) ? { ...s, badges: [...s.badges, name] } : s;
}

const autoBadges = (s: State) =>
  badge(badge(badge(s, "Streak Star", streakInfo(s).weeks >= 4), "Photo Star", s.photos >= 5), "Master Maker", earned(s) >= 2000);

// ── Unlocking ───────────────────────────────────────────────────────────

export const stepsDone = (s: State, slug: string) => s.steps[slug] ?? 0;
export const isFinished = (s: State, slug: string) => stepsDone(s, slug) >= (projectBySlug(slug)?.steps.length ?? Infinity);

// Where the quiz result starts someone on the path.
const startAt = (skill: Skill | null) => (skill === "intermediate" ? 2 : 0);

export const mastersUnlocked = (s: State) => s.skill === "advanced" || firstPath.every((p) => isFinished(s, p.slug));

export function isUnlocked(s: State, slug: string) {
  const project = projectBySlug(slug);
  if (!project) return false;
  // Holding a kit for a project opens it.
  if (s.kits.some((k) => k.volunteer === ME && k.slug === slug && k.dates.received)) return true;
  if (project.track === "master_makers") return mastersUnlocked(s);
  const i = firstPath.indexOf(project);
  return s.skill === "advanced" || i <= startAt(s.skill) || isFinished(s, firstPath[i - 1].slug);
}

// The project to work on now.
export function currentProject(s: State) {
  const from = startAt(s.skill);
  const inHand = myKits(s).find((k) => (k.status === "received" || k.status === "in_progress") && !isFinished(s, k.slug));
  return (
    (inHand && projectBySlug(inHand.slug)) ??
    firstPath.slice(from).find((p) => !isFinished(s, p.slug)) ??
    projects.find((p) => p.track === "master_makers" && !isFinished(s, p.slug)) ??
    firstPath[firstPath.length - 1]
  );
}

export type StopState = "done" | "current" | "open" | "locked";
export function stopState(s: State, slug: string): StopState {
  if (isFinished(s, slug)) return "done";
  if (!isUnlocked(s, slug)) return "locked";
  return currentProject(s).slug === slug ? "current" : "open";
}

// ── Quiz ────────────────────────────────────────────────────────────────

export const skillFor = (score: number): Skill => (score <= 1 ? "beginner" : score <= 4 ? "intermediate" : "advanced");

export function finishQuiz(s: State, skill: Skill, delivery: Delivery): State {
  return badge(award({ ...s, skill, delivery }, "quiz", points.quiz, "Welcome quiz"), "Hello, Maker!");
}

// ── Steps ───────────────────────────────────────────────────────────────

export function completeStep(s: State, slug: string, withPhoto: boolean): State {
  const project = projectBySlug(slug);
  const done = stepsDone(s, slug);
  if (!project || !isUnlocked(s, slug) || done >= project.steps.length) return s;

  let next: State = {
    ...s,
    steps: { ...s.steps, [slug]: done + 1 },
    activeDays: [...s.activeDays, today()],
    photos: s.photos + (withPhoto ? 1 : 0),
    kits: s.kits.map((k) =>
      k.volunteer === ME && k.slug === slug && (k.status === "received" || k.status === "in_progress")
        ? { ...k, status: "in_progress", dates: { ...k.dates, in_progress: k.dates.in_progress ?? today() }, lastActivity: today() }
        : k,
    ),
  };
  next = award(next, `step:${slug}:${done}`, points.step, `${project.title}, step ${done + 1}`);
  if (withPhoto) next = award(next, `photo:${slug}:${done}`, points.progressPhoto, "Progress photo");
  if (done + 1 === project.steps.length) {
    const warm = project.track === "warmup";
    next = award(next, `finish:${slug}`, warm ? points.warmUp : points.finishPlushie, `Finished ${project.title}`);
  }
  return autoBadges(badge(next, "First Stitch"));
}

// ── Kits ────────────────────────────────────────────────────────────────

const holding: KitStatus[] = ["packed", "received", "in_progress"];
export const kitLimit = (kit: Pick<Kit, "level">) => (kit.level === "Maker" || kit.level === "Master Maker" ? 2 : 1);

export const myKits = (s: State) => s.kits.filter((k) => k.volunteer === ME);
// The kit to show on Home: the one furthest along that isn't donated.
export const currentKit = (s: State) =>
  myKits(s)
    .filter((k) => k.status !== "donated")
    .sort((a, b) => kitStatuses.indexOf(b.status) - kitStatuses.indexOf(a.status))[0];

export const nextKitProject = (s: State) => {
  const has = new Set(myKits(s).map((k) => k.slug));
  const path = [...firstPath.slice(startAt(s.skill)), ...(mastersUnlocked(s) ? projects.filter((p) => p.track === "master_makers") : [])];
  return path.find((p) => !has.has(p.slug) && !isFinished(s, p.slug)) ?? null;
};

// One request can wait while you finish the kit you have.
export const canRequest = (s: State) => !myKits(s).some((k) => k.status === "requested");

export function requestKit(s: State, delivery: Delivery): State {
  const project = nextKitProject(s);
  if (!project || !canRequest(s)) return s;
  const kit: Kit = {
    id: `me-${project.slug}`, volunteer: ME, level: level(s).name, chapter: "Berkeley", slug: project.slug,
    delivery, status: "requested", dates: { requested: today() }, lastActivity: today(),
  };
  return { ...s, delivery, kits: [...s.kits, kit] };
}

// Projects a volunteer can say they already have a kit for.
export const kitsICanAdd = (s: State) => projects.filter((p) => !myKits(s).some((k) => k.slug === p.slug && k.dates.received));

export function haveKit(s: State, slug: string): State {
  const project = projectBySlug(slug);
  if (!project || !kitsICanAdd(s).includes(project)) return s;
  const mine = myKits(s).find((k) => k.slug === slug);
  const inHand = myKits(s).filter((k) => holding.includes(k.status) && k.slug !== slug).length;
  if (mine?.status !== "packed" && inHand >= kitLimit({ level: level(s).name })) return s;
  const kit: Kit = {
    ...(mine ?? { id: `me-${slug}`, volunteer: ME, level: level(s).name, chapter: "Berkeley", slug, delivery: s.delivery, dates: {} }),
    status: "received", dates: { ...mine?.dates, received: today() }, due: addDays(today(), kitDays.due), lastActivity: today(),
  };
  return { ...s, kits: [...s.kits.filter((k) => k !== mine), kit] };
}

// Is there room for another kit in hand?
export const hasRoom = (s: State) => myKits(s).filter((k) => holding.includes(k.status)).length < kitLimit({ level: level(s).name });

function change(s: State, id: string, from: KitStatus[], update: (k: Kit) => Partial<Kit>): State {
  return { ...s, kits: s.kits.map((k) => (k.id === id && from.includes(k.status) ? { ...k, ...update(k) } : k)) };
}

const moveTo = (status: KitStatus) => (k: Kit) => ({ status, dates: { ...k.dates, [status]: today() }, lastActivity: today() });

// Volunteers move only Received → In progress → Finished → Dropped off.
export function volunteerNext(kit: Kit): KitStatus | null {
  return kit.status === "received" ? "in_progress" : kit.status === "in_progress" ? "finished" : kit.status === "finished" ? "dropped_off" : null;
}

export function advanceMyKit(s: State, id: string, withPhoto = false): State {
  const kit = s.kits.find((k) => k.id === id && k.volunteer === ME);
  const to = kit && volunteerNext(kit);
  if (!kit || !to) return s;
  if (to === "finished" && !isFinished(s, kit.slug)) return s; // finish the steps first
  let next = change(s, id, [kit.status], (k) => ({ ...moveTo(to)(k), photo: k.photo || withPhoto }));
  // No early bonus for kits the volunteer added themselves (never packed).
  if (to === "finished" && kit.dates.packed && kit.due && today() <= kit.due) {
    next = badge(award(next, `early:${id}`, points.beforeDueBonus, "Finished before the due date"), "Speedy Maker");
  }
  return next;
}

export const canExtend = (k: Kit) => !k.extended && !!k.due && (k.status === "received" || k.status === "in_progress");
export const extendKit = (s: State, id: string) =>
  change(s, id, ["received", "in_progress"], (k) => (canExtend(k) ? { extended: true, due: addDays(k.due!, kitDays.extension) } : {}));

// Officer actions.
export const canPack = (s: State, kit: Kit) =>
  kit.status === "requested" && s.kits.filter((k) => k.volunteer === kit.volunteer && holding.includes(k.status)).length < kitLimit(kit);
export const packKit = (s: State, id: string) => {
  const kit = s.kits.find((k) => k.id === id);
  return kit && canPack(s, kit) ? change(s, id, ["requested"], moveTo("packed")) : s;
};
export const receiveKit = (s: State, id: string) =>
  change(s, id, ["packed"], (k) => ({ ...moveTo("received")(k), due: addDays(today(), kitDays.due) }));
export const nudgeKit = (s: State, id: string) => change(s, id, kitStatuses, () => ({ nudged: true }));
export const collectKit = (s: State, id: string) => change(s, id, ["finished"], moveTo("dropped_off"));
export const reassignKit = (s: State, id: string, volunteer: string, chapter: string) =>
  change(s, id, ["packed", "received", "in_progress"], (k) => ({
    volunteer, chapter, level: "Seedling", status: "packed", dates: { requested: k.dates.requested, packed: today() },
    due: undefined, extended: false, nudged: false, lastActivity: today(),
  }));

export function donateKit(s: State, id: string): State {
  const kit = s.kits.find((k) => k.id === id);
  if (!kit || kit.status !== "dropped_off") return s;
  const next = change(s, id, ["dropped_off"], moveTo("donated"));
  if (kit.volunteer !== ME) return next;
  return autoBadges(badge(award(next, `donated:${id}`, points.donated, `${projectBySlug(kit.slug)?.title} donated`), "First Friend"));
}

// ── Rewards ─────────────────────────────────────────────────────────────

export const claimed = (s: State, reward: string) => s.redemptions.some((r) => r.volunteer === ME && r.reward === reward);

export function redeem(s: State, name: string): State {
  const reward = rewards.find((r) => r.name === name);
  if (!reward || claimed(s, name) || balance(s) < reward.cost) return s;
  const next = award(s, `reward:${name}`, -reward.cost, `Redeemed: ${name}`);
  return { ...next, redemptions: [...next.redemptions, { id: `me-${name}`, volunteer: ME, chapter: "Berkeley", reward: name, status: "requested" }] };
}

export const sendReward = (s: State, id: string): State => ({
  ...s,
  redemptions: s.redemptions.map((r) => (r.id === id ? { ...r, status: "sent" } : r)),
});

// ── Sample starting points ──────────────────────────────────────────────

// Other volunteers in the sample officer view. Made-up people.
function others(now: string): Kit[] {
  const kit = (n: number, volunteer: string, lvl: string, chapter: string, slug: string, status: KitStatus, days: number, quiet: number): Kit => ({
    id: `sample-${n}`, volunteer, level: lvl, chapter, slug, delivery: "chapter_box", status,
    dates: status === "requested" ? { requested: addDays(now, -days) } : { requested: addDays(now, -days - 2), received: addDays(now, -days), [status]: addDays(now, -quiet) },
    due: status === "requested" ? undefined : addDays(now, 21 - days), lastActivity: addDays(now, -quiet),
  });
  return [
    kit(1, "Test Jordan", "Seedling", "Berkeley", "squishy-octopus", "in_progress", 31, 27),
    kit(2, "Test Ana", "Maker", "Temple City", "sad-kitty", "finished", 18, 1),
    kit(3, "Test Chris", "Seedling", "New York", "squishy-octopus", "received", 44, 44),
    kit(4, "Test Lily", "Stitcher", "Temple City", "mini-teddy-bear", "in_progress", 12, 1),
    kit(5, "Test Sam", "Seedling", "New York", "pocket-pup", "in_progress", 29, 20),
    kit(6, "Test Noor", "Seedling", "Berkeley", "bouncy-chick", "requested", 1, 1),
  ];
}

const sampleRedemption: Redemption = { id: "sample-r1", volunteer: "Test Ana", chapter: "Temple City", reward: "Sticker pack", status: "requested" };

// A brand-new volunteer: takes the quiz first.
export function newVolunteer(): State {
  return {
    ...sampleSocial(), version: 5, skill: null, delivery: "chapter_box", ledger: [], steps: {}, photos: 0, activeDays: [],
    badges: [], kits: others(today()), redemptions: [sampleRedemption], joinedChallenge: false,
    threads: [], notes: sampleSocial().notes.filter((n) => n.to !== ME),
  };
}

const allSteps = (slug: string) => projectBySlug(slug)!.steps.length;

// "Maya" from the mockups: partway through Pocket Pup with 340 points (the
// mockup numbers leave out step points for the first two projects).
export function sampleVolunteer(): State {
  const now = today();
  const week = weekOf(now);
  const ago = (weeks: number) => addDays(week, -7 * weeks + 1);
  const entry = (key: string, amount: number, reason: string, date: string): Entry => ({ key, amount, reason, date });
  const mine = (slug: string, status: KitStatus, dates: Kit["dates"], due?: string): Kit => ({
    id: `me-${slug}`, volunteer: ME, level: "Stitcher", chapter: "Berkeley", slug, delivery: "chapter_box", status, dates, due, lastActivity: ago(1),
  });
  return {
    ...newVolunteer(),
    ...sampleSocial(now),
    skill: "beginner",
    ledger: [
      entry("quiz", 20, "Welcome quiz", ago(3)),
      entry("finish:bouncy-chick", 50, "Finished Bouncy Chick", ago(3)),
      entry("finish:squishy-octopus", 100, "Finished Squishy Octopus", ago(2)),
      entry("donated:me-squishy-octopus", 150, "Squishy Octopus donated", ago(1)),
      ...[0, 1].map((i) => entry(`step:pocket-pup:${i}`, 10, "Pocket Pup step", ago(1))),
    ],
    steps: { "bouncy-chick": allSteps("bouncy-chick"), "squishy-octopus": allSteps("squishy-octopus"), "pocket-pup": 2 },
    activeDays: [ago(3), ago(2), ago(1)],
    badges: ["Hello, Maker!", "First Friend", "First Stitch"],
    kits: [
      mine("squishy-octopus", "donated", { requested: ago(3), donated: ago(1) }),
      mine("pocket-pup", "in_progress", { requested: addDays(now, -11), packed: addDays(now, -10), received: addDays(now, -9), in_progress: ago(1) }, addDays(now, 12)),
      ...others(now),
    ],
  };
}
