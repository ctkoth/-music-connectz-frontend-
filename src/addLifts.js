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

const r1 = (n) => Math.round(n * 10) / 10;
const signed = (d) => (d > 0 ? `+${d}` : d < 0 ? `−${Math.abs(d)}` : "no change");

/** The one option that improves the routine's score most, for the line at the foot of a routine: how many lifts to add, how much
 *  Brolic rises and what it reaches (exact, one decimal), and Plan beside it. Brolic decides; Plan breaks a tie; fewer lifts win a
 *  tie after that. `improves` is false when nothing on offer raises either score, and the line then says so instead of selling an add. */
export function bestOption(data) {
  const now = data?.now || {};
  let best = null;
  for (const o of data?.options || []) {
    const gain = o.brolic_exact != null && now.brolic_exact != null ? r1(o.brolic_exact - now.brolic_exact) : null;
    const planGain = o.plan != null && now.plan != null ? r1(o.plan - now.plan) : null;
    const key = [gain ?? -Infinity, planGain ?? -Infinity, -o.adds];
    if (!best || key[0] > best.key[0] || (key[0] === best.key[0] && (key[1] > best.key[1] || (key[1] === best.key[1] && key[2] > best.key[2])))) {
      best = { key, adds: o.adds, label: addLabel(o.adds), gain, to: o.brolic_exact, planGain, planTo: o.plan, exercises: o.exercises, changes: o.changes || [] };
    }
  }
  if (!best) return null;
  return { ...best, improves: (best.gain ?? 0) > 0 || (best.planGain ?? 0) > 0 };
}

/** "Add 2 exercises: Brolic +1.2 to 7.1/10 · Plan +2.5 to 10/10" — Brolic and Plan each only when there is a number to say. */
export function bestLine(b) {
  if (!b) return "";
  const parts = [];
  if (b.gain != null && b.to != null) parts.push(`Brolic ${signed(b.gain)} to ${b.to}/10`);
  if (b.planGain != null && b.planTo != null) parts.push(`Plan ${signed(b.planGain)} to ${b.planTo}/10`);
  return `${b.label}: ${parts.join(" · ")}`;
}
