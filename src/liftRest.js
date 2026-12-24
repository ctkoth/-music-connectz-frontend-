// BodieZ: a rest time that belongs to a lift, and the running rest nudged by a few seconds. Pure, tested under plain node.
// The numbers and the note are the server's (backend bodiez_rest.py); a rest that is set is the member's own, never a suggestion.

/** 90 -> "1:30". */
export function restText(s) {
  const n = Math.max(0, Math.round(Number(s) || 0));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
}

/** The lift's own rest in seconds, or null when it uses the workout's. */
export function ownRest(rests, exerciseId) {
  const n = Number(rests?.[String(exerciseId)]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** The choices for one lift: the server's steps, plus its own number when that is not one of them. */
export function restSteps(steps, own) {
  const list = (Array.isArray(steps) ? steps : []).filter((n) => Number.isFinite(n) && n > 0);
  return own && !list.includes(own) ? [...list, own].sort((a, b) => a - b) : list;
}

/** What is sent: a number, or null to give the lift back to the workout's rest. */
export const restBody = (v) => ({ seconds: v === "" || v == null ? null : Number(v) });

/** How long THIS rest runs: the lift's own, else the workout's, moved by what was added or taken off since the set
 *  was logged. `nudge` belongs to one set, so the next set starts clean. Never under a second. */
export function restTarget(own, workout, nudge, setId) {
  const add = nudge && nudge.id === setId ? nudge.add : 0;
  return Math.max(1, (own || workout) + add);
}

/** Add (or take off) seconds on this set's rest, on top of what was already moved. */
export const nudged = (nudge, setId, seconds) => ({ id: setId, add: (nudge?.id === setId ? nudge.add : 0) + seconds });

/** The routine's rows with each lift's own rest on it, so the time estimate uses the rest the member will take. */
export const withRests = (items, rests) => (items || []).map((it) => {
  const own = ownRest(rests, it?.exercise_id);
  return own ? { ...it, rest: own } : it;
});
