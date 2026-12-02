// The Thorough forecast, worded. Pure, so it runs under plain node. The server does the arithmetic
// (`thorough_forecast` in the backend's bodiez.py, the same `thoroughness` formula the rating itself uses); this
// only turns its answer into rows and sentences. Nothing here computes a rating.

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** "1 more session" / "4 more sessions". */
export const sessionsLabel = (n) => `${n} more ${n === 1 ? "session" : "sessions"}`;

/** "about 1 week at twice a week" — the pace the number assumes, so it can be planned against. */
export const paceText = (weeks) => `about ${plural(weeks, "week", "weeks")} at twice a week`;

/** Rows for the table: what is shown for each number of sessions, and how far it moves from where the routine is now. */
export function forecastRows(data) {
  const now = data?.now ?? null;
  return (data?.options || []).map((o) => ({
    sessions: o.sessions,
    label: sessionsLabel(o.sessions),
    pace: paceText(o.weeks_at_twice_a_week),
    held: o.held,
    up: o.up,
    heldChange: now == null ? null : o.held - now,
    upChange: now == null ? null : o.up - now,
    top: o.up === 10,
  }));
}

/** "+3", "−1", "no change" — signed with a real minus, never a bare number. */
export const changeText = (d) => (d == null ? "" : d > 0 ? `+${d}` : d < 0 ? `−${-d}` : "no change");

/** The one sentence that says what it takes to reach 10 — or that the window cannot hold it. */
export function topNote(data) {
  const k = data?.top_at;
  if (!k) return "10 isn't reachable in one 28-day window by sessions alone from here — training more often and adding weight both count.";
  return `10 takes ${sessionsLabel(k)} (${paceText(Math.ceil(k / 2))}) with every lift going up on your earlier best. Holding the same weights tops out at 9.`;
}
