// Owner: Megan (shared). The skills a beginner learns, and the project step
// that teaches each one. A skill counts as learned when that step is done.

// "step" counts from 0, matching the order in projects.ts.
export const skills = [
  { name: "Magic ring", about: "How almost every plushie starts.", slug: "bouncy-chick", step: 0 },
  { name: "Increasing", about: "Add stitches to make a round bigger.", slug: "bouncy-chick", step: 1 },
  { name: "Working in rounds", about: "Keep your place with a stitch marker.", slug: "bouncy-chick", step: 3 },
  { name: "Closing up", about: "Stuff, then close the last hole.", slug: "bouncy-chick", step: 5 },
  { name: "Ears", about: "Small shapes added to a head.", slug: "pocket-pup", step: 2 },
  { name: "Bobble stitch", about: "A puffy stitch that stands out.", slug: "pocket-pup", step: 3 },
  { name: "Safety eyes", about: "Place eyes level before closing.", slug: "pocket-pup", step: 4 },
  { name: "Shaping a body", about: "Make a body hold its shape.", slug: "mini-teddy-bear", step: 1 },
  { name: "Face details", about: "Pin, then sew a face.", slug: "mini-teddy-bear", step: 2 },
];

// Beginners learn from the skills page; everyone else starts at the map.
export const learnHref = (skill: string | null) => (skill === "beginner" ? "/portal/skills" : "/portal/learn");
