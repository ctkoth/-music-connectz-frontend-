// Which weak parts a coach sentence names, so the door to each part's drill or tool can sit beside the words
// ("the weakest spot is breath at 3" → "Train your breath →"). The weakness, the part and its door all come from
// the server (apps/economy/scorecard.py `own_parts`: `weak` and `door` on every part); this only finds the word.
// Pure, so it runs under node (flawDoors.test.mjs).

const LETTERS_NUMBERS = /[\p{L}\p{N}]/u;

/** A dimension's name as a reader meets it in a sentence: "Breath 🫁" → "breath". Matches the server's plain_label. */
export function softName(label) {
  return String(label || "")
    .replace(/[^\p{L}\p{N}\s&'’.,/-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** The parts a sentence names that are weak and have a door, weakest first. A name counts only as a whole word, so
 *  "breathing" does not name "breath", and a strong part is never a flaw however it is mentioned. */
export function namedFlaws(text, parts) {
  const said = String(text || "");
  if (!said.trim() || !Array.isArray(parts)) return [];
  const found = [];
  for (const p of parts) {
    if (!p?.weak || !p.door) continue;
    const name = softName(p.label);
    if (!name || !LETTERS_NUMBERS.test(name)) continue;
    const word = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRe(name)}($|[^\\p{L}\\p{N}])`, "iu");
    if (word.test(said)) found.push(p);
  }
  return found.sort((a, b) => (a.value ?? 10) - (b.value ?? 10));
}
