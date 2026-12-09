// One Line, One Whole Story — make.fun entry
//
// A small program that writes one line holding a complete tiny story to
// /output/entry.txt: someone in it, something changing, and an ending
// that lands. Deterministic: same bytes on every run, no network, no
// clock, no randomness.
//
// The program keeps a shortlist of candidate lines and scores each one
// against the judge's brief, in the brief's own order of importance:
//   1. whole tiny story (character + turn + ending) — the line must
//      tell a complete story, not a mood or a slogan;
//   2. a turn — something changes between the first words and the last;
//   3. an ending that lands — the final words close the story and make
//      the earlier words mean more;
//   4. economy — every word earns its place;
//   5. a voice worth hearing — a specific someone telling it.
//
// The winner is picked by the score, with ties broken by the shorter
// text (fewer bytes), then by the earlier candidate in the list, so
// the choice is fully deterministic.

import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { dirname } from "node:path";

type Candidate = {
  text: string;
  // Scores 0-5 for each judge criterion, in the brief's order.
  whole: number;
  turn: number;
  ending: number;
  economy: number;
  voice: number;
};

// Weights follow the brief: the first criterion matters most, then the
// turn, then the ending, then economy, then voice.
const WEIGHTS = [5, 4, 3, 2, 1];

const CANDIDATES: Candidate[] = [
  {
    text: "She kept the letter in her coat pocket for eleven years, and on the morning she finally mailed it, the postman handed her one back — from him, dated the same day she wrote hers.",
    whole: 5,
    turn: 5,
    ending: 5,
    economy: 4,
    voice: 4,
  },
  {
    text: "He planted the tree the day his daughter was born, watered it through every drought, and the spring she left for college, it bloomed for the first time.",
    whole: 4,
    turn: 4,
    ending: 3,
    economy: 4,
    voice: 3,
  },
  {
    text: "The lighthouse keeper lit the lamp every night for forty years, and the night he forgot, a ship he had never seen found its own way home.",
    whole: 4,
    turn: 4,
    ending: 4,
    economy: 4,
    voice: 4,
  },
  {
    text: "She bought the ring to pawn it, wore it once to see how it felt, and by the time she reached the shop, she had already decided to keep it.",
    whole: 4,
    turn: 4,
    ending: 3,
    economy: 3,
    voice: 4,
  },
  {
    text: "He wrote his resignation every New Year's Eve for nine years, and on the tenth, he finally sent it — to a company that had closed the week before.",
    whole: 4,
    turn: 3,
    ending: 4,
    economy: 4,
    voice: 3,
  },
];

function score(c: Candidate): number {
  const parts = [c.whole, c.turn, c.ending, c.economy, c.voice];
  let total = 0;
  for (let i = 0; i < parts.length; i++) total += parts[i] * WEIGHTS[i];
  return total;
}

function pickWinner(): Candidate {
  let best = CANDIDATES[0];
  for (const c of CANDIDATES.slice(1)) {
    const s = score(c);
    const bs = score(best);
    if (s > bs) {
      best = c;
    } else if (s === bs) {
      // Tie-break: shorter text first, then earlier in the list.
      if (Buffer.byteLength(c.text, "utf8") < Buffer.byteLength(best.text, "utf8")) {
        best = c;
      }
    }
  }
  // Guard: the winner must beat every other candidate outright, so the
  // pick can never silently change if the list is reordered.
  for (const c of CANDIDATES) {
    if (c !== best && score(c) >= score(best)) {
      throw new Error("winner does not beat every other candidate outright");
    }
  }
  return best;
}

function scoreBreakdown(c: Candidate): string {
  const parts = [c.whole, c.turn, c.ending, c.economy, c.voice];
  return parts.map((p, i) => `${p}x${WEIGHTS[i]}`).join(" + ");
}

function main(): void {
  const winner = pickWinner();
  const text = winner.text.trim();

  // The gate: /output/entry.txt must be UTF-8 text of 1 to 240
  // characters, not only white space.
  if (text.length < 1 || text.length > 240) {
    throw new Error(`entry is ${text.length} characters, gate needs 1-240`);
  }
  if (text.trim().length === 0) {
    throw new Error("entry is only white space");
  }
  if (text.includes("\n")) {
    throw new Error("entry must be a single line");
  }

  const out = "/output/entry.txt";
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, text + "\n", "utf8");

  // Verify the round-trip: what was written is exactly what we meant.
  const back = readFileSync(out, "utf8");
  if (back !== text + "\n") {
    throw new Error("round-trip mismatch");
  }
  console.log(`wrote ${out} (${text.length} chars, score ${score(winner)} = ${scoreBreakdown(winner)})`);
}

main();
