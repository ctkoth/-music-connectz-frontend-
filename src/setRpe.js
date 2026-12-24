// RPE: how hard a set felt, 1 to 10 in halves, in the member's OWN words. Optional, private, and it measures nothing — no record,
// rating, badge or plan check reads it (the server's rule, bodiez.RPE_NOTE, shown on screen). The steps and the sentence are the
// server's (`rpe_steps` / `rpe_note` on GET bodiez/exercises/); this only words and shapes them. Pure, so it runs under plain node.
//
// Nothing is remembered between sets: a number carried over from the last set would be a number the member never gave.

/** "" (not said) or a number the select sent, to what the API takes: null clears, a number sets, junk is not sent. */
export function rpeValue(raw) {
  if (raw === "" || raw == null) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 && n <= 10 && n * 2 === Math.round(n * 2) ? n : undefined;
}

/** The body of a request: only present when the member chose something, so a set logged without one carries no rpe at all. */
export const rpeField = (raw) => {
  const v = rpeValue(raw);
  return v === undefined || v === null ? {} : { rpe: v };
};

/** The select's own text for a step: "8", "8.5". */
export const stepText = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** A set's chip text, or "" when the member said nothing (never "RPE 0"). */
export const chipText = (s) => (s?.rpe == null ? "" : `RPE ${stepText(Number(s.rpe))}`);

/** A lift's average over the sets that GAVE one, with how many that is, or "" when none did. */
export function avgLine(g) {
  if (!g || g.rpe_avg == null || !g.rpe_sets) return "";
  return `RPE ${stepText(Number(g.rpe_avg))} on average, from ${g.rpe_sets} set${g.rpe_sets === 1 ? "" : "s"} you rated`;
}

/** Does any session in a lift's progress carry an RPE, so the chart has something to draw? */
export const anyAvg = (sessions = []) => (sessions || []).some((g) => g && g.rpe_avg != null);
