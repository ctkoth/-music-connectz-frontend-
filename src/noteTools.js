// The note editor's free helpers: line facts, writing challenges and section tags. No imports, so node can test it.
export const SECTIONS = ["Intro", "Verse", "Hook", "Bridge", "Outro"];

export const CHALLENGES = [
  "Flip one word's two meanings in a single bar (homonym).",
  "Write two lines that end on words that sound alike but are spelled differently.",
  "Open four lines in a row with the same word (anaphora).",
  "Give a feeling a body: let it walk in, sit down and talk (personification).",
  "Set up a line, then pay it off with one the listener can't see coming.",
  "Rhyme two syllables or more at the end of four bars.",
  "Describe where you are using only things you can touch.",
  "Start with the ending, then show how you got there.",
];

/** A different challenge from the one on screen. `roll` is 0..1. */
export function nextChallenge(current, roll = Math.random()) {
  const rest = CHALLENGES.filter((c) => c !== current);
  return rest[Math.floor(roll * rest.length) % rest.length];
}

const COMMON = new Set("the and but you your its it's that this with for from was are have they them what when then than just like not all can i'm i'll don't".split(" "));

/** Words said 3+ times (little words aside), most repeated first, and the share of words that are used only once. */
export function wordFacts(text) {
  const words = String(text || "").toLowerCase().replace(/’/g, "'").match(/[a-z']+/g) || [];
  const n = new Map();
  for (const w of words) n.set(w, (n.get(w) || 0) + 1);
  const repeats = [...n].filter(([w, c]) => c >= 3 && w.length > 2 && !COMMON.has(w)).sort((a, b) => b[1] - a[1]).slice(0, 6);
  return { total: words.length, repeats, fresh: words.length ? Math.round((n.size / words.length) * 100) : 0 };
}
