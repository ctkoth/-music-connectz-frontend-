// The Coach's "add exercises" options, worded. Pure, so it runs under plain node. The server picks the lifts and does
// every score (`add_lifts_preview` in the backend's bodiez.py: Brolic with the rating's own formula, Plan through the
// Planner); this only turns an option into rows and sentences and never computes a rating.

export const addLabel = (n) => `Add ${n} exercise${n === 1 ? "" : "s"}`;

/** "+2", "−1", "no change" with a real minus; empty when there was nothing to compare with. */
export const delta = (d) => (d == null ? "" : d > 0 ? `+${d}` : d < 0 ? `−${Math.abs(d)}` : "no change");

/** Plan moves in tenths (6.7 → 8.3), so its change is shown to one decimal. */
export const planDelta = (now, after) => {
  if (now == null || after == null) return "";
  const d = Math.round((after - now) * 10) / 10;
  return d > 0 ? `+${d}` : d < 0 ? `−${Math.abs(d)}` : "no change";
};

/** One row per option: the lifts that would be added, and both scores with how far each moves from now. */
export function optionRows(data) {
  const now = data?.now || {};
  return (data?.options || []).map((o) => ({
    adds: o.adds,
    label: addLabel(o.adds),
    lifts: (o.lifts || []).map((l) => ({ id: l.exercise_id, name: l.name, why: l.why, trained: l.own_rating != null })),
    brolic: o.brolic,
    brolicChange: delta(o.brolic_change),
    title: o.title || null,
    plan: o.plan,
    planChange: planDelta(now.plan, o.plan),
    exercises: o.exercises,
    changes: o.changes || [],
  }));
}

/** What saving would do, in the member's words, so Add is never a surprise. */
export const applyLine = (row) => `${row.label}${row.changes.length ? ` and ${row.changes.length} Planner fix${row.changes.length === 1 ? "" : "es"}` : ""}`;
