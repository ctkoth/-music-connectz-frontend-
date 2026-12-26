// The FX rack's moves on a chain, pure so node can test them. A chain is a track's `inserts`, first effect first.
export const SHELVES = [
  ["Tone", ["eq", "filter", "saturate", "formula"]],
  ["Level", ["comp", "limiter", "glue", "deess", "duck", "gain"]],
  ["Space", ["reverb", "delay", "proverb", "prodelay", "widen"]],
  ["Movement", ["chorus"]],
  ["Build your own", ["split", "grid"]],
];

export function moveTo(list, id, to) {
  const from = list.findIndex((x) => x.id === id);
  if (from < 0 || to < 0 || to >= list.length || to === from) return list;
  const next = [...list], [it] = next.splice(from, 1);
  next.splice(to, 0, it);
  return next;
}
/** The slot a dragged row is over: the last one whose middle is above the pointer. `mids` are the rows' middles, top to bottom. */
export const slotAt = (mids, y, from) => { let to = 0; mids.forEach((m, i) => { if (i < from ? y > m : y >= m) to = i < from ? i + 1 : i; }); return Math.min(mids.length - 1, to); };

/** Bypass: every effect off, remembering which were on, so the second press gives back exactly the chain that was there. */
const were = new Map();
export const bypassed = (owner, list) => list.length > 0 && list.every((x) => x.on === false) && were.has(owner);
export function toggleBypass(owner, list) {
  if (bypassed(owner, list)) { const on = were.get(owner); were.delete(owner); return list.map((x) => ({ ...x, on: on.has(x.id) })); }
  if (list.every((x) => x.on === false)) return list.map((x) => ({ ...x, on: true }));      // all switched off by hand: on they go
  were.set(owner, new Set(list.filter((x) => x.on !== false).map((x) => x.id)));
  return list.map((x) => ({ ...x, on: false }));
}

/** What an effect is set to, in a few words, for its slot. */
export function slotWords(ins, spec) {
  const p = ins.params || {}, on = (k) => spec?.params?.[k], n = (v, d = 0) => `${+Number(v).toFixed(d)}`;
  if (ins.type === "eq") { const b = (ins.bands || []).filter((x) => x.gain || /pass|notch/.test(x.type)).length; return b ? `${b} band${b === 1 ? "" : "s"} working` : "flat"; }
  if (on("threshold") && on("ratio")) return `${n(p.threshold)} dB · ${n(p.ratio, 1)}:1`;
  if (on("threshold")) return `${n(p.threshold)} dB`;
  if (on("decay")) return `${n(p.decay, 1)} s · ${n(p.mix)}%`;
  if (on("time") && on("mix")) return `${p.sync ? `${n(p.sync, 2)} beat` : `${n(p.time)} ms`} · ${n(p.mix)}%`;
  if (on("drive")) return `+${n(p.drive)} dB drive`;
  if (on("db")) return `${p.db > 0 ? "+" : ""}${n(p.db, 1)} dB`;
  if (on("freq")) return p.freq >= 1000 ? `${n(p.freq / 1000, 1)} kHz` : `${n(p.freq)} Hz`;
  if (on("mix")) return `${n(p.mix)}% mix`;
  return "";
}
