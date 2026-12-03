// Owner: Megan (shared). Reads the signed-in person's quiz, steps, points,
// badges and kits from the database. Server code only. The database's privacy
// rules decide what comes back: volunteers get their own rows, chapter leads
// their chapter's kits, officers everything.
import { connection } from "next/server";
import { tablesMissing } from "@/lib/portal/data";
import { roleOf } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";
import { levelFor } from "./config";
import { ME, allBadges, type Delivery, type Entry, type Kit, type KitStatus, type Redemption, type Skill } from "./game";
import { isPreview } from "./preview";
import { projects } from "./projects";
import { sampleSocial, type Call, type Note, type NoteType, type Post, type ResourceType, type Review, type Shelter, type ShelterStatus, type Thread, type Topic } from "./social";

export type Challenge = { id: string; title: string; description: string; endsOn: string; joined: boolean };

export type Live = {
  officer: boolean;
  waiting: number; // under 13s still waiting for a parent (officers)
  skill: Skill | null;
  delivery: Delivery;
  ledger: Entry[];
  steps: Record<string, number>;
  activeDays: string[];
  badges: string[];
  kits: Kit[];
  myPhotos: { slug: string; step: number; url: string }[];
  people: { id: string; name: string }[]; // who an officer can give a kit to
  notes: Note[];
  read: string[];
  threads: Thread[];
  calls: Call[];
  posts: Post[];
  redemptions: Redemption[];
  shelters: Shelter[];
  rewards: { name: string; cost: number; active: boolean }[];
  materials: Record<string, [string, string][]>; // only projects officers have edited
  sent: { id: string; title: string; to: string; date: string }[]; // officer announcements
  challenges: Challenge[]; // running ones, newest first
  entries: { id: string; challenge: string; name: string }[]; // joined, not yet finished (officers)
};

const day = (time: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date(time));

function label(key: string) {
  const [kind, slug, step] = key.split(":");
  const title = projects.find((p) => p.slug === slug)?.title ?? "Project";
  if (kind === "quiz") return "Welcome quiz";
  if (kind === "photo") return "Progress photo";
  if (kind === "reward") return "Reward claimed";
  if (kind === "theme") return "Monthly challenge";
  if (kind === "mentor") return "Mentored a beginner";
  if (kind === "step") return `${title}, step ${Number(step) + 1}`;
  if (kind === "finish") return `Finished ${title}`;
  if (kind === "early") return "Finished before the due date";
  if (kind === "donated") return "Plushie donated";
  return key;
}

// Without generated types, Supabase can't tell these joins return one row.
const one = <T,>(value: unknown) => value as T | null;

// null means "use the practice version": preview mode, signed out, or the
// database update for steps and kits hasn't been applied yet.
export async function getLive(): Promise<Live | null> {
  await connection();
  if (isPreview()) return null;
  const db = await createClient();
  const { data: auth } = await db.auth.getClaims();
  const me = auth?.claims.sub;
  if (!me) return null;

  const [kitRows, profiles, ledger, steps, badges, role, shots] = await Promise.all([
    db.from("kits").select("id, volunteer_id, delivery, status, requested_at, packed_at, received_at, due_date, extended, finished_photo_url, donated_at, nudged_at, last_activity_at, projects(slug)").order("requested_at"),
    db.from("profiles").select("id, first_name, chapter_id, skill_level, delivery_pref, is_under_13, parent_consent_at, deactivated_at, chapters(name)"),
    db.from("points_ledger").select("volunteer_id, amount, reason, created_at").order("created_at"),
    db.from("step_progress").select("completed_at, project_steps(projects(slug))").eq("volunteer_id", me),
    db.from("user_badges").select("earned_at, badges(name)").eq("volunteer_id", me).order("earned_at"),
    roleOf(db, me),
    db.from("step_progress").select("volunteer_id, photo_url, project_steps(sort_order, projects(slug))").not("photo_url", "is", null).order("completed_at", { ascending: false }).limit(300),
  ]);
  // 42703: the new kit columns aren't there yet.
  if (kitRows.error && (kitRows.error.code === "42703" || tablesMissing(kitRows.error))) return null;
  if (kitRows.error || profiles.error || ledger.error || steps.error || badges.error || shots.error) {
    throw new Error("Couldn't load your portal. Refresh to try again.");
  }

  const people = new Map(profiles.data.map((p) => [p.id, p]));
  const mine = people.get(me);
  const earned = new Map<string, number>();
  for (const e of ledger.data) earned.set(e.volunteer_id, (earned.get(e.volunteer_id) ?? 0) + Math.max(0, e.amount));

  const done: Record<string, number> = {};
  for (const row of steps.data) {
    const slug = one<{ projects: { slug: string } }>(row.project_steps)?.projects.slug;
    if (slug) done[slug] = (done[slug] ?? 0) + 1;
  }

  // Private links that stop working after an hour. People who may not see a
  // photo (chapter leads) simply get no link.
  const paths = [...shots.data.map((s) => s.photo_url), ...kitRows.data.map((k) => k.finished_photo_url)].filter((p): p is string => !!p);
  const links = new Map<string, string>();
  if (paths.length) {
    const { data } = await db.storage.from("portal-photos").createSignedUrls(paths, 3600);
    for (const item of data ?? []) if (item.path && item.signedUrl) links.set(item.path, item.signedUrl);
  }
  const photos = shots.data.flatMap((s) => {
    const info = one<{ sort_order: number; projects: { slug: string } }>(s.project_steps);
    const url = links.get(s.photo_url!);
    return info && url ? [{ volunteer: s.volunteer_id, slug: info.projects.slug, step: info.sort_order, url }] : [];
  });

  const kits: Kit[] = kitRows.data.map((k) => {
    const owner = people.get(k.volunteer_id);
    const dates: Kit["dates"] = {};
    for (const [status, time] of [["requested", k.requested_at], ["packed", k.packed_at], ["received", k.received_at], ["donated", k.donated_at]] as const) {
      if (time) dates[status] = day(time);
    }
    return {
      id: k.id,
      volunteer: k.volunteer_id === me ? ME : k.volunteer_id,
      name: k.volunteer_id === me ? "You" : (owner?.first_name ?? "Volunteer"),
      level: levelFor(earned.get(k.volunteer_id) ?? 0).name,
      chapter: one<{ name: string }>(owner?.chapters)?.name ?? "No chapter",
      slug: one<{ slug: string }>(k.projects)?.slug ?? "",
      delivery: k.delivery as Delivery,
      status: k.status as KitStatus,
      dates,
      due: k.due_date ?? undefined,
      extended: k.extended,
      nudged: !!k.nudged_at,
      lastActivity: day(k.last_activity_at),
      photo: !!k.finished_photo_url,
      photoLinks: [
        ...(links.has(k.finished_photo_url ?? "") ? [links.get(k.finished_photo_url!)!] : []),
        ...photos.filter((p) => p.volunteer === k.volunteer_id && p.slug === one<{ slug: string }>(k.projects)?.slug).map((p) => p.url),
      ],
    };
  });

  const comms = await getComms(db, me, role === "officer", mine?.chapter_id ?? null, people);
  if (!comms) return null;

  return {
    ...comms,
    officer: role === "officer",
    waiting: role === "officer" ? profiles.data.filter((p) => p.is_under_13 && !p.parent_consent_at && !p.deactivated_at).length : 0,
    skill: (mine?.skill_level ?? null) as Skill | null,
    delivery: (mine?.delivery_pref ?? "chapter_box") as Delivery,
    ledger: ledger.data.filter((e) => e.volunteer_id === me).map((e) => ({ key: e.reason, amount: e.amount, reason: label(e.reason), date: day(e.created_at) })),
    steps: done,
    activeDays: steps.data.map((s) => day(s.completed_at)),
    badges: badges.data.map((b) => one<{ name: string }>(b.badges)?.name ?? "").filter((n) => allBadges.includes(n)),
    kits,
    myPhotos: photos.filter((p) => p.volunteer === me),
    people: role === "officer"
      ? profiles.data.filter((p) => (p.is_under_13 === false || p.parent_consent_at) && !p.deactivated_at).map((p) => ({ id: p.id, name: p.first_name }))
      : [],
  };
}

type Db = Awaited<ReturnType<typeof createClient>>;
type Person = { first_name: string; chapters: unknown };

// Inbox, help, community, rewards, materials and shelter requests.
async function getComms(db: Db, me: string, officer: boolean, myChapter: string | null, people: Map<string, Person>) {
  const [feed, notes, reads, threads, calls, redemptions, rewards, materials, shelters, chapters, challenges, joins] = await Promise.all([
    db.rpc("community_feed"),
    db.from("notifications").select("id, user_id, chapter_id, type, title, body, action_label, action_url, event_date, created_at").order("created_at", { ascending: false }).limit(300),
    db.from("notification_reads").select("notification_id").eq("user_id", me),
    db.from("message_threads").select("id, volunteer_id, topic, status, messages(sender_name, from_officer, body, photo_url, created_at)").order("created_at").order("created_at", { referencedTable: "messages" }).limit(200),
    db.from("help_call_requests").select("id, volunteer_id, status, created_at").order("created_at").limit(200),
    db.from("redemptions").select("id, volunteer_id, status, rewards(name)").order("created_at").limit(300),
    db.from("rewards").select("name, cost, active").order("cost"),
    db.from("projects").select("slug, materials"),
    officer
      ? db.from("plushie_requests").select("id, organization, org_type, children, ages, handmade, needed_by, status").order("created_at", { ascending: false }).limit(200)
      : Promise.resolve({ data: [], error: null }),
    db.from("chapters").select("id, name"),
    db.from("challenges").select("id, title, description, ends_on").eq("active", true).gte("ends_on", day(new Date().toISOString())).order("created_at", { ascending: false }),
    db.from("challenge_joins").select("id, challenge_id, volunteer_id, completed_at").order("joined_at").limit(500),
  ]);
  // The database update for these stages hasn't been applied yet.
  if ((feed.error && tablesMissing(feed.error)) || (challenges.error && tablesMissing(challenges.error))) return null;
  if (feed.error || notes.error || reads.error || threads.error || calls.error || redemptions.error || rewards.error || materials.error || shelters.error || chapters.error || challenges.error || joins.error) {
    throw new Error("Couldn't load your portal. Refresh to try again.");
  }

  const who = (id: string) => (id === me ? ME : id);
  const first = (id: string) => (id === me ? "You" : (people.get(id)?.first_name ?? "Volunteer"));
  const chapterOf = (id: string) => one<{ name: string }>(people.get(id)?.chapters)?.name ?? "No chapter";

  type FeedReply = { id: string; author_id: string; author: string; body: string; status: Review; earned: number; officer: boolean };
  type FeedPost = { id: string; kind: Post["kind"]; author_id: string; author: string; chapter: string; title: string; status: Review; tag: string | null; url: string | null; photo: string | null; cheers: number; cheered: boolean; saves: number; saved: boolean; replies: FeedReply[] };
  const rows = feed.data as FeedPost[];
  const paths = [...rows.map((p) => p.photo), ...threads.data.flatMap((t) => (t.messages as { photo_url: string | null }[]).map((m) => m.photo_url))].filter((p): p is string => !!p);
  const links = new Map<string, string>();
  if (paths.length) {
    const { data } = await db.storage.from("portal-photos").createSignedUrls(paths, 3600);
    for (const item of data ?? []) if (item.path && item.signedUrl) links.set(item.path, item.signedUrl);
  }

  const posts: Post[] = [
    ...rows.map((p) => ({
      id: p.id, kind: p.kind, author: who(p.author_id), name: p.author_id === me ? "You" : p.author, chapter: p.chapter, title: p.title, status: p.status,
      tag: p.kind === "photo" ? (p.tag ?? undefined) : undefined, resource: p.kind === "resource" ? ((p.tag ?? "tip") as ResourceType) : undefined,
      url: p.url ?? undefined, image: p.photo ? links.get(p.photo) : undefined, cheers: p.cheers, cheered: p.cheered, saves: p.saves, saved: p.saved,
      replies: p.replies.map((r) => ({ id: r.id, author: who(r.author_id), name: r.author_id === me ? "You" : r.author, level: levelFor(r.earned).name, officer: r.officer, body: r.body, status: r.status })),
    })),
    // Bluemont's own plushie photos, so the wall is never empty.
    ...sampleSocial().posts.filter((p) => p.image?.startsWith("/community-photos/")).map((p) => ({ ...p, gallery: true })),
  ];

  // Officers can read every notification; the inbox shows only their own.
  const forMe = notes.data.filter((n) => n.user_id === me || (!n.user_id && (!n.chapter_id || n.chapter_id === myChapter)));
  const chapterName = new Map(chapters.data.map((c) => [c.id, c.name]));

  return {
    notes: forMe.reverse().map((n) => ({
      id: n.id, to: ME, type: n.type as NoteType, title: n.title, body: n.body, date: day(n.created_at), eventDate: n.event_date ?? undefined,
      action: n.action_url ? { label: n.event_date ? "Add to calendar" : (n.action_label ?? "Open"), href: n.action_url } : undefined,
    })),
    read: reads.data.map((r) => r.notification_id as string),
    threads: threads.data.map((t) => ({
      id: t.id, volunteer: who(t.volunteer_id), name: first(t.volunteer_id), chapter: chapterOf(t.volunteer_id), topic: t.topic as Topic, open: t.status === "open",
      messages: (t.messages as { sender_name: string; from_officer: boolean; body: string; photo_url: string | null; created_at: string }[]).map((m) => ({
        from: m.sender_name, officer: m.from_officer, body: m.body, date: day(m.created_at), photo: m.photo_url ? links.get(m.photo_url) : undefined,
      })),
    })),
    calls: calls.data.map((c) => ({ id: c.id, volunteer: who(c.volunteer_id), name: first(c.volunteer_id), chapter: chapterOf(c.volunteer_id), date: day(c.created_at), done: c.status === "done" })),
    posts,
    redemptions: redemptions.data.map((r) => ({
      id: r.id, volunteer: who(r.volunteer_id), name: first(r.volunteer_id), chapter: chapterOf(r.volunteer_id),
      reward: one<{ name: string }>(r.rewards)?.name ?? "Reward", status: r.status as Redemption["status"],
    })),
    rewards: rewards.data,
    challenges: challenges.data.map((c) => ({
      id: c.id, title: c.title, description: c.description, endsOn: c.ends_on,
      joined: joins.data.some((j) => j.challenge_id === c.id && j.volunteer_id === me),
    })),
    entries: officer
      ? joins.data.filter((j) => !j.completed_at).map((j) => ({ id: j.id, challenge: j.challenge_id, name: first(j.volunteer_id) }))
      : [],
    materials: Object.fromEntries(materials.data.filter((p) => (p.materials as unknown[])?.length).map((p) => [p.slug, p.materials as [string, string][]])),
    shelters: (shelters.data ?? []).map((r) => ({
      id: r.id, organization: r.organization, type: r.org_type ?? "Not given", children: r.children, ages: r.ages,
      handmade: r.handmade ?? "Not given", neededBy: r.needed_by ?? "", status: (r.status[0].toUpperCase() + r.status.slice(1)) as ShelterStatus,
    })),
    sent: officer
      ? notes.data.filter((n) => !n.user_id).slice(0, 20).map((n) => ({ id: n.id, title: n.title, to: n.chapter_id ? (chapterName.get(n.chapter_id) ?? "A chapter") : "Everyone", date: day(n.created_at) }))
      : [],
  };
}
