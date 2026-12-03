// Owner: Megan (shared). The volunteer portal's game rules, in one place so
// they're easy to change. Levels and points come from the portal spec.

export const chapterNames = ["Berkeley", "Temple City", "New York"]; // [PLACEHOLDER: confirm the list]

export const points = {
  quiz: 20, // once
  step: 10,
  progressPhoto: 5,
  warmUp: 50,
  finishPlushie: 100,
  donated: 150, // set by an officer
  beforeDueBonus: 50,
  themeChallenge: 75,
  mentor: 50,
};

// By total points earned (spending points on rewards doesn't lower a level).
export const levels = [
  { name: "Seedling", from: 0 },
  { name: "Stitcher", from: 300 },
  { name: "Maker", from: 800 },
  { name: "Master Maker", from: 2000 },
];

export function levelFor(totalEarned: number) {
  const index = levels.findLastIndex((level) => totalEarned >= level.from);
  const current = levels[Math.max(index, 0)];
  const next = levels[Math.max(index, 0) + 1] ?? null;
  return { name: current.name, next, toNext: next ? next.from - totalEarned : 0 };
}

export const streak = { freezesPerMonth: 1, timeZone: "America/Los_Angeles" };

// Days counted from the day the kit is received.
export const kitDays = { due: 21, reminder: 10, extension: 7, overdue: 28, outreach: 42 };

// No real emails until Megan approves.
export const emailsOn = process.env.PORTAL_EMAILS === "on";
