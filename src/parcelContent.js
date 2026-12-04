// Parcel Primate wave 4, the pure half: merge-field insertion and the words for groups. Which fields exist, what a
// group reaches and every refusal are the server's (parcel.py); this places a token where the cursor is and words
// counts the server sent, and never adds one it did not.

// Put `token` into `text` where the selection is (replacing it), and say where the caret goes. A missing or
// out-of-range selection appends — never throws, never loses what was typed.
export function insertAt(text, start, end, token) {
  const t = String(text ?? "");
  const n = t.length;
  let s = Number.isInteger(start) ? start : n;
  let e = Number.isInteger(end) ? end : s;
  s = Math.max(0, Math.min(n, s));
  e = Math.max(s, Math.min(n, e));
  return { text: t.slice(0, s) + token + t.slice(e), caret: s + token.length };
}

// "7 in it · 5 reach you now" — held and reachable both, so a group that quietly shrank says so.
export function heldLine(g) {
  if (!g) return "";
  const held = Number(g.held) || 0;
  const reach = Number(g.reachable) || 0;
  if (!held) return "Nobody in it yet";
  const base = `${held} in it · ${reach} reach${reach === 1 ? "es" : ""} you now`;
  return reach < held ? `${base} (${held - reach} stopped following or are blocked)` : base;
}

// What could not be added, in a sentence — or "" when everything was.
export function refusedLine(refused) {
  const r = Array.isArray(refused) ? refused : [];
  if (!r.length) return "";
  const names = r.slice(0, 5).map((n) => `@${n}`).join(", ") + (r.length > 5 ? ` and ${r.length - 5} more` : "");
  return `Not added: ${names}. Only people who follow you can be in a group, and a group holds a limited number.`;
}

// The audience chips: the server's segments, then the member's groups as `group:<id>`. Groups are never invented here.
export function audienceChips(segments, groups) {
  const seg = (segments || []).map(([key, [label, hint]]) => ({ key, label, hint, group: false }));
  const grp = (groups || []).map((g) => ({
    key: g.key, label: g.name, group: true,
    hint: `Your group “${g.name}”. ${heldLine(g)}.`,
  }));
  return [...seg, ...grp];
}

// What the preview says it was filled in with.
export function readerLine(reader) {
  if (!reader || !reader.username) return "";
  return reader.example
    ? "Filled in with an example reader (@sam) — nobody in this audience to show yet."
    : `Filled in for @${reader.username}, one of the people it reaches.`;
}

// Is the plan's group count used up? `limit` null is unlimited.
export function groupsFull(groups, limit) {
  return limit != null && (groups?.length || 0) >= limit;
}
