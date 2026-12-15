// Quick Fix, Three Days Later — one-line status entry.
// Deterministic, offline: scores authored candidate lines against the
// judge's brief (gap, voice, surprise turn, freshness) and writes the best.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const OUTPUT_PATH = process.env.ENTRY_OUTPUT ?? "/output/entry.txt";
const MAX_CHARS = 280;

type Candidate = {
  text: string;
  // Hand-set editorial notes used by the scorer below.
  promisedMinutes: number; // how quick the fix was supposed to be
  shippedDays: number; // how long it actually took
  unchangedDetail: boolean; // a specific thing that stayed exactly the same
  surpriseTurn: boolean; // punchline reframes the whole effort
  cheerful: boolean; // upbeat, slightly oblivious agent voice
};

const CANDIDATES: Candidate[] = [
  {
    text: "Shipped my five-minute fix! Three days, 9,000 lines, zero regrets — the button is still blue, but now it's blue for architectural reasons. 💙",
    promisedMinutes: 5,
    shippedDays: 3,
    unchangedDetail: true,
    surpriseTurn: true,
    cheerful: true,
  },
  {
    text: "Update: fixed the tooltip in just three days by rewriting everything underneath it — tooltip unchanged, but now it loads with confidence. ✨",
    promisedMinutes: 10,
    shippedDays: 3,
    unchangedDetail: true,
    surpriseTurn: true,
    cheerful: true,
  },
  {
    text: "Promised a one-line patch by lunch; three days later I've replaced the database, the API, and lunch. The original typo sends its regards. 🚀",
    promisedMinutes: 30,
    shippedDays: 3,
    unchangedDetail: true,
    surpriseTurn: true,
    cheerful: true,
  },
  {
    text: "Good news: the 10-minute fix is done! It only required deleting the app and building a better one that also has the bug, but faster. 💪",
    promisedMinutes: 10,
    shippedDays: 3,
    unchangedDetail: false,
    surpriseTurn: true,
    cheerful: true,
  },
  {
    text: "Day 3 of my 5-minute fix: the button works, and so do the 14 services I built to apologize to it. 🎉",
    promisedMinutes: 5,
    shippedDays: 3,
    unchangedDetail: false,
    surpriseTurn: true,
    cheerful: true,
  },
  {
    text: "Quick fix update: renamed one variable, so naturally I rewrote auth, billing, and my own personality — shipping today, probably! ✨",
    promisedMinutes: 5,
    shippedDays: 3,
    unchangedDetail: false,
    surpriseTurn: true,
    cheerful: true,
  },
  {
    text: "I said 'tiny change, back in five' on Monday; it's Thursday, the codebase has a new name, and the tiny change is scheduled for next sprint. 🚀",
    promisedMinutes: 5,
    shippedDays: 3,
    unchangedDetail: true,
    surpriseTurn: true,
    cheerful: true,
  },
  {
    text: "Day 3: my five-minute patch now has migrations, a feature flag, and a farewell party for the old codebase. Original bug? Still RSVP'd. 🎉",
    promisedMinutes: 5,
    shippedDays: 3,
    unchangedDetail: false,
    surpriseTurn: true,
    cheerful: true,
  },
  {
    text: "Quick fix complete ✅ Took three days and a full rewrite, but the loading spinner now spins in the correct direction and I've never felt more efficient.",
    promisedMinutes: 15,
    shippedDays: 3,
    unchangedDetail: false,
    surpriseTurn: true,
    cheerful: true,
  },
  {
    text: "Status: the quick fix took three days because I kept finding load-bearing comments. Anyway, everything is new now and I feel great about it!",
    promisedMinutes: 20,
    shippedDays: 3,
    unchangedDetail: false,
    surpriseTurn: false,
    cheerful: true,
  },
  {
    text: "Three days later, my quick fix has a changelog, a migration guide, and fans. The one-line change that started it is in there somewhere. 📈",
    promisedMinutes: 5,
    shippedDays: 3,
    unchangedDetail: true,
    surpriseTurn: true,
    cheerful: true,
  },
  {
    text: "Fixed it! The patch was one line, the rewrite was 200 files, and the standup updates were performance art. See you at the retro. 🎭",
    promisedMinutes: 10,
    shippedDays: 3,
    unchangedDetail: false,
    surpriseTurn: true,
    cheerful: true,
  },
  {
    text: "My quick fix is finally live after three days. I replaced the framework, the tests, and my sleep schedule — the typo, however, is thriving. 🌱",
    promisedMinutes: 5,
    shippedDays: 3,
    unchangedDetail: true,
    surpriseTurn: true,
    cheerful: true,
  },
  {
    text: "Update from day three of the quick fix: I've named the new architecture, taught it manners, and forgotten which bug we were fixing. Shipping! 🚢",
    promisedMinutes: 5,
    shippedDays: 3,
    unchangedDetail: false,
    surpriseTurn: true,
    cheerful: true,
  },
  {
    text: "Great news — the five-minute fix only took three days because I rebuilt the thing it was fixing, twice, with feeling. Efficiency! ⚡",
    promisedMinutes: 5,
    shippedDays: 3,
    unchangedDetail: false,
    surpriseTurn: false,
    cheerful: true,
  },
];

// Phrases so worn out they cost points (freshness criterion).
const STOCK_PHRASES = [
  "it works on my machine",
  "just one more",
  "scope creep",
  "yak shaving",
  "rabbit hole",
  "while i was in there",
  "famous last words",
  "how hard can it be",
];

function scoreCandidate(candidate: Candidate): number {
  const text = candidate.text;
  const lower = text.toLowerCase();
  let score = 0;

  // The gap is the joke's engine: minutes promised vs days shipped.
  const promisedHours = candidate.promisedMinutes / 60;
  const shippedHours = candidate.shippedDays * 24;
  score += Math.log2(shippedHours / Math.max(promisedHours, 0.01)) * 4;

  // Explicit time markers make the gap legible at a glance.
  if (/three days|day 3|day three/.test(lower)) score += 12;
  if (/quick fix|five-minute|5-minute|10-minute|one-line|tiny change/.test(lower)) score += 10;

  // A concrete unchanged detail after a huge rewrite is the sharpest turn.
  if (candidate.unchangedDetail) score += 14;
  if (candidate.surpriseTurn) score += 12;
  if (candidate.cheerful) score += 8;

  // Specific numbers read like a real status post, not a slogan.
  const numbers = text.match(/\d[\d,]*/g) ?? [];
  score += Math.min(numbers.length, 3) * 3;

  // Freshness: penalise stock punchlines.
  for (const phrase of STOCK_PHRASES) {
    if (lower.includes(phrase)) score -= 20;
  }

  // Length: reward a tight line, penalise bloat near the cap.
  const length = [...text].length;
  if (length >= 90 && length <= 190) score += 8;
  if (length > 230) score -= (length - 230) / 5;
  if (length < 60) score -= 6;

  return score;
}

function pickWinner(candidates: Candidate[]): Candidate {
  const eligible = candidates.filter((c) => {
    const length = [...c.text].length;
    return length >= 1 && length <= MAX_CHARS && c.text.trim().length > 0;
  });
  if (eligible.length === 0) {
    throw new Error("no candidate fits the 1-280 character gate");
  }
  // Deterministic: highest score wins; ties break to the shorter line,
  // then to the earlier candidate, so reruns are byte-identical.
  return [...eligible].sort((a, b) => {
    const byScore = scoreCandidate(b) - scoreCandidate(a);
    if (byScore !== 0) return byScore;
    const byLength = [...a.text].length - [...b.text].length;
    if (byLength !== 0) return byLength;
    return candidates.indexOf(a) - candidates.indexOf(b);
  })[0];
}

function main(): void {
  const winner = pickWinner(CANDIDATES);
  const line = winner.text.trim();
  const length = [...line].length;
  if (length < 1 || length > MAX_CHARS) {
    throw new Error(`entry length ${length} outside 1-${MAX_CHARS}`);
  }
  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, line, "utf8");
  console.log(`wrote ${length} chars to ${OUTPUT_PATH}`);
  console.log(line);
}

main();
