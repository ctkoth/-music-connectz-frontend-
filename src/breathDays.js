// The last thirty days of breathing, and dates as people say them. Pure and tested.
export const when = (iso) => new Date(iso).toLocaleDateString([], { month: "short", day: "numeric" });
/** Thirty squares ending today: { day, n }. `days` is the server's list of the days that had a session; a day that isn't there had none. */
export function lastDays(days, today, n = 30) {
  const by = new Map((days || []).map((d) => [d.day, d.n])), end = new Date(`${today}T12:00:00Z`);
  return Array.from({ length: n }, (_, i) => { const d = new Date(end); d.setUTCDate(d.getUTCDate() - (n - 1 - i)); const day = d.toISOString().slice(0, 10); return { day, n: by.get(day) || 0 }; });
}
/** An own pattern's length in seconds, and why it can't be kept ("" when it can). The server has the last word. */
export const ownSeconds = (o) => (Number(o.in) + Number(o.hold) + Number(o.out) + Number(o.rest)) * Number(o.rounds);
export function ownProblem(o, least) {
  if (!String(o.name || "").trim()) return "Give it a name.";
  if (!(o.in >= 1) || !(o.out >= 1)) return "It needs at least a second to breathe in and a second to breathe out.";
  return ownSeconds(o) < least ? `It has to last at least ${least} seconds. This one is ${ownSeconds(o)}: add rounds.` : "";
}
