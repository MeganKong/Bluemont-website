// Owner: Megan (shared). Rules for the inbox, help messages, community and
// shelter requests in the prototype. Like game.ts: no screens, no database.
import { kitDays } from "./config";
import { ME, addDays, daysBetween, today, type Kit, type State } from "./game";
import { projectBySlug } from "./projects";

export type NoteType = "message" | "drop_off" | "kit" | "fundraiser" | "event" | "reward" | "community";
export type Note = {
  id: string;
  to: string; // ME, "all", a chapter name, or a volunteer's first name
  type: NoteType;
  title: string;
  body: string;
  date: string;
  action?: { label: string; href: string };
  eventDate?: string; // drop-off days and events, for "Add to calendar"
};

export type Topic = "stuck" | "kit" | "drop_off" | "other";
export const topics: Record<Topic, { label: string; goesTo: string }> = {
  stuck: { label: "Stuck on a step", goesTo: "Learning team (experienced makers)" },
  kit: { label: "Kit or supplies", goesTo: "Kit logistics officer" },
  drop_off: { label: "Drop-off or pickup", goesTo: "Your chapter lead" },
  other: { label: "Something else", goesTo: "Bluemont officers" },
}; // In the database this routing lives in the "settings" table.

export type Message = { from: string; officer: boolean; body: string; date: string; photo?: string };
export type Thread = { id: string; name?: string; volunteer: string; chapter: string; topic: Topic; open: boolean; messages: Message[] };
export type Call = { id: string; name?: string; volunteer: string; chapter: string; date: string; done: boolean };

export type Review = "pending" | "approved" | "hidden";
export type Reply = { id: string; name?: string; author: string; level: string; officer: boolean; body: string; status: Review };
export type ResourceType = "video" | "pattern" | "tip";
export type Post = {
  id: string;
  kind: "photo" | "resource" | "question";
  author: string;
  name?: string; // first name, for saved posts
  gallery?: boolean; // a Bluemont photo that can't be cheered
  chapter: string;
  title: string;
  status: Review;
  tag?: string;
  image?: string; // a file in public/, or a small photo kept in this browser
  alt?: string; // what the picture shows, for screen readers
  resource?: ResourceType;
  url?: string;
  cheers: number;
  cheered?: boolean;
  saves: number;
  saved?: boolean;
  replies: Reply[];
};

export const shelterStatuses = ["New", "Contacted", "Scheduled", "Delivered", "Declined"] as const;
export type ShelterStatus = (typeof shelterStatuses)[number];
export type Shelter = {
  id: string; organization: string; type: string; children: number; ages: string; handmade: string; neededBy: string; status: ShelterStatus;
};

const myChapter = "Berkeley";
let counter = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${counter++}`;

// ── Notifications ───────────────────────────────────────────────────────

export const myNotes = (s: State) => s.notes.filter((n) => n.to === ME || n.to === "all" || n.to === myChapter).slice().reverse();
export const unreadCount = (s: State) => myNotes(s).filter((n) => !s.read.includes(n.id)).length;
export const markRead = (s: State, ids: string[]): State => ({ ...s, read: [...new Set([...s.read, ...ids])] });

export function notify(s: State, note: Omit<Note, "id" | "date"> & { id?: string }): State {
  if (note.id && s.notes.some((n) => n.id === note.id)) return s;
  return { ...s, notes: [...s.notes, { ...note, id: note.id ?? newId("n"), date: today() }] };
}

// What an officer action tells the volunteer.
export function kitNote(s: State, kit: Kit, what: "packed" | "received" | "nudge" | "donated"): State {
  const project = projectBySlug(kit.slug)!;
  const text = {
    packed: [`Your ${project.title} kit is packed`, "An officer will get it to you soon.", "Track kit", "/portal/plushies"],
    received: [`Your ${project.title} kit arrived`, `Please finish within ${kitDays.due} days. You can do it!`, "Start making", `/portal/learn/${kit.slug}`],
    nudge: [`${project.plushie} misses you`, "Just a friendly hello. Ready for your next step?", "Open project", `/portal/learn/${kit.slug}`],
    donated: [`A kid gets ${project.plushie}!`, "Thank you for making someone's day.", "See my plushies", "/portal/plushies"],
  }[what];
  return notify(s, { to: kit.volunteer, type: "kit", title: text[0], body: text[1], action: { label: text[2], href: text[3] } });
}

// Reminders by days since the kit arrived. The live version will run once a
// day in the database; the prototype checks when you open the portal.
export function withReminders(s: State, now = today()): State {
  let next = s;
  for (const kit of s.kits) {
    if (kit.volunteer !== ME || !kit.dates.received || !(kit.status === "received" || kit.status === "in_progress")) continue;
    const days = daysBetween(kit.dates.received, now);
    const project = projectBySlug(kit.slug)!;
    const href = `/portal/learn/${kit.slug}`;
    if (days >= kitDays.reminder) {
      next = notify(next, { id: `r10-${kit.id}`, to: ME, type: "kit", title: `How is ${project.plushie} coming along?`, body: "Here's the video for your next step.", action: { label: "Watch next step", href } });
    }
    if (days >= kitDays.due && !kit.extended) {
      next = notify(next, { id: `r21-${kit.id}`, to: ME, type: "kit", title: "Need more time?", body: "You can add one extra week with one tap.", action: { label: "Extend my kit", href: "/portal/plushies" } });
    }
  }
  return next;
}

// An .ics file, which phone and computer calendars can open.
export function calendarFile(note: Note) {
  const day = (note.eventDate ?? note.date).replaceAll("-", "");
  const end = addDays(note.eventDate ?? note.date, 1).replaceAll("-", "");
  const text = (value: string) => value.replace(/[\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Bluemont//Portal//EN", "BEGIN:VEVENT",
    `UID:${note.id}@bluemont`, `DTSTAMP:${today().replaceAll("-", "")}T000000Z`,
    `DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${text(note.title)}`, `DESCRIPTION:${text(note.body)}`, "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
}

// ── Help ────────────────────────────────────────────────────────────────

export function sendMessage(s: State, topic: Topic, body: string, photo?: string): State {
  const message: Message = { from: "You", officer: false, body: body.trim().slice(0, 2000), date: today(), photo };
  if (!message.body) return s;
  const existing = s.threads.find((t) => t.volunteer === ME && t.topic === topic && t.open);
  return {
    ...s,
    threads: existing
      ? s.threads.map((t) => (t === existing ? { ...t, messages: [...t.messages, message] } : t))
      : [...s.threads, { id: newId("t"), volunteer: ME, chapter: myChapter, topic, open: true, messages: [message] }],
  };
}

export function officerReply(s: State, threadId: string, body: string, officer: string): State {
  const thread = s.threads.find((t) => t.id === threadId);
  const text = body.trim().slice(0, 2000);
  if (!thread || !text) return s;
  const next = { ...s, threads: s.threads.map((t) => (t === thread ? { ...t, messages: [...t.messages, { from: officer, officer: true, body: text, date: today() }] } : t)) };
  return notify(next, { to: thread.volunteer, type: "message", title: `${officer} replied to you`, body: text.slice(0, 140), action: { label: "Read", href: "/portal/help" } });
}

export const closeThread = (s: State, id: string): State => ({ ...s, threads: s.threads.map((t) => (t.id === id ? { ...t, open: false } : t)) });
export const hasOpenCall = (s: State) => s.calls.some((c) => c.volunteer === ME && !c.done);
export const bookCall = (s: State): State =>
  hasOpenCall(s) ? s : { ...s, calls: [...s.calls, { id: newId("c"), volunteer: ME, chapter: myChapter, date: today(), done: false }] };
export const finishCall = (s: State, id: string): State => ({ ...s, calls: s.calls.map((c) => (c.id === id ? { ...c, done: true } : c)) });

// ── Community ───────────────────────────────────────────────────────────

// Everything new waits for an officer before others can see it.
function addPost(s: State, post: Pick<Post, "kind" | "title" | "image" | "tag">): State {
  const title = post.title.trim().slice(0, 120);
  if (!title) return s;
  return { ...s, posts: [{ ...post, title, id: newId("p"), author: ME, chapter: myChapter, status: "pending", cheers: 0, saves: 0, replies: [] }, ...s.posts] };
}
export const sharePhoto = (s: State, title: string, image?: string) => addPost(s, { kind: "photo", title, image, tag: "New" });
export const askQuestion = (s: State, title: string) => addPost(s, { kind: "question", title });

const editPost = (s: State, id: string, change: (p: Post) => Partial<Post>): State => ({ ...s, posts: s.posts.map((p) => (p.id === id ? { ...p, ...change(p) } : p)) });
export const toggleCheer = (s: State, id: string) => editPost(s, id, (p) => ({ cheered: !p.cheered, cheers: p.cheers + (p.cheered ? -1 : 1) }));
export const toggleSave = (s: State, id: string) => editPost(s, id, (p) => ({ saved: !p.saved, saves: p.saves + (p.saved ? -1 : 1) }));
export const addReply = (s: State, id: string, body: string) =>
  body.trim()
    ? editPost(s, id, (p) => ({ replies: [...p.replies, { id: newId("re"), author: ME, level: "", officer: false, body: body.trim().slice(0, 1000), status: "pending" }] }))
    : s;
export const reviewPost = (s: State, id: string, status: Review) => editPost(s, id, () => ({ status }));
export const reviewReply = (s: State, postId: string, replyId: string, status: Review) =>
  editPost(s, postId, (p) => ({ replies: p.replies.map((r) => (r.id === replyId ? { ...r, status } : r)) }));

// ── Shelter requests ────────────────────────────────────────────────────

export const addShelter = (s: State, shelter: Omit<Shelter, "id" | "status">): State => ({ ...s, shelters: [...s.shelters, { ...shelter, id: newId("s"), status: "New" }] });
export const setShelterStatus = (s: State, id: string, status: ShelterStatus): State => ({ ...s, shelters: s.shelters.map((x) => (x.id === id ? { ...x, status } : x)) });

// ── Sample content (made-up people) ─────────────────────────────────────

export function sampleSocial(now = today()) {
  const saturday = addDays(now, ((6 - new Date(`${now}T12:00:00Z`).getUTCDay() + 7) % 7) || 7);
  const note = (n: number, to: string, type: NoteType, title: string, body: string, ago: number, label: string, href: string, eventDate?: string): Note =>
    ({ id: `sample-n${n}`, to, type, title, body, date: addDays(now, -ago), action: { label, href }, eventDate });
  const post = (id: string, kind: Post["kind"], author: string, chapter: string, title: string, extra: Partial<Post> = {}): Post =>
    ({ id, kind, author, chapter, title, status: "approved", cheers: 0, saves: 0, replies: [], ...extra });
  // Officer first names are the ones on the About page (Megan asked for them).
  const bluemontPhoto = (id: string, file: string, title: string, alt: string, by = "Bluemont") =>
    post(id, "photo", by, "", title, { image: `/community-photos/${file}`, alt });
  return {
    read: ["sample-n6"],
    emailToo: false,
    // Oldest first.
    notes: [
      note(6, "all", "event", "Winter Friends challenge started", "Make any snowy animal by Dec 31 for 75 pts.", 3, "See challenge", "/portal/learn"),
      note(5, ME, "reward", "Sticker pack is ready to claim", "You have enough points.", 2, "Claim", "/portal/rewards"),
      note(4, "all", "fundraiser", "Holiday drive is live", "Help us fill more kits before winter break. Share it with family!", 2, "Donate or share", "/donate"),
      note(3, "Berkeley", "drop_off", "Drop-off day at your chapter box", "Bring finished plushies. [PLACEHOLDER: time and place from your chapter lead]", 1, "Add to calendar", "/portal/inbox", saturday),
      note(2, ME, "message", "Test Officer replied to you", "“Totally okay, it gives him personality!”", 0, "Read", "/portal/help"),
    ],
    threads: [
      {
        id: "sample-t1", volunteer: ME, chapter: myChapter, topic: "stuck" as Topic, open: true,
        messages: [
          { from: "You", officer: false, body: "My pup's ears came out different sizes. Is that okay?", date: addDays(now, -1) },
          { from: "Test Officer", officer: true, body: "Totally okay, it gives him personality! For even ears, count your stitches each round and rewatch at 4:43.", date: now },
        ],
      },
    ] as Thread[],
    calls: [] as Call[],
    posts: [
      // Real photos of Bluemont plushies (public/community-photos/README.md).
      bluemontPhoto("w1", "plushies-in-pink-tissue.jpg", "Friends in pink tissue", "Elephants, bears, seals, a penguin and a manatee in pink tissue paper", "Megan"),
      bluemontPhoto("w2", "pink-and-blue-whales.jpg", "Two little whales", "A pink whale and a light blue whale side by side", "Nika"),
      bluemontPhoto("w3", "bunny-and-snail.jpg", "Bunny and snail", "A white bunny and a pink snail with a red shell", "Sophia"),
      bluemontPhoto("w4", "turtle-and-stingray.jpg", "Turtle and stingray", "A pastel turtle and a blue stingray", "Adhya"),
      bluemontPhoto("w5", "hamsters-in-box.jpg", "Hamsters in a box", "Two hamster plushies and a bear in a box with green paper", "Iris"),
      bluemontPhoto("w7", "box-of-whales.jpg", "A box of whales", "A cardboard box of navy, brown, white and light blue whales", "Megan"),
      bluemontPhoto("w8", "blue-whale-closeup.jpg", "Blue whale close-up", "Close-up of a light blue whale plushie with a cream belly", "Nika"),
      bluemontPhoto("w9", "plushie-pile-1.jpg", "Finished plushies", "A big pile of finished plushies in many colors, laid out on a white sheet"),
      bluemontPhoto("w10", "plushie-pile-2.jpg", "Even more plushies", "A second big pile of finished plushies, laid out on a white sheet"),
      bluemontPhoto("w11", "bag-of-plushies.jpg", "Ready to deliver", "A paper bag full of white, green, blue and yellow plushies", "Sophia"),
      bluemontPhoto("w12", "bag-of-plushies-yellow-orange.jpg", "A bright bagful", "A bag of yellow, orange, mint, blue and brown plushies", "Adhya"),
      post("w6", "photo", "Test Sam", "New York", "Lenny the Octopus", { tag: "New", status: "pending" }),
      post("r1", "resource", "Test Ana", "Temple City", "How to make a bobble stitch", { resource: "video", url: "https://youtu.be/1Xrgf1hOxNs", saves: 18 }),
      post("r2", "resource", "An officer", "", "Chain 2 instead of a magic ring with velvet yarn", { resource: "tip", saves: 32 }),
      post("r3", "resource", "Test Lily", "Temple City", "Free no-sew octopus pattern by Sweet Softies", { resource: "pattern", url: "https://www.sweetsofties.com/2022/07/octopus-squish.html", saves: 11 }),
      post("q1", "question", "Test Jordan", "Berkeley", "Why does my velvet yarn keep shedding?", {
        replies: [{ id: "q1a", author: "Test Ana", level: "Maker", officer: false, body: "Don't tug it tight, and try not to undo it more than once. It loses fluff each time.", status: "approved" }],
      }),
      post("q2", "question", "Test Sam", "New York", "Can I use a 6 mm hook instead of 5 mm?", {
        replies: [{ id: "q2a", author: "Test Officer", level: "", officer: true, body: "Yes! Close enough is fine.", status: "approved" }],
      }),
    ],
    shelters: [
      { id: "sample-s1", organization: "[Sample family shelter]", type: "Shelter", children: 12, ages: "3–7", handmade: "Yes", neededBy: addDays(now, 18), status: "New" as ShelterStatus },
      { id: "sample-s2", organization: "[Sample children's hospital]", type: "Hospital", children: 30, ages: "Mixed ages", handmade: "Not sure", neededBy: addDays(now, 44), status: "New" as ShelterStatus },
    ],
  };
}
