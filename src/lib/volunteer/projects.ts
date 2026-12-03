// Owner: Megan (shared). The crochet projects, matching the ones added by
// supabase/migrations/*_portal_foundation.sql. Step times come from the
// chapter lists in each video's YouTube description (checked December 2026).
// We only embed videos and show YouTube's thumbnails; nothing is downloaded.

// "at" is where the step starts, in seconds. "video" is only for projects
// split over two videos.
export type Step = { title: string; at: number; tip: string; fix?: string; video?: string };

export type Project = {
  slug: string;
  title: string;
  plushie: string; // the plushie's name
  line: string; // one-line personality
  track: "warmup" | "first_friends" | "master_makers";
  teaches: string;
  hours: string;
  youtubeId: string;
  youtubeIdLeft?: string;
  designer: string;
  creditUrl: string;
  source: number;
  color: string; // card art background
  steps: Step[];
  // Picked for us, but an officer still has to say yes.
  needsApproval?: boolean;
  // Set when YouTube only has a small thumbnail for the video.
  smallPicture?: boolean;
};

const fix = "Stitches too tight? Loosen your grip and pull the loop up a little taller.";

const count = "Count stitches out loud.";
const lenny2 = "MYGPSd7i_FI"; // Lenny, part 2

export const projects: Project[] = [
  {
    slug: "bouncy-chick", title: "Bouncy Chick", plushie: "Pip", line: "Pip hops at everything.", track: "warmup",
    teaches: "Magic ring, single crochet, increases", hours: "about 1 hr", youtubeId: "MgnsY12ytX8", designer: "Avocado Handmade",
    creditUrl: "https://www.youtube.com/watch?v=MgnsY12ytX8", source: 7, color: "bg-portal-butter", needsApproval: true, smallPicture: true,
    steps: [
      { title: "Magic ring and first round", at: 26, tip: "Velvet yarn can snap, so pull the ring closed gently.", fix },
      { title: "Make it bigger (rounds 2 and 3)", at: 99, tip: count, fix },
      { title: "Rounds 4 to 6, with little wings", at: 256, tip: count, fix },
      { title: "Round out the body (rounds 7 to 9)", at: 480, tip: "Use a stitch marker at the start of each round.", fix },
      { title: "Start closing (rounds 10 and 11)", at: 722, tip: "Add the eyes and stuffing before the hole gets small." },
      { title: "Close it up", at: 853, tip: "The video puts the eyes between rounds 5 and 6, with the beak stitched there too." },
    ],
  },
  {
    slug: "squishy-octopus", title: "Squishy Octopus", plushie: "Inky", line: "Inky gives eight hugs at once.", track: "first_friends",
    teaches: "Magic ring, single crochet", hours: "about 20 min", youtubeId: "CQllto9Q60s", designer: "Sweet Softies",
    creditUrl: "https://www.sweetsofties.com/2022/07/octopus-squish.html", source: 1, color: "bg-portal-lavender",
    steps: [
      { title: "Materials", at: 10, tip: "Lay everything out before you start." },
      { title: "Crochet the octopus", at: 36, tip: "Pause the video as often as you like.", fix },
      { title: "Finished look", at: 972, tip: "Pull the tentacles down, or curl them up so Inky can sit." },
    ],
  },
  {
    slug: "pocket-pup", title: "Pocket Pup", plushie: "Biscuit", line: "Biscuit loves belly rubs and muddy puddles.", track: "first_friends",
    teaches: "Increases, bobbles, safety eyes", hours: "about 2 hrs", youtubeId: "WsDsB_ANuVY", youtubeIdLeft: "UIl30wN-AsU",
    designer: "Yarn Society", creditUrl: "https://www.youtube.com/watch?v=WsDsB_ANuVY", source: 2, color: "bg-portal-fur",
    steps: [
      { title: "Gather your supplies", at: 28, tip: "Any chunky chenille color works. Lay everything out first." },
      { title: "Start the head", at: 34, tip: "Chain 2 instead of a magic ring; velvet yarn hides the hole.", fix },
      { title: "Ears", at: 283, tip: "Count stitches out loud. Pull gently so the fluff stays on.", fix },
      { title: "Bobble round", at: 770, tip: "Use a stitch marker at the start of each round.", fix },
      { title: "Eyes and nose", at: 1085, tip: "Push safety eyes in before you close the head." },
      { title: "Body and finish", at: 1173, tip: "Stuff firmly so Biscuit stays huggable." },
    ],
  },
  {
    slug: "mini-teddy-bear", title: "Mini Teddy Bear", plushie: "Maple", line: "Maple is the best at naps.", track: "first_friends",
    teaches: "Shaping a body, face details", hours: "about 2 hrs", youtubeId: "YduN0969W3s", designer: "Amigurumis Atina",
    creditUrl: "https://www.youtube.com/watch?v=YduN0969W3s", source: 3, color: "bg-portal-sand",
    steps: [
      { title: "Materials", at: 10, tip: "Lay everything out before you start." },
      { title: "Body", at: 34, tip: "Use a stitch marker at the start of each round.", fix },
      { title: "Face details", at: 1407, tip: "Pin the face before you sew it." },
      { title: "Finished bear", at: 1503, tip: "Weave in the ends and give it a squeeze." },
    ],
  },
  {
    slug: "flipper-the-whale", title: "Flipper the Whale", plushie: "Flipper", line: "Flipper waves hello to everyone.", track: "first_friends",
    teaches: "Changing colors", hours: "about 2 hrs", youtubeId: "uHppJQBMFf8", designer: "Sweet Softies",
    creditUrl: "https://www.sweetsofties.com/2023/03/flipper-friends.html", source: 4, color: "bg-portal-blue-tint",
    steps: [
      { title: "Materials", at: 75, tip: "The video makes three sea friends. Follow it for the whale." },
      { title: "Body", at: 104, tip: count, fix },
      { title: "Flippers", at: 1454, tip: "Try to make both the same size.", fix },
      { title: "Tail", at: 1674, tip: count, fix },
      { title: "Finished look", at: 2446, tip: "Weave in the ends and give Flipper a squeeze." },
    ],
  },
  {
    slug: "sad-kitty", title: "Sad Kitty", plushie: "Mochi", line: "Mochi cheers up when you hold them.", track: "master_makers",
    teaches: "No-sew", hours: "about 2 hrs", youtubeId: "DEX8ZQAJD-I", youtubeIdLeft: "0McWy2K4A6g", designer: "Yarn Society",
    creditUrl: "https://www.ravelry.com/patterns/library/sad-kitty", source: 5, color: "bg-portal-butter",
    steps: [
      { title: "Supplies", at: 47, tip: "Lay everything out before you start." },
      { title: "Round 1", at: 65, tip: count, fix },
      { title: "Ears (round 5)", at: 549, tip: count, fix },
      { title: "Round 6 onward", at: 710, tip: "Use a stitch marker at the start of each round.", fix },
      { title: "Embroider the nose", at: 1087, tip: "Take your time; you can redo a stitch." },
      { title: "Safety eyes", at: 1176, tip: "Check both eyes are level before you lock them." },
      { title: "Secure the ears", at: 1343, tip: "Give each ear a gentle tug to check it." },
      { title: "Finish the body", at: 1944, tip: "Stuff firmly so Mochi stays huggable." },
      { title: "Tail", at: 2019, tip: count, fix },
      { title: "Whiskers", at: 2182, tip: "Trim whiskers a little at a time." },
    ],
  },
  {
    slug: "lenny-the-octopus", title: "Lenny the Octopus", plushie: "Lenny", line: "Lenny never loses a high five.", track: "master_makers",
    teaches: "Some sewing, two-part video", hours: "about 4 hrs", youtubeId: "6CAkKEGPHpk", designer: "megurumi creative",
    creditUrl: "https://www.ravelry.com/patterns/library/lenny-the-octopus", source: 6, color: "bg-portal-mint",
    steps: [
      { title: "Materials", at: 0, tip: "Lenny is big. Check you have enough yarn." },
      { title: "Eight tentacles", at: 58, tip: "Tick each one off as you finish it.", fix },
      { title: "Join the tentacles", at: 2345, tip: "Lay them all out before joining." },
      { title: "Body", at: 28, video: lenny2, tip: count, fix },
      { title: "Head", at: 566, video: lenny2, tip: "Stuff a little at a time as you go.", fix },
      { title: "Place the eyes", at: 1274, video: lenny2, tip: "Check both eyes are level before you lock them." },
      { title: "Finish the head", at: 1315, video: lenny2, tip: count, fix },
      { title: "Starfish", at: 2327, video: lenny2, tip: count, fix },
      { title: "Outline the eyes and add the starfish", at: 2818, video: lenny2, tip: "Pin the starfish before you attach it." },
    ],
  },
];

// A picture of the finished plushie: YouTube's own thumbnail for the video.
export const thumbnail = (project: Project) =>
  `https://i.ytimg.com/vi/${project.youtubeId}/${project.smallPicture ? "mqdefault" : "maxresdefault"}.jpg`;

// The warm-up and First Friends, in unlocking order.
export const firstPath = projects.filter((p) => p.track !== "master_makers");

export const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug);

export const materials = [
  ["Yarn", "chunky chenille (velvet), any color you love, about 1 ball"],
  ["Hook", "5 to 6 mm (close enough is fine)"],
  ["Eyes", "2 safety eyes, or stitch them with yarn"],
  ["Also", "stuffing, yarn needle, scissors"],
];

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
