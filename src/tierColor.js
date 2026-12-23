// Who did it, as a colour, for the owner's charts (Corey: purple for the owner, gray for Free, blue for Premium, green for StatZ).
// The purple is a light one because a darker one and the blue look the same to some colour-blind people. The word is always
// printed beside the colour too.
export const TIERS = [
  { key: "owner", label: "Owner", hex: "#d08bff" },
  { key: "free", label: "Free", hex: "#98a1b0" },
  { key: "premium", label: "Premium", hex: "#3987e5" },
  { key: "statz", label: "StatZ", hex: "#22b573" },
];
export const tierOf = (key) => TIERS.find((t) => t.key === key) || TIERS[1];

/** Rows for a chart: biggest first, then A to Z, nobody with nothing. `width` is a percent of the biggest, never too thin to see. */
export function chartRows(rows, count, name = (r) => r.username) {
  const out = (rows || []).map((m) => ({ ...m, name: name(m), n: count(m) || 0 })).filter((m) => m.n > 0)
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  const top = out[0]?.n || 1;
  return out.map((m) => ({ ...m, width: Math.max(2, (m.n / top) * 100) }));
}

/** One bar cut by who did it, in the legend's order. */
export function parts(people) {
  return TIERS.map((t) => ({ ...t, n: (people || []).filter((p) => tierOf(p.tier).key === t.key).reduce((s, p) => s + p.n, 0) }))
    .filter((t) => t.n > 0);
}

/** The same for the shared view, where a split small enough to point at somebody is not sent and the rest reads "Members". */
export function sharedParts(row) {
  const cut = TIERS.map((t) => ({ ...t, n: t.key === "owner" ? row.owner : row.tiers?.[t.key] || 0 }));
  const rest = row.total - cut.reduce((s, t) => s + t.n, 0);
  return [...cut, { key: "members", label: "Members", hex: "#e5e7eb", n: rest }].filter((t) => t.n > 0);
}

/** An amount as it was recorded. An old plan has none on file, which is not the same as free. */
export const paid = (cents) => (cents == null ? "amount not recorded" : `$${(cents / 100).toFixed(2)}`);
