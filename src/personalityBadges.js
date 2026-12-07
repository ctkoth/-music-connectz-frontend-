// PersonalitieZ badges on the BadgeZ screen: pure, so it runs under plain node.
//
// There are sixteen of them and a member can hold ONE (the one their four declared letters
// spell). Listed under "Not yours yet" they would be fifteen rows of the same sentence, so the
// screen draws them as one section. Everything that decides is the server's: which badges exist,
// their names, their colours and the one rule they share all arrive in `catalogue`.

/** Tailwind needs whole class names, so the server's colour word maps here. */
export const COLOR_CLASS = {
  purple: "border-purple-400/50",
  green: "border-emerald-400/50",
  cyan: "border-cyan-300/50",
  gold: "border-amber-300/50",
};

/** The catalogue rows that are a declared type, in the order the server listed them. */
export function personalityRows(catalogue) {
  return (Array.isArray(catalogue) ? catalogue : []).filter((c) => c && c.declared && c.personality);
}

/** The catalogue without them — what the generic "Not yours yet" list shows. */
export function withoutPersonality(catalogue) {
  return (Array.isArray(catalogue) ? catalogue : []).filter((c) => c && !(c.declared && c.personality));
}

/** One sentence the whole group shares, read off the first row (they carry the same one).
 *  Empty when there are none, so the section renders nothing rather than an invented rule. */
export function sharedRule(rows) {
  const r = rows[0];
  return r ? { how: r.how || "", does: r.effect_note || "" } : { how: "", does: "" };
}

/** Which row is the member's, by the server's own list of what they hold. */
export function mineOf(rows, heldKeys) {
  return rows.find((r) => heldKeys.has(r.key)) || null;
}
