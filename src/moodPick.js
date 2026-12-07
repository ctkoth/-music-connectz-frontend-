// Pure helpers for the mood pickers. The list, quick row and groups come from the server.
export function groupMoods(list) {
  const out = [];
  for (const m of Array.isArray(list) ? list : []) {
    const g = m.group || "More";
    let row = out.find((r) => r.group === g);
    if (!row) { row = { group: g, moods: [] }; out.push(row); }
    row.moods.push(m);
  }
  return out;
}
export function quickMoods(list, quick) {
  const by = new Map((Array.isArray(list) ? list : []).map((m) => [m.key, m]));
  return (Array.isArray(quick) ? quick : []).map((k) => by.get(k)).filter(Boolean);
}
// Toggle a key in a declared set, capped at max (a full set refuses a new one, never drops one).
export function toggleKey(keys, key, max) {
  if (keys.includes(key)) return keys.filter((k) => k !== key);
  return keys.length >= max ? keys : [...keys, key];
}
