// Owner: Megan (shared). The crochet projects, matching the ones added by
// supabase/migrations/*_portal_foundation.sql. Steps marked "placeholder"
// still need a real video and timestamps from an officer.

export type Step = { title: string; at: number | null; tip: string; fix?: string };

export type Project = {
  slug: string;
  title: string;
  plushie: string; // the plushie's name
  line: string; // one-line personality
  track: "warmup" | "first_friends" | "master_makers";
  teaches: string;
  hours: string;
  youtubeId: string | null;
  youtubeIdLeft?: string;
  designer: string | null;
  creditUrl: string | null;
  source: number | null;
  color: string; // card art background
  steps: Step[];
  placeholder: boolean;
};

const fix = "Stitches too tight? Loosen your grip and pull the loop up a little taller.";

// Stand-in steps for projects whose timestamps aren't in yet.
const unfinished: Step[] = [
  { title: "Gather your supplies", at: null, tip: "Lay everything out before you start." },
  { title: "Make the pieces", at: null, tip: "Count stitches out loud.", fix },
  { title: "Stuff and close", at: null, tip: "Stuff firmly so your plushie stays huggable." },
];

export const projects: Project[] = [
  {
    slug: "bouncy-chick", title: "Bouncy Chick", plushie: "Pip", line: "Pip hops at everything.", track: "warmup",
    teaches: "Slip knot, chain, magic ring", hours: "about 1 hr", youtubeId: null, designer: null, creditUrl: null, source: null,
    color: "bg-portal-butter", steps: unfinished, placeholder: true,
  },
  {
    slug: "squishy-octopus", title: "Squishy Octopus", plushie: "Inky", line: "Inky gives eight hugs at once.", track: "first_friends",
    teaches: "Magic ring, single crochet", hours: "about 20 min", youtubeId: null, designer: "Sweet Softies",
    creditUrl: "https://www.sweetsofties.com/2022/07/octopus-squish.html", source: 1,
    color: "bg-portal-lavender", steps: unfinished, placeholder: true,
  },
  {
    slug: "pocket-pup", title: "Pocket Pup", plushie: "Biscuit", line: "Biscuit loves belly rubs and muddy puddles.", track: "first_friends",
    teaches: "Increases, bobbles, safety eyes", hours: "about 2 hrs", youtubeId: "WsDsB_ANuVY", designer: "Yarn Society",
    creditUrl: "https://www.youtube.com/watch?v=WsDsB_ANuVY", source: 2, color: "bg-portal-fur", placeholder: false,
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
    creditUrl: "https://www.youtube.com/watch?v=YduN0969W3s", source: 3, color: "bg-portal-sand", placeholder: false,
    steps: [
      { title: "Materials", at: 10, tip: "Lay everything out before you start." },
      { title: "Body", at: 34, tip: "Use a stitch marker at the start of each round.", fix },
      { title: "Face details", at: 1407, tip: "Pin the face before you sew it." },
      { title: "Finished bear", at: 1503, tip: "Weave in the ends and give it a squeeze." },
    ],
  },
  {
    slug: "flipper-the-whale", title: "Flipper the Whale", plushie: "Flipper", line: "Flipper waves hello to everyone.", track: "first_friends",
    teaches: "Color changes", hours: "about 2 hrs", youtubeId: "uHppJQBMFf8", designer: "Sweet Softies",
    creditUrl: "https://www.sweetsofties.com/2023/03/flipper-friends.html", source: 4,
    color: "bg-portal-blue-tint", steps: unfinished, placeholder: true,
  },
  {
    slug: "sad-kitty", title: "Sad Kitty", plushie: "Mochi", line: "Mochi cheers up when you hold them.", track: "master_makers",
    teaches: "No-sew", hours: "about 2 hrs", youtubeId: "DEX8ZQAJD-I", youtubeIdLeft: "0McWy2K4A6g", designer: "Yarn Society",
    creditUrl: "https://www.ravelry.com/patterns/library/sad-kitty", source: 5,
    color: "bg-portal-butter", steps: unfinished, placeholder: true,
  },
  {
    slug: "lenny-the-octopus", title: "Lenny the Octopus", plushie: "Lenny", line: "Lenny never loses a high five.", track: "master_makers",
    teaches: "Some sewing", hours: "about 4 hrs", youtubeId: "6CAkKEGPHpk", designer: "megurumi creative",
    creditUrl: "https://www.ravelry.com/patterns/library/lenny-the-octopus", source: 6,
    color: "bg-portal-mint", steps: unfinished, placeholder: true,
  },
];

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
