// What each plan's day of Energy starts at, for the wall a member hits when they are short of it.
// The server serves the hourly floor per plan (`energy_per_hour`, /api/economy/tiers/); a day is that times
// `HOURS_A_DAY`, the same 24 the server resets on. It is a FLOOR: reach lifts a member's own rate above it,
// so the line says "at least". Pure, so plain node can test it.
export const HOURS_A_DAY = 24;

/** [{label, daily}] for every plan that has a rate, in the order the server sent them; [] when there is none. */
export function dailyByPlan(tiers) {
  if (!Array.isArray(tiers)) return [];
  return tiers
    .filter((t) => t && Number.isFinite(t.energy_per_hour) && t.energy_per_hour > 0 && t.label)
    .map((t) => ({ label: t.label, daily: t.energy_per_hour * HOURS_A_DAY }));
}

/** The one sentence under the shortfall, or "" when the server gave no rates. */
export function ladderLine(tiers, mark = "⚡") {
  const rows = dailyByPlan(tiers);
  if (rows.length < 2) return "";
  return "Your Energy refills once a day, at least: "
    + rows.map((r) => `${r.label} ${r.daily} ${mark}`).join(" · ") + ".";
}
