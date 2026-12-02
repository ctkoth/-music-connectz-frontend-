// The small, pure decisions Sentence ConnectZ's screen makes about what the
// server sent. Kept out of the component so they can be tested without a
// browser — and kept small, because everything that matters (the kinds, whose
// voice each is written in, the brief limit, the price) is the server's and this
// file only chooses what to SHOW of it.
// Not imported from limits.js: that pulls in api.js, which reads import.meta.env,
// and this file has to run under plain node for its tests. These are tier NAMES;
// every number comes from the server.
const UP = { free: "premium", premium: "statz" };
const NAME = { premium: "Premium", statz: "StatZ" };

/**
 * Which kinds a screen lists. The standalone app has no ProfileZ to add the
 * Manager or A&R Scout persona in, so a persona-gated agreement there would be a
 * locked door with no key anywhere in the app — it is left out rather than shown
 * as something to want. The main app lists them all, locked ones included, with
 * the way to unlock them.
 */
export function visibleKinds(kinds, standalone) {
  const list = Array.isArray(kinds) ? kinds : [];
  // A fixer repairs a score the music coach gave (punchlines, hooks…); the
  // writer-only standalone has no coach, so offering one there is a door to a
  // screen that is not there.
  return standalone ? list.filter((k) => k.allowed !== false && !k.fixer) : list;
}

/**
 * The kind to land on: the one asked for if it is on offer, otherwise the first
 * that is. An older API may not know a kind this build asks for first, and the
 * standalone may have dropped it.
 */
export function pickKind(kinds, wanted) {
  if (kinds.some((k) => k.key === wanted)) return wanted;
  return kinds[0]?.key || wanted;
}

/**
 * What the next tier up takes in a brief, from the server's ladder — never typed
 * here. `chars: null` is "no limit". Null when the member is on the top tier or
 * the server did not send a ladder (an older API), so the screen says nothing
 * rather than guessing a number.
 */
export function nextTierBrief(s) {
  const up = UP[String(s?.tier || "free").toLowerCase()];
  if (!up || !Array.isArray(s?.brief_ladder)) return null;
  const row = s.brief_ladder.find((r) => r.tier === up);
  return row ? { tier: up, label: NAME[up] || up, chars: row.chars } : null;
}

/**
 * A brief held to the tier's limit — and HOW MUCH was left off. `maxLength` on the
 * textarea truncated a paste before any handler saw it, so a resume pasted over
 * the limit lost its tail without a word; the field takes the whole paste now and
 * this is where it is cut. The first characters are the ones kept, the same as a
 * pasted list of links keeps its first.
 */
export function briefCut(full, limit) {
  const text = String(full ?? "");
  if (!Number.isFinite(limit) || limit == null || text.length <= limit) return { kept: text, cut: 0 };
  return { kept: text.slice(0, limit), cut: text.length - limit };
}

/**
 * A coach result written up here. The facts are the server's: the hand-off carries them so the screen can show what
 * the writer will be given before Write is pressed, and the server reads them again from the stored take when it is.
 * The member adds an angle and nothing else about the take, so the request names the take by its id.
 */

/** Lines of text from a list the server sent. Anything that is not a string is dropped, never shown as "[object Object]". */
export function textList(v) {
  return Array.isArray(v) ? v.filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim()) : [];
}

/** The take a hand-off brings, or null when it is not one. A take id that is not a whole number above zero is refused,
 *  so a broken hand-off cannot send a request for some other take. */
export function takeFrom(p) {
  const raw = p?.take_id;
  if (typeof raw !== "number" && typeof raw !== "string") return null;
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return {
    takeId: id,
    kind: typeof p.kind === "string" ? p.kind : "",
    takeApp: typeof p.take_app === "string" ? p.take_app : "",
    facts: textList(p.facts),
  };
}

/** The kind a take is written as. Until the server has said which kinds take a take (`takeKinds` not loaded yet), the
 *  hand-off's own kind stands; once it has, a kind it does not list is replaced by the first it does. */
export function takeKindFor(kind, takeKinds) {
  if (!Array.isArray(takeKinds)) return kind || "post";
  return takeKinds.includes(kind) ? kind : takeKinds[0] || "post";
}

/** The request a take write sends: the take's id, the kind, and the member's angle, trimmed, its whitespace collapsed the
 *  way the server collapses it, and cut to the server's limit (`angleMax`, when it sent one). Nothing about the take's
 *  score, verdict or strengths is in it: the server reads those from what the coach stored. */
export function takeBody({ takeId, kind, angle = "", takeKinds, angleMax }) {
  const words = String(angle ?? "").split(/\s+/).filter(Boolean).join(" ");
  const { kept } = briefCut(words, angleMax);
  return { kind: takeKindFor(kind, takeKinds), take_id: takeId, angle: kept.trim() };
}

/** The sentence for a cut brief, or "" when nothing was. */
export function cutNote(cut, limit) {
  if (!cut) return "";
  const n = cut.toLocaleString();
  return `${n} character${cut === 1 ? "" : "s"} didn't fit and ${cut === 1 ? "was" : "were"} left off the end — your brief holds ${Number(limit).toLocaleString()}.`;
}
