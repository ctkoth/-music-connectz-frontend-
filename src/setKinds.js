// What a logged set was: working (""), a warm-up, a drop set or a set to failure. The member's own label — nothing infers it.
// The labels and the rule sentence are the server's (`set_kinds` / `set_kinds_note` on GET bodiez/exercises/); this only
// decides what a screen does with a label. Pure, so it runs under plain node.
//
// A warm-up counts in a session's totals and NOWHERE that measures: not toward a lift's target sets, not as the weight the
// box opens on, not in records or ratings (the server leaves it out of those). Drop sets and sets to failure are working sets.

export const WARMUP = "warmup";
export const MARK = { warmup: "W", drop: "D", failure: "F" };

export const isWorking = (s) => (s?.kind || "") !== WARMUP;
export const workingSets = (sets = []) => (sets || []).filter(isWorking);

/** The label the server gave a kind, or "" (a working set has no badge). */
export function kindLabel(kind, kinds = []) {
  if (!kind) return "";
  return (kinds || []).find((k) => k.key === kind)?.label || kind;
}

/** The next kind in the server's order, wrapping back to a working set: one tap on a set's badge relabels it. */
export function nextKind(kind, kinds = []) {
  const keys = (kinds || []).map((k) => k.key);
  if (!keys.length) return "";
  const i = keys.indexOf(kind || "");
  return keys[(i + 1) % keys.length] ?? "";
}

/** The log button's words, so a set is never logged as a warm-up without the button saying so. */
export function logLabel(kind, kinds, name) {
  const l = kindLabel(kind, kinds);
  return l ? `Log ${l.toLowerCase()} for ${name}` : `Log set for ${name}`;
}

/** {exercise_id: working sets logged} — what a lift's "3/5 sets" and auto-trim count. */
export function workingCounts(sets = []) {
  const out = {};
  for (const s of workingSets(sets)) out[s.exercise_id] = (out[s.exercise_id] || 0) + 1;
  return out;
}
