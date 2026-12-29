// The member search's own spelling of the range gates, and nothing else.
//
// RangeGates speaks the server's gate shape — {key: [min, max]}, km max-only and rank min-only — which is what a
// gated post or deal stores. `GET /api/economy/members/` takes the same ranges as flat params
// (rating_min, attr_max, max_km, …). This is the one translation, so VybeZ and SocialiZeZ
// cannot spell them two ways. It decides nothing: the server evaluates every range, and an
// empty range asks nothing of anyone.
const PARAM = { exp: "exp", skill: "skill", rating: "rating", price: "price", attract: "attr", age: "age" };

export const CLASS_KEYS = ["thuro", "sexi", "thorough"];

/** The RankZ floor a gates value asks for ("Decent or higher" is 7.5), or null when it asks for none. */
export const rankMin = (gates) => (Array.isArray(gates?.rank) && gates.rank[0] != null && !Number.isNaN(Number(gates.rank[0]))
  ? Number(gates.rank[0]) : null);

/** Set or clear the RankZ minimum on a gates value. It is a minimum only (the server drops a maximum), and an empty
 *  choice removes the key, so "no requirement" stays an empty object like every other gate. */
export function setRankMin(gates, floor) {
  const next = { ...(gates || {}) };
  const n = floor === "" || floor == null ? null : Number(floor);
  if (n == null || Number.isNaN(n)) delete next.rank; else next.rank = [n, null];
  return next;
}

/** How many gates are set: ranges and classes both count. */
export const gatesSet = (gates) => Object.entries(gates || {})
  .filter(([k, v]) => (CLASS_KEYS.includes(k) ? v === true
    // A mix being built has nothing in it yet, and asks nothing.
    : k === "personality" ? Array.isArray(v) && v.some((m) => m && Object.keys(m).length > 0)
    : Array.isArray(v) && v.length > 0)).length;

/** Flip one class on a gates value. Off removes the key, so "no gate" stays an empty object. */
export function toggleClass(gates, key) {
  const next = { ...(gates || {}) };
  if (next[key] === true) delete next[key]; else next[key] = true;
  return next;
}

export function gatesQuery(gates) {
  const parts = [];
  for (const [key, base] of Object.entries(PARAM)) {
    const pair = Array.isArray(gates?.[key]) ? gates[key] : null;
    if (!pair) continue;
    if (pair[0] != null && !Number.isNaN(pair[0])) parts.push(`${base}_min=${pair[0]}`);
    if (pair[1] != null && !Number.isNaN(pair[1])) parts.push(`${base}_max=${pair[1]}`);
  }
  const km = Array.isArray(gates?.km) ? gates.km[1] : null;
  if (km != null && !Number.isNaN(km)) parts.push(`max_km=${km}`);
  const rank = rankMin(gates);
  if (rank != null) parts.push(`rank_min=${rank}`);
  // The one-tap classes (ThuroZ, SeXi): a yes on the gate, a flag on the search.
  for (const key of CLASS_KEYS) if (gates?.[key] === true) parts.push(`${key}=1`);
  return parts;
}
