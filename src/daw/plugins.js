// The built-in effects every DAW in DawZ shares: what each one is, its controls, and how it is wired.
//
// A track's insert chain is a list of `{ id, type, on, params }`. The SPEC half of this file (PLUGINS,
// cleanInsert, makeImpulse) is pure and tested under node; `buildInsert` makes the Web Audio nodes and
// works on an AudioContext (playback) and an OfflineAudioContext (bounce) alike — one builder, so what
// was heard is what is written.
//
// Why built-in and not VST: a VST is a native desktop program and no web page can load one. Plugins
// written FOR the web exist (Web Audio Modules), but a third-party plugin is somebody else's code
// running inside this page with the member's sign-in — so outside plugins wait for the Windows app,
// where they can run apart from it. The server says this to the member (`plugin_note` on /dawz/).

import { curveOf, FORMULA_EXAMPLES, MAX_EXPR } from "./formula.js";
import { cleanMods, modulated } from "./lfo.js";
import { nativeReductionDb } from "./meters.js";
import { bandOn, cleanBands, defaultBands, slopeQs } from "../eqbands.js";

export const MAX_INSERTS = 8;
export const MAX_GRID = 6;   // modules in one Grid patch
export const MAX_CHAIN = 8;   // effects inside one chain of a split
export const MAX_CHAINS = 4;  // chains in one split
export const MAX_DEPTH = 3;   // a split inside a split inside a split
export const CHAIN_NAMES = ["A", "B", "C", "D"];
/** What a split sends down its chains. The last two are the parts of a sound, so untouched chains add back up to exactly what went in. */
export const SPLIT_WAYS = {
  same: { label: "The same sound down each", chains: [2, 4], why: "Every chain gets the whole sound; what comes out is all of them together." },
  bands: { label: "Lows, mids and highs", chains: [2, 3], why: "Each chain gets one part of the range. Left empty, they add back up to the sound." },
  ms: { label: "Middle and sides", chains: [2, 2], why: "What both speakers share, and what they don't. A mono sound has no sides, so that chain is silent for one." },
};
/** Ready-made splits, all from free effects: [type, settings] for each effect of each chain. */
export const SPLIT_STARTS = [
  { name: "Punch underneath", why: "the sound as it is, with a squashed copy under it", way: "same", mix: 35, chains: [[], [["comp", { threshold: -38, ratio: 10, attack: 3, release: 80, makeup: 12 }]]] },
  { name: "Echo on the highs", why: "repeats that keep the low end clear", way: "bands", low: 700, chains: [[], [["delay", { sync: 0.75, feedback: 40, mix: 30 }]]] },
  { name: "Room on the sides", why: "a stereo sound gets a room at its edges and stays close in the middle", way: "ms", chains: [[], [["reverb", { decay: 1.6, mix: 35 }]]] },
];
const letters = (k) => [`level${CHAIN_NAMES[k]}`, `pan${CHAIN_NAMES[k]}`];
export function splitStart(ins, at) {
  const x = SPLIT_STARTS[at], base = newInsert("split");
  return cleanInsert({ ...ins, way: x.way, strip: [], params: { ...base.params, ...(x.mix != null ? { mix: x.mix } : {}), ...(x.low ? { low: x.low } : {}) }, chains: x.chains.map((c) => c.map(([type, params]) => { const e = newInsert(type); return { ...e, params: { ...e.params, ...params } }; })) });
}
/** Why a split can't be shared out another way just now ("" when it can): a chain there is no room for is never dropped with effects in it. */
export function splitProblem(ins, way) {
  const most = SPLIT_WAYS[way].chains[1], over = (ins.chains || []).findIndex((c, k) => k >= most && c.length);
  return over < 0 ? "" : `${SPLIT_WAYS[way].label} has room for ${most} chains. Empty ${chainName(ins.way || "same", over, ins.chains.length)} first.`;
}
export const resplit = (ins, way) => (splitProblem(ins, way) ? ins : { ...ins, way, chains: ins.chains.slice(0, SPLIT_WAYS[way].chains[1]) });
/** Take one chain out. The ones after it move up, and their level, pan, switches, sends and whatever moves them come along. */
export function removeChain(ins, k) {
  const base = newInsert("split").params, params = { ...ins.params }, to = {};
  for (let i = k; i < MAX_CHAINS; i++) letters(i).forEach((p, j) => { params[p] = i + 1 < MAX_CHAINS ? ins.params[letters(i + 1)[j]] : base[p]; if (i > k) to[p] = letters(i - 1)[j]; });
  const gone = new Set(letters(k)), mods = (ins.mods || []).filter((m) => !gone.has(m.p)).map((m) => (to[m.p] ? { ...m, p: to[m.p] } : m));
  return { ...ins, params, mods, chains: ins.chains.filter((_, i) => i !== k), strip: CHAIN_NAMES.map((_, i) => ins.strip?.[i < k ? i : i + 1] || {}) };
}
/** What a chain is called, by what the split sends it. */
export const chainName = (way, k, n) => (way === "bands" ? (n > 2 ? ["Lows", "Mids", "Highs"] : ["Lows", "Highs"])[k] : way === "ms" ? ["Middle", "Sides"][k] : `Chain ${CHAIN_NAMES[k]}`);

const P = (label, min, max, def, unit = "", step) => ({ label, min, max, default: def, unit, step: step ?? (max - min > 50 ? 1 : 0.1) });

// ---- Pro delay: its presets, and the arithmetic its controls share --------------------------------

/** A sync value in beats, named the way a producer reads it. Off is 0; a value within a hair of a named one gets its name. */
const BEAT_NAMES = [[1 / 6, "1/16 triplet"], [0.25, "1/16"], [1 / 3, "1/8 triplet"], [0.5, "1/8"], [2 / 3, "1/4 triplet"], [0.75, "1/8 dotted"],
  [1, "1/4"], [1.5, "1/4 dotted"], [2, "1/2"], [3, "1/2 dotted"], [4, "1 bar"]];
export function beatName(b) {
  const v = Number(b) || 0;
  if (v <= 0) return "off";
  let best = null;
  for (const [x, name] of BEAT_NAMES) { const d = Math.abs(x - v); if (!best || d < best.d) best = { d, name }; }
  return best && best.d < 0.02 ? best.name : `${v.toFixed(2)} beats`;
}

/** Pro delay's presets. Each one is a whole setting: a control it does not name goes back to its default, so a preset never keeps
 *  the values of the one before it. Ping-pong 100 is the bounce; 0 is each side echoing itself. */
export const PRO_DELAY_PRESETS = [
  { key: "pingpong8", label: "Ping-pong 1/8", params: { sync: 0.5, pingpong: 100, feedback: 45, lowcut: 180, highcut: 7000, mix: 30 } },
  { key: "pingpong8d", label: "Ping-pong dotted 1/8", params: { sync: 0.75, pingpong: 100, feedback: 50, lowcut: 200, highcut: 6000, mix: 32 } },
  { key: "pingpong16", label: "Ping-pong 1/16", params: { sync: 0.25, pingpong: 100, feedback: 42, lowcut: 220, highcut: 8000, mix: 28 } },
  { key: "pingpong4", label: "Ping-pong 1/4", params: { sync: 1, pingpong: 100, feedback: 55, lowcut: 160, highcut: 6500, mix: 30 } },
  { key: "triplet8", label: "Ping-pong triplet 1/8", params: { sync: 1 / 3, pingpong: 100, feedback: 45, lowcut: 180, highcut: 7000, mix: 30 } },
  { key: "stereo4", label: "Stereo 1/4 (no bounce)", params: { sync: 1, pingpong: 0, feedback: 40, lowcut: 200, highcut: 6000, mix: 28 } },
  { key: "offbeat", label: "Off-beat bounce", params: { sync: 0.5, offset: 50, pingpong: 60, feedback: 50, lowcut: 200, highcut: 6000, mix: 30 } },
  { key: "slap", label: "Slapback", params: { sync: 0, time: 95, pingpong: 0, feedback: 0, lowcut: 300, highcut: 9000, mix: 35 } },
  { key: "tape", label: "Tape echo", params: { sync: 0.75, pingpong: 20, feedback: 55, lowcut: 250, highcut: 4500, drive: 35, wobble: 45, mix: 35 } },
  { key: "dub", label: "Dub", params: { sync: 1.5, pingpong: 60, feedback: 70, lowcut: 350, highcut: 2800, drive: 25, mix: 40 } },
  { key: "wash", label: "Ambient wash", params: { sync: 2, pingpong: 80, feedback: 78, lowcut: 300, highcut: 5000, wobble: 25, mix: 45 } },
];

/** The full settings a preset gives an effect: every control at its default, with the preset's values over them. */
export function presetParams(type, key) {
  const spec = PLUGINS[type];
  const preset = spec?.presets?.find((x) => x.key === key);
  if (!preset) return null;
  return { ...Object.fromEntries(Object.entries(spec.params).map(([k, p]) => [k, p.default])), ...preset.params };
}

/** The two delay lines' times in seconds: the left from Time or Sync, the right from the left by the offset (±50%). Both stay in the
 *  4 s the engine has. */
export function prodelayTimes(params, bpm) {
  const left = clamp(delaySeconds(params, bpm), 0.001, 4);
  const right = clamp(left * (1 + num(params.offset, 0) / 100), 0.001, 4);
  return { left, right };
}

/** The saturation curve for the repeats: a soft knee. Below the knee a repeat passes unchanged, so drive adds no level to quiet
 *  repeats; above it the peaks round off, more the further the drive is turned up. null is a straight wire (drive 0). */
function driveCurve(d) {
  if (d < 0.01) return null;
  const knee = 1 - 0.7 * d, n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x);
    const y = a <= knee ? a : knee + (1 - knee) * Math.tanh((a - knee) / (1 - knee));
    c[i] = Math.sign(x) * y;
  }
  return c;
}

export const PLUGINS = {
  // The EQ holds a list of bands (src/eqbands.js), not fixed params: how many is the tier's (`eq_bands`,
  // Free 3 / Premium 6 / StatZ 12), the same model as TrackZ's channel strip. An EQ saved before
  // bands existed (lowGain / midFreq / …) opens as the three bands it always was.
  eq: {
    label: "EQ", emoji: "🎚️", what: "Shelve the lows and highs and push or cut any frequency in between — as many bands as your plan holds.",
    params: {},
  },
  comp: {
    label: "Compressor", emoji: "🗜️", what: "Turns loud moments down so the track sits evenly; make-up gain brings the level back.",
    params: {
      threshold: P("Threshold", -60, 0, -18, "dB"), ratio: P("Ratio", 1, 20, 4, ":1"),
      attack: P("Attack", 0.1, 200, 10, "ms"), release: P("Release", 10, 1000, 150, "ms"),
      knee: P("Knee", 0, 40, 6, "dB"), makeup: P("Make-up", 0, 24, 0, "dB"),
    },
  },
  delay: {
    label: "Delay", emoji: "🔁", what: "Repeats the sound. Sync puts the repeat on the session's beat.",
    params: {
      time: P("Time", 10, 2000, 375, "ms"), sync: P("Sync to tempo (beats, 0 = off)", 0, 4, 0, "beats", 0.25),
      feedback: P("Feedback", 0, 90, 35, "%"), mix: P("Mix", 0, 100, 25, "%"),
    },
  },
  reverb: {
    label: "Reverb", emoji: "🏛️", what: "Puts the track in a room. Longer decay is a bigger space.",
    params: { decay: P("Decay", 0.2, 8, 1.8, "s"), predelay: P("Pre-delay", 0, 200, 15, "ms"), mix: P("Mix", 0, 100, 20, "%") },
  },
  filter: {
    label: "Filter", emoji: "🌗", what: "High-pass cuts rumble below the frequency; low-pass cuts fizz above it.",
    params: { mode: P("Low-pass ← 0 · 1 → High-pass", 0, 1, 1, "", 1), freq: P("Frequency", 20, 20000, 80, "Hz"), q: P("Resonance (Q)", 0.1, 12, 0.7, ""), slope: P("Slope", 12, 24, 12, "dB/oct", 12) },
  },
  gain: {
    label: "Gain", emoji: "🔊", what: "Turns the signal up or down before the next effect.",
    params: { db: P("Gain", -24, 24, 0, "dB") },
  },
  // StatZ's (or the daily sample) — the effects people otherwise buy as plugins. Built from the browser's own
  // nodes, so what is heard while editing is what the bounce holds. One already on a track keeps playing after a
  // lapse; only adding a new one locks. `statz: true` is what the Mix window reads.
  saturate: {
    label: "Saturation", emoji: "🔥", statz: true, what: "Tape-style warmth: drives the signal into soft clipping, so it sounds thicker and louder without harsh peaks.",
    params: { drive: P("Drive", 0, 24, 6, "dB"), tone: P("Tone", 1000, 20000, 9000, "Hz"), mix: P("Mix", 0, 100, 100, "%") },
  },
  formula: {
    label: "Formula", emoji: "🧮", what: "Write the shape of a distortion as a formula (see formula.js): folds, clips, crushes. Memoryless, so it cannot make a delay or a filter.",
    params: { a: P("A", 0, 1, 0.5, ""), b: P("B", 0, 1, 0.5, ""), mix: P("Mix", 0, 100, 100, "%") },
  },
  chorus: {
    label: "Chorus", emoji: "🌊", statz: true, what: "A doubler: slightly delayed, gently wobbling copies make one voice or guitar sound like several.",
    params: { rate: P("Rate", 0.05, 5, 0.8, "Hz"), depth: P("Depth", 0, 10, 3, "ms"), mix: P("Mix", 0, 100, 40, "%") },
  },
  deess: {
    label: "De-esser", emoji: "🐍", statz: true, what: "Tames harsh \"s\" and \"t\" sounds: only the top end above the frequency is compressed, the rest of the voice is left alone.",
    params: { freq: P("Frequency", 3000, 12000, 6000, "Hz"), threshold: P("Threshold", -60, 0, -30, "dB"), ratio: P("Amount", 1, 20, 6, ":1") },
  },
  limiter: {
    label: "Limiter", emoji: "🧱", statz: true, what: "Makes a track louder while stopping its peaks at the ceiling, so it never clips. It looks 2 ms ahead, so the gain is already down when a peak arrives — it turns peaks down smoothly instead of chopping them off. Both channels move together, so the stereo image holds. It delays the track by 2 ms.",
    params: { drive: P("Drive", 0, 18, 3, "dB"), ceiling: P("Ceiling", -12, 0, -1, "dB"), release: P("Release", 10, 1000, 100, "ms") },
  },
  duck: {
    label: "Sidechain ducker", emoji: "🦆", statz: true, what: "Turns THIS track down while another track is loud — the sidechain, such as a kick or a voice: a pad that ducks under the kick, a beat that ducks under the vocal. Pick the track that triggers it.",
    params: {
      threshold: P("Threshold", -60, 0, -30, "dB"), ratio: P("Amount", 1, 20, 6, ":1"),
      attack: P("Attack", 0.1, 100, 5, "ms"), release: P("Release", 10, 1000, 150, "ms"), depth: P("Most it turns down", 0, 40, 18, "dB"),
    },
  },
  glue: {
    label: "Glue compressor", emoji: "🧲", statz: true, what: "Bus-style compression with a parallel blend: the compressed copy is mixed under the dry one, so it holds together and keeps its punch.",
    params: {
      threshold: P("Threshold", -60, 0, -20, "dB"), ratio: P("Ratio", 1, 10, 4, ":1"),
      attack: P("Attack", 0.1, 100, 30, "ms"), release: P("Release", 10, 1200, 200, "ms"),
      makeup: P("Make-up", 0, 18, 1, "dB"), mix: P("Parallel mix", 0, 100, 50, "%"),
    },
  },
  proverb: {
    label: "Pro reverb", emoji: "🎭", statz: true, what: "A reverb with character: room, plate or hall, how dark the tail gets, and how wide it spreads.",
    params: {
      type: P("Room · 0  Plate · 1  Hall · 2", 0, 2, 1, "", 1), decay: P("Decay", 0.2, 10, 2.4, "s"), predelay: P("Pre-delay", 0, 250, 20, "ms"),
      damp: P("Damping (tail tone)", 1000, 18000, 7000, "Hz"), width: P("Width", 0, 200, 120, "%"), mix: P("Mix", 0, 100, 22, "%"),
    },
  },
  prodelay: {
    label: "Pro delay", emoji: "🏓", statz: true,
    what: "Repeats in stereo: straight, bouncing side to side, or anywhere between. Each repeat can be filtered, saturated and wobbled like a tape or dub echo. Start from a preset, or set every control yourself.",
    presets: PRO_DELAY_PRESETS,
    params: {
      time: P("Time", 10, 2000, 375, "ms"),
      sync: { ...P("Sync to tempo", 0, 4, 0.5, "", 1 / 12), fmt: beatName },
      offset: P("Right side timing", -50, 50, 0, "%"),
      pingpong: P("Ping-pong (0 = straight, 100 = bounce)", 0, 100, 100, "%"),
      feedback: P("Feedback", 0, 90, 40, "%"), lowcut: P("Repeats low cut", 20, 2000, 200, "Hz"),
      highcut: P("Repeats high cut", 1000, 20000, 6000, "Hz"),
      drive: P("Saturation on repeats", 0, 100, 0, "%"), wobble: P("Wobble (tape)", 0, 100, 0, "%"),
      mix: P("Mix", 0, 100, 25, "%"),
    },
  },
  split: {
    label: "Split into chains", emoji: "🔀", what: "Sends the sound down two to four chains of effects at once and adds them back together. The same sound down each (heavy compression beside a clean one), or its lows, mids and highs apart, or its middle and sides. Each chain has its own level, pan, mute and solo, and can hold another split.",
    params: {
      mix: P("Blend A ↔ B", 0, 100, 50, "%"),
      ...Object.fromEntries(["A", "B", "C", "D"].map((n) => [`level${n}`, P(`Chain ${n} volume`, -60, 12, 0, "dB")])),
      ...Object.fromEntries(["A", "B", "C", "D"].map((n) => [`pan${n}`, P(`Chain ${n} pan`, -100, 100, 0, "")])),
      low: P("Lows up to", 40, 1000, 200, "Hz"), high: P("Highs from", 1000, 12000, 3000, "Hz"),
    },
  },
  grid: {
    label: "The Grid (patch effects together)", emoji: "🕸️", what: "A small patchable rack. Add up to six effects and choose, for each, what feeds it: the input or any effect above it. So one effect can feed two, two can feed one, and each can go to the output on its own. It is a patch of effects, not oscillators or synth modules, and there are no loops back (feedback).",
    params: { level: P("Output level", -24, 6, 0, "dB") },
  },
  widen: {
    label: "Stereo widener", emoji: "↔️", statz: true, what: "Spreads a stereo track wider (or narrows it) by turning its sides up against its centre.",
    params: { width: P("Width", 0, 200, 140, "%") },
  },
};
/** The effects that are StatZ's. */
export const STATZ_PLUGINS = Object.keys(PLUGINS).filter((k) => PLUGINS[k].statz);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
let seq = 0;

export const EQ_GAIN = 18;
// An EQ from before bands: low shelf, one bell, high shelf, at the frequencies it was saved with.
/** Web Audio takes Q for a low-pass or high-pass in DECIBELS (the spec's rule; a bell and a notch take it linear). The rest of
 *  the model is linear, so a cut's Q is converted here: 0.7071 linear is −3.01 dB, which is the Butterworth response. */
export const cutQ = (q) => 20 * Math.log10(Math.max(1e-6, q));

const legacyEqBands = (p = {}) => [
  { type: "lowshelf", f: num(p.lowFreq, 100), gain: num(p.lowGain, 0), q: 1 },
  { type: "peaking", f: num(p.midFreq, 1000), gain: num(p.midGain, 0), q: num(p.midQ, 1) },
  { type: "highshelf", f: num(p.highFreq, 8000), gain: num(p.highGain, 0), q: 1 },
];

export function newInsert(type) {
  const spec = PLUGINS[type];
  if (!spec) return null;
  const ins = { id: `i${Date.now().toString(36)}${(seq++).toString(36)}`, type, on: true, params: Object.fromEntries(Object.entries(spec.params).map(([k, p]) => [k, p.default])) };
  if (type === "eq") ins.bands = defaultBands();
  if (type === "split") ins.chains = [[], []];
  if (type === "grid") ins.patch = [];
  if (type === "formula") ins.expr = FORMULA_EXAMPLES[0].expr;
  return ins;
}

/** Settings that rebuild the effect or switch it over when they change, so neither a lane nor a modulator can move them. */
export const STILL = new Set(["decay", "type", "sync", "mode", "slope"]);
/** Names of the settings in these effects (raw, as saved) that still carry a modulator from before they stopped taking one: "Reverb: Decay".
 *  `cleanInsert` leaves those modulators out, so a session is told once instead of quietly sounding different. */
export function stillMods(list) {
  return (Array.isArray(list) ? list : []).flatMap((x) => [
    ...(Array.isArray(x?.mods) ? x.mods : []).filter((m) => STILL.has(m?.p) && PLUGINS[x.type]?.params[m.p]).map((m) => `${PLUGINS[x.type].label}: ${PLUGINS[x.type].params[m.p].label}`),
    ...(Array.isArray(x?.chains) ? x.chains.flatMap(stillMods) : []),
    ...stillMods(x?.patch),
  ]);
}
/** The settings that do something on this effect as it is set up. A split's depend on how it splits, and into how many. */
export function usedParams(ins) {
  const all = Object.keys(PLUGINS[ins?.type]?.params || {});
  if (ins?.type !== "split") return all;
  const n = ins.chains?.length || 2, way = ins.way || "same", mine = CHAIN_NAMES.slice(0, n).flatMap((c) => [`level${c}`, `pan${c}`]);
  return all.filter((p) => (p === "mix" ? way === "same" && n === 2 : p === "low" ? way === "bands" : p === "high" ? way === "bands" && n === 3 : mine.includes(p)));
}
/** Those a modulator can move. */
export const movable = (ins) => usedParams(ins).filter((p) => !STILL.has(p));
/** A setting's value as it reads: its own name where it has one (sync: "1/8"), otherwise the number and its unit. */
export function inWords(p, v) {
  if (p.fmt) return p.fmt(v);
  if (p.unit === "Hz" && Math.abs(v) >= 1000) return `${+(v / 1000).toFixed(v < 9950 ? 1 : 0)} kHz`;
  return `${+Number(v).toFixed(Math.abs(v) < 10 ? 2 : 0)}${p.unit ? ` ${p.unit}` : ""}`;
}

/** An insert with every param present and in range; an unknown type is dropped (null). `depth` is how many splits it is inside. */
export function cleanInsert(raw, depth = 0) {
  const spec = PLUGINS[raw?.type];
  if (!spec) return null;
  const params = Object.fromEntries(Object.entries(spec.params).map(([k, p]) => [k, clamp(num(raw.params?.[k], p.default), p.min, p.max)]));
  const out = { id: String(raw.id || newInsert(raw.type).id), type: raw.type, on: raw.on !== false, params };
  if (raw.type === "duck" && raw.source) out.source = String(raw.source).slice(0, 40);      // the track whose level triggers it
  if (raw.type === "eq") out.bands = cleanBands(Array.isArray(raw.bands) ? raw.bands : legacyEqBands(raw.params), { gain: EQ_GAIN });
  if (raw.type === "split") {
    const way = raw.way in SPLIT_WAYS ? raw.way : "same", strip = cleanStrip(raw.strip);
    out.chains = cleanChains(raw.chains, way, depth);
    if (way !== "same") out.way = way;
    if (strip.some((x) => Object.keys(x).length)) out.strip = strip;
  }
  if (raw.type === "grid") out.patch = cleanPatch(raw.patch);
  if (raw.type === "formula") out.expr = String(raw.expr ?? FORMULA_EXAMPLES[0].expr).slice(0, MAX_EXPR);
  { const mods = cleanMods(raw.mods, Object.fromEntries(Object.entries(spec.params).filter(([p]) => !STILL.has(p)))); if (mods.length) out.mods = mods; }
  // StatZ's blend for every effect that has no mix of its own: how much of it is heard against the untouched sound.
  const amt = clamp(num(raw.amount, 100), 0, 100);
  if (amt < 100) out.amount = amt;
  return out;
}

/** A split's chains: as many as its way of splitting allows, known effects only, at most MAX_CHAIN in each, and splits only down to MAX_DEPTH. */
export function cleanChains(raw, way = "same", depth = 0) {
  const [least, most] = SPLIT_WAYS[way].chains, list = Array.isArray(raw) ? raw : [];
  return Array.from({ length: clamp(list.length, least, most) }, (_, k) => (Array.isArray(list[k]) ? list[k] : [])
    .filter((x) => x?.type !== "split" || depth + 1 < MAX_DEPTH).map((x) => cleanInsert(x, depth + 1)).filter(Boolean).slice(0, MAX_CHAIN));
}
/** Each chain's switches and sends. Its level and pan are settings of the split, so a lane or a modulator can move them. */
const cleanStrip = (raw) => CHAIN_NAMES.map((_, k) => {
  const x = (Array.isArray(raw) ? raw : [])[k] || {}, sends = Object.fromEntries(Object.entries(x.sends || {}).filter(([, v]) => num(v, 0) > 0).slice(0, 8).map(([id, v]) => [String(id).slice(0, 40), clamp(num(v, 0), 0, 100)]));
  return { ...(x.mute ? { mute: true } : {}), ...(x.solo ? { solo: true } : {}), ...(Object.keys(sends).length ? { sends } : {}) };
});

/** A Grid patch: up to MAX_GRID effects (never another Grid, a split or a ducker). Each takes its sound from "in" or from a module ABOVE it, so a patch
 *  can branch and merge but can never loop back on itself. `out` marks the modules that reach the output; with none marked the last one does. */
export function cleanPatch(raw) {
  const mods = (Array.isArray(raw) ? raw : []).filter((m) => m && !["grid", "split", "duck"].includes(m.type)).slice(0, MAX_GRID);
  const out = [];
  for (const m of mods) {
    const c = cleanInsert(m); if (!c) continue;
    c.from = m.from && out.some((x) => x.id === m.from) ? String(m.from) : "in";
    c.out = !!m.out;
    out.push(c);
  }
  if (out.length && !out.some((m) => m.out)) out[out.length - 1].out = true;
  return out;
}

export const cleanInserts = (list) => (Array.isArray(list) ? list : []).map((x) => cleanInsert(x)).filter(Boolean).slice(0, MAX_INSERTS);

export const dbToGain = (db) => (db <= -60 ? 0 : 10 ** (db / 20));

/** A reverb impulse, made from a seeded noise so the preview and the bounce use the identical room. */
export function makeImpulse(rate, decay, seed = 7) {
  const len = Math.max(1, Math.round(rate * decay));
  let x = seed >>> 0 || 1;
  const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296 * 2 - 1; };
  const chans = [new Float32Array(len), new Float32Array(len)];
  for (let i = 0; i < len; i++) {
    const env = (1 - i / len) ** 3;
    chans[0][i] = rnd() * env;
    chans[1][i] = rnd() * env;
  }
  return chans;
}

/** The delay time in seconds: synced to the beat when `sync` is set, otherwise the ms value. */
export const delaySeconds = (params, bpm) => (params.sync > 0 ? (60 / bpm) * params.sync : params.time / 1000);

// ---- Web Audio -------------------------------------------------------------------------------

// Lanes and modulators say where a setting is every FX_STEP. Jumping to each new value is heard as a buzz (24 dB under a tone, for a gain that
// swings), so every node ramps to its next value over the step instead, and the ramps are laid out ahead of the sound. `gliding` is one step
// being laid out: { from, to } on the context's clock, `first` when what was laid out after `from` is to be laid out again. `shapes` asks for
// the opposite: only the settings that are a curve and can't ramp. Outside both, a setting is simply set.
//
// A ramp that has begun is never cut into: a browser asked to hold one halfway gives back the wrong value now and then, heard as a drop-out.
let step = null;
const lines = new WeakMap();                      // for each param, the points its ramps go through: [[when, value], …] (when 0: it was simply set)
export function gliding(how, fn) { step = how; try { fn(); } finally { step = null; } }
/** A filter that moves is worked out again for every block of 128 samples rather than every sample: a tenth of the work, and no difference to hear. */
const easy = (filter) => { for (const k of ["frequency", "Q", "gain", "detune"]) try { filter[k].automationRate = "k-rate"; } catch { /* an older browser: it works harder */ } return filter; };
const SAME_TIME = 1e-6;
function put(v, ...params) {
  if (step?.shapes) return;
  for (const param of params) {
    let line = lines.get(param);
    if (!step) {
      if (line && line[line.length - 1][0]) param.cancelScheduledValues(0);
      param.value = v; lines.set(param, [[0, v]]);
      continue;
    }
    if (!line) lines.set(param, line = [[0, param.value]]);
    if (step.first && line[line.length - 1][0] > step.from + SAME_TIME) {
      while (line.length > 1 && line[line.length - 1][0] > step.from + SAME_TIME) line.pop();
      param.cancelScheduledValues(step.from + (step.to - step.from) / 2);
    }
    const [when, was] = line[line.length - 1];
    if (Math.abs(was - v) < 1e-9) continue;                                                    // there already, and staying
    if (Math.abs(when - step.from) > SAME_TIME) param.setValueAtTime(was, step.from);
    param.linearRampToValueAtTime(v, step.to);
    line.push([step.to, v]);
    if (line.length > 80) line.splice(0, 40);
  }
}
/** For a setting that is a curve: left alone while ramps are being laid out ahead of time in a bounce. */
const shape = (fn) => { if (!step?.ahead) fn(); };
/** The effects with such a setting: a bounce steps these as it goes. */
export const hasShape = (ins) => ins.type === "formula" || ins.type === "prodelay";

/** An effect inside another one, with its own modulators applied: `at` is { sec, bpm, ears }. */
const movedParams = (ins, at) => modulated(ins.params, ins.mods, PLUGINS[ins.type]?.params, at?.sec || 0, at?.bpm, at?.ears);
/** Whether anything in an effect moves by itself, at any depth. */
export const movesItself = (ins) => ins?.on !== false && (!!ins?.mods?.length || (ins?.chains || []).some((c) => c.some(movesItself)) || (ins?.patch || []).some(movesItself));

function wetDry(ctx, input, output, wetPath, mix) {
  const dry = ctx.createGain(); const wet = ctx.createGain();
  input.connect(dry).connect(output);
  wetPath.out.connect(wet).connect(output);
  input.connect(wetPath.in);
  const set = (m) => { put(1 - m / 100, dry.gain); put(m / 100, wet.gain); };
  set(mix);
  return set;
}

/** Nodes for one insert: `{ input, output, update(params) }`. A bypassed insert is a straight wire. */
/** `amount` (0-100, StatZ) blends an effect with the untouched sound, for the effects that have no mix of their own.
 *  50 is half as present. Effects with a mix control are blended by that control instead, so nothing is applied twice. */
// opts: { bpm, live, sums: each track's sound before its effects (for a ducker), buses: the shared effects' inputs (for a chain's sends), at: { sec, bpm, ears } }
export function buildInsert(ctx, insert, opts = {}) {
  const core = buildCore(ctx, insert, opts);
  const a = Number.isFinite(Number(insert.amount)) ? clamp(Number(insert.amount) / 100, 0, 1) : 1;
  if (a >= 1 || !insert.on || PLUGINS[insert.type]?.params?.mix) return core;
  const input = ctx.createGain(), output = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain();
  dry.gain.value = 1 - a; wet.gain.value = a;
  input.connect(dry); dry.connect(output);
  input.connect(core.input); core.output.connect(wet); wet.connect(output);
  return { ...core, input, output };
}

/** Whether a split's chains need a pan at all. Panning makes a mono sound stereo, which moves its level by 3 dB for whatever comes after, so a split
 *  that pans nothing is left without one. */
const usesPans = (ins, auto) => CHAIN_NAMES.some((n) => num(ins?.params?.[`pan${n}`], 0)) || !!ins?.mods?.some((m) => m.p.startsWith("pan")) || Object.keys(auto || {}).some((k) => k.startsWith(`fx:split:${ins.id}:pan`));

/** A sound in two or three bands that add back up to it: fourth-order crossovers, with the low band given the turn of phase the upper one makes. */
function bandParts(ctx, input, n) {
  const f = (type) => { const x = easy(ctx.createBiquadFilter()); x.type = type; x.Q.value = type === "allpass" ? Math.SQRT1_2 : cutQ(Math.SQRT1_2); return x; }, line = (...types) => types.map(f);
  const lows = line("lowpass", "lowpass"), rest = line("highpass", "highpass"), mids = n > 2 ? line("lowpass", "lowpass") : [], highs = n > 2 ? line("highpass", "highpass") : [], turn = n > 2 ? line("allpass") : [];
  const wire = (from, nodes) => nodes.reduce((a, b) => { a.connect(b); return b; }, from), above = wire(input, rest);
  const feeds = n > 2 ? [wire(input, [...lows, ...turn]), wire(above, mids), wire(above, highs)] : [wire(input, lows), above];
  const cross = (q) => {
    const lo = clamp(num(q.low, 200), 20, 20000), hi = clamp(Math.max(lo * 1.1, num(q.high, 3000)), 20, ctx.sampleRate * 0.45);
    put(lo, ...[...lows, ...rest].map((x) => x.frequency));
    put(hi, ...[...mids, ...highs, ...turn].map((x) => x.frequency));
  };
  return { feeds, cross };
}
/** The middle of a stereo sound (what both sides share) and its sides (what they don't). Added together they are the sound again. */
function midSideParts(ctx, input) {
  const split = ctx.createChannelSplitter(2), g = (v) => { const x = ctx.createGain(); x.gain.value = v; return x; }, half = [g(0.5), g(0.5), g(0.5), g(-0.5), g(-1)], mid = ctx.createChannelMerger(2), side = ctx.createChannelMerger(2), sum = g(1), diff = g(1), wide = ctx.createGain();
  wide.channelCount = 2; wide.channelCountMode = "explicit";                       // a mono sound is the same on both sides, not only on the left
  input.connect(wide).connect(split);
  split.connect(half[0], 0); split.connect(half[1], 1); half[0].connect(sum); half[1].connect(sum); sum.connect(mid, 0, 0); sum.connect(mid, 0, 1);
  split.connect(half[2], 0); split.connect(half[3], 1); half[2].connect(diff); half[3].connect(diff); diff.connect(side, 0, 0); diff.connect(half[4]).connect(side, 0, 1);
  return { feeds: [mid, side], cross() {} };
}

/** Finds an effect by its id among the ones inside another, at any depth. */
const inside = (kids) => (id) => kids.find(([k]) => k === id)?.[1] || kids.map(([, n]) => n.inside?.(id)).find(Boolean) || null;

function buildCore(ctx, insert, opts = {}) {
  const { bpm = 120, live = false } = opts, sidechain = opts.sums?.[insert.source] || null;
  const input = ctx.createGain();
  const output = ctx.createGain();
  if (!insert.on) { input.connect(output); return { input, output, update() {} }; }
  const p = insert.params;
  switch (insert.type) {
    case "eq": {
      // One BiquadFilterNode per band that moves anything, in order. A change to the bands rebuilds
      // the graph (Workspace restarts playback on every insert change), so `update` has nothing to do.
      const nyq = ctx.sampleRate * 0.45;
      let at = input;
      for (const b of cleanBands(insert.bands ?? legacyEqBands(p), { gain: EQ_GAIN }).filter(bandOn)) {
        // A cut is one filter at 12 dB/oct, or two in series at 24 (the same Butterworth Qs the strip uses, so both engines agree).
        if (b.type === "highpass" || b.type === "lowpass") {
          for (const q of slopeQs(b.slope)) { const f = easy(ctx.createBiquadFilter()); f.type = b.type; f.frequency.value = Math.min(b.f, nyq); f.Q.value = cutQ(q); at.connect(f); at = f; }
          continue;
        }
        const f = easy(ctx.createBiquadFilter());
        f.type = b.type; f.frequency.value = Math.min(b.f, nyq); f.gain.value = b.gain;
        if (b.type === "peaking" || b.type === "notch") f.Q.value = b.q;
        at.connect(f); at = f;
      }
      at.connect(output);
      // A read-only tap for the EQ's spectrum: live only, so a bounce never carries an analyser it does not need.
      if (live) { const spectrum = ctx.createAnalyser(); spectrum.fftSize = 2048; spectrum.smoothingTimeConstant = 0.6; output.connect(spectrum); return { input, output, update() {}, spectrum }; }
      return { input, output, update() {} };
    }
    case "comp": {
      const c = ctx.createDynamicsCompressor(); const mk = ctx.createGain();
      input.connect(c).connect(mk).connect(output);
      const update = (q) => {
        put(q.threshold, c.threshold); put(q.ratio, c.ratio); put(q.knee, c.knee);
        put(q.attack / 1000, c.attack); put(q.release / 1000, c.release); put(dbToGain(q.makeup), mk.gain);
      };
      update(p);
      return { input, output, update, reduction: () => nativeReductionDb(c.reduction) };
    }
    case "delay": {
      const d = ctx.createDelay(4); const fb = ctx.createGain();
      d.connect(fb).connect(d);
      const setMix = wetDry(ctx, input, output, { in: d, out: d }, p.mix);
      const update = (q) => { put(Math.min(4, delaySeconds(q, bpm)), d.delayTime); put(q.feedback / 100, fb.gain); setMix(q.mix); };
      update(p);
      return { input, output, update };
    }
    case "reverb": {
      const pre = ctx.createDelay(1); const conv = ctx.createConvolver();
      pre.connect(conv);
      const room = (decay) => {
        const chans = makeImpulse(ctx.sampleRate, decay);
        const buf = ctx.createBuffer(2, chans[0].length, ctx.sampleRate);
        buf.copyToChannel(chans[0], 0); buf.copyToChannel(chans[1], 1);
        conv.buffer = buf;
      };
      room(p.decay);
      let lastDecay = p.decay;
      const setMix = wetDry(ctx, input, output, { in: pre, out: conv }, p.mix);
      const update = (q) => { put(q.predelay / 1000, pre.delayTime); setMix(q.mix); if (q.decay !== lastDecay) { lastDecay = q.decay; room(q.decay); } };
      update(p);
      return { input, output, update };
    }
    case "filter": {
      // 12 dB/oct is one filter; 24 is two in series. A slope change rebuilds the graph (it is a choice, not a lane).
      const sections = (Number(p.slope) === 24 ? [0, 1] : [0]).map(() => easy(ctx.createBiquadFilter()));
      let at = input;
      for (const f of sections) { at.connect(f); at = f; }
      at.connect(output);
      const update = (q) => {
        const qs = slopeQs(q.slope, q.q);
        sections.forEach((f, i) => { f.type = q.mode >= 0.5 ? "highpass" : "lowpass"; put(q.freq, f.frequency); put(cutQ(qs[i]), f.Q); });
      };
      update(p);
      return { input, output, update };
    }
    case "gain": {
      const g = ctx.createGain();
      input.connect(g).connect(output);
      const update = (q) => { put(dbToGain(q.db), g.gain); };
      update(p);
      return { input, output, update };
    }
    case "formula": {
      // A formula that does not parse passes the sound through (the editor shows the reason); a good one is sampled into a waveshaper curve.
      const pre = ctx.createGain(), shaper = ctx.createWaveShaper(), post = ctx.createGain();
      shaper.oversample = "4x"; pre.connect(shaper).connect(post);
      const setMix = wetDry(ctx, input, output, { in: pre, out: post }, p.mix);
      let drawn = "";
      const update = (q, ins = insert) => {
        const expr = ins.expr ?? FORMULA_EXAMPLES[0].expr, now = `${q.a}|${q.b}|${expr}`;
        if (now !== drawn) shape(() => { drawn = now; try { shaper.curve = curveOf(expr, q.a, q.b); } catch { shaper.curve = null; } });
        setMix(q.mix);
      };
      update(p);
      return { input, output, update };
    }
    case "saturate": {
      const pre = ctx.createGain(); const shaper = ctx.createWaveShaper(); const toneLp = easy(ctx.createBiquadFilter()); const comp = ctx.createGain();
      toneLp.type = "lowpass";
      const curve = new Float32Array(2048);
      for (let i = 0; i < curve.length; i++) { const x = (i / (curve.length - 1)) * 2 - 1; curve[i] = Math.tanh(x * 1.5) / Math.tanh(1.5); }
      shaper.curve = curve; shaper.oversample = "4x";
      pre.connect(shaper).connect(toneLp).connect(comp);
      const setMix = wetDry(ctx, input, output, { in: pre, out: comp }, p.mix);
      // Drive goes in, the same amount comes back off, so turning it up adds colour rather than just level.
      const update = (q) => { put(dbToGain(q.drive), pre.gain); put(dbToGain(-q.drive * 0.7), comp.gain); put(Math.min(q.tone, ctx.sampleRate * 0.45), toneLp.frequency); setMix(q.mix); };
      update(p);
      return { input, output, update };
    }
    case "chorus": {
      const dl = ctx.createDelay(0.1), dr = ctx.createDelay(0.1);
      const lfo = ctx.createOscillator(), depth = ctx.createGain(), depthR = ctx.createGain(), wet = ctx.createGain();
      const split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2);
      lfo.type = "sine"; lfo.connect(depth).connect(dl.delayTime); lfo.connect(depthR); depthR.connect(dr.delayTime);
      split.connect(dl, 0); split.connect(dr, 1); dl.connect(merge, 0, 0); dr.connect(merge, 0, 1); merge.connect(wet);
      const tap = ctx.createGain(); tap.connect(split);
      const setMix = wetDry(ctx, input, output, { in: tap, out: wet }, p.mix);
      // The two sides wobble in opposite directions, which is what makes it sound wide rather than seasick.
      const update = (q) => { put(q.rate, lfo.frequency); const d = q.depth / 1000; put(0.012 + d, dl.delayTime); put(0.012 + d, dr.delayTime); put(d, depth.gain); put(-d, depthR.gain); setMix(q.mix); };
      update(p); lfo.start();
      return { input, output, update };
    }
    case "deess": {
      // A split-band de-esser: the top band (above `freq`) goes through its own fast compressor, the rest passes
      // untouched, and the two are summed. Linkwitz-Riley-style pairs keep the sum flat when nothing is compressed.
      const lo1 = easy(ctx.createBiquadFilter()), lo2 = easy(ctx.createBiquadFilter()), hi1 = easy(ctx.createBiquadFilter()), hi2 = easy(ctx.createBiquadFilter());
      [lo1, lo2].forEach((f) => { f.type = "lowpass"; f.Q.value = Math.SQRT1_2; });
      [hi1, hi2].forEach((f) => { f.type = "highpass"; f.Q.value = Math.SQRT1_2; });
      const c = ctx.createDynamicsCompressor(); c.knee.value = 3; c.attack.value = 0.001; c.release.value = 0.05;
      input.connect(lo1).connect(lo2).connect(output);
      input.connect(hi1).connect(hi2).connect(c).connect(output);
      const update = (q) => { const f = Math.min(q.freq, ctx.sampleRate * 0.45); [lo1, lo2, hi1, hi2].forEach((x) => { put(f, x.frequency); }); put(q.threshold, c.threshold); put(q.ratio, c.ratio); };
      update(p);
      return { input, output, update, reduction: () => nativeReductionDb(c.reduction) };
    }
    case "limiter": {
      // The real one: a lookahead limiter in an AudioWorklet (limiterDsp.js), which turns the gain down BEFORE a
      // peak arrives instead of clipping it. It needs the module added to this context first (`loadDsp` in
      // engine.js does, before the graph is built); where that is not possible — an old browser — the chain
      // below is the fallback, so a session never goes silent for lack of it.
      if (ctx.__mczLimiter && typeof AudioWorkletNode !== "undefined") {
        const node = new AudioWorkletNode(ctx, "mcz-limiter", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: "explicit" });
        input.connect(node).connect(output);
        let gr = 0;   // the worklet posts how far it is limiting, about 20 times a second (dB, positive)
        node.port.onmessage = (e) => { if (typeof e.data?.gr === "number") gr = e.data.gr; };
        const update = (q) => {
          put(dbToGain(q.drive), node.parameters.get("drive"));
          put(dbToGain(q.ceiling), node.parameters.get("ceiling"));
          put(q.release, node.parameters.get("release"));
        };
        update(p);
        // `dispose` ends the processor. Without it every Play left one more limiter running in the audio thread, and after a few presses
        // the audio engine was out of time and NOTHING played, not even tracks with no effects.
        return { input, output, update, reduction: () => gr, dispose: () => { try { node.port.postMessage("stop"); node.disconnect(); } catch { /* already gone */ } } };
      }
      const drive = ctx.createGain(), c = ctx.createDynamicsCompressor(), ceil = ctx.createGain();
      c.ratio.value = 20; c.knee.value = 0; c.attack.value = 0.001;
      // The compressor alone lets the first millisecond of a hit through (measured: 0.98 at a −1 dB ceiling), so a
      // hard stop at the ceiling follows it. A limiter that can pass its ceiling is not one.
      const stop = ctx.createWaveShaper(), pre4 = ctx.createGain(), post4 = ctx.createGain();
      input.connect(drive).connect(c).connect(ceil).connect(pre4).connect(stop).connect(post4).connect(output);
      let lastCeil = null;
      const update = (q) => {
        put(dbToGain(q.drive), drive.gain); put(q.ceiling, c.threshold); put(q.release / 1000, c.release); put(1, ceil.gain);
        if (q.ceiling !== lastCeil) {
          lastCeil = q.ceiling;
          const lim = dbToGain(q.ceiling), n = 8193, curve = new Float32Array(n);
          for (let i = 0; i < n; i++) { const x = ((i / (n - 1)) * 2 - 1) * 4; curve[i] = Math.max(-lim, Math.min(lim, x)); }
          stop.curve = curve;
          put(0.25, pre4.gain); put(1, post4.gain);   // the curve spans ±4, so a quarter in maps straight to the clamp
        }
      };
      update(p);
      return { input, output, update, reduction: () => nativeReductionDb(c.reduction) };
    }
    case "split": {
      const chains = insert.chains || [[], []], way = insert.way || "same", kids = [], strips = [];
      const parts = way === "bands" ? bandParts(ctx, input, chains.length) : way === "ms" ? midSideParts(ctx, input) : { feeds: chains.map(() => input), cross() {} };
      chains.forEach((list, k) => {
        let end = parts.feeds[k];
        list.forEach((c, j) => { const node = buildInsert(ctx, c, opts); end.connect(node.input); end = node.output; kids.push({ k, j, node }); });
        const level = ctx.createGain(), pan = usesPans(insert, opts.auto) ? ctx.createStereoPanner() : null, last = pan || level;
        end.connect(level); if (pan) level.connect(pan);
        last.connect(output);
        // A chain's own sends, after its level and pan, into the session's shared effects.
        for (const [id, amount] of Object.entries(insert.strip?.[k]?.sends || {})) if (opts.buses?.[id]) { const g = ctx.createGain(); g.gain.value = amount / 100; last.connect(g).connect(opts.buses[id]); }
        strips.push({ level, pan });
      });
      const update = (q, ins = insert, at) => {
        const strip = ins.strip || [], alone = strip.some((x) => x?.solo), blend = clamp(num(q.mix, 50), 0, 100) / 100;
        parts.cross(q);
        strips.forEach((x, k) => {
          const L = CHAIN_NAMES[k], heard = !strip[k]?.mute && (!alone || strip[k]?.solo);
          // The same sound down every chain is shared out so that empty chains add back up to it; bands and middle/sides are each a part of it already.
          const share = way !== "same" ? 1 : chains.length === 2 ? (k ? blend : 1 - blend) : 1 / chains.length;
          put(heard ? share * dbToGain(num(q[`level${L}`], 0)) : 0, x.level.gain);
          if (x.pan) put(clamp(num(q[`pan${L}`], 0) / 100, -1, 1), x.pan.pan);
        });
        for (const { k, j, node } of kids) { const c = ins.chains?.[k]?.[j]; if (c) node.update(movedParams(c, at), c, at); }
      };
      update(p, insert, opts.at);
      return { input, output, update, inside: inside(kids.map(({ k, j, node }) => [chains[k][j].id, node])), dispose: () => kids.forEach(({ node }) => node.dispose?.()) };
    }
    case "grid": {
      const outGain = ctx.createGain();
      outGain.connect(output);
      const made = {}, kids = [];
      const patch = insert.patch || [];
      if (!patch.length) input.connect(outGain);
      for (const m of patch) {
        const n = buildInsert(ctx, m, opts);
        (made[m.from] || (m.from === "in" ? input : null) || input).connect?.(n.input);
        made[m.id] = n.output; kids.push(n);
        if (m.out) n.output.connect(outGain);
      }
      const update = (q, ins = insert, at) => {
        put(dbToGain(num(q.level, 0)), outGain.gain);
        kids.forEach((n, i) => { const m = ins.patch?.[i]; if (m) n.update(movedParams(m, at), m, at); });
      };
      update(p, insert, opts.at);
      return { input, output, update, inside: inside(kids.map((n, i) => [patch[i].id, n])), dispose: () => kids.forEach((n) => n.dispose?.()) };
    }
    case "duck": {
      // Needs the worklet module on this context (`loadDsp`) and a sidechain track; without either it passes the sound
      // through untouched rather than going silent.
      if (!ctx.__mczDuck || typeof AudioWorkletNode === "undefined" || !sidechain) { input.connect(output); return { input, output, update() {} }; }
      const node = new AudioWorkletNode(ctx, "mcz-duck", { numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2], channelCountMode: "max" });
      input.connect(node, 0, 0); sidechain.connect(node, 0, 1); node.connect(output);
      let gr = 0;   // how far the sidechain is turning this track down, posted by the worklet (dB, positive)
      node.port.onmessage = (e) => { if (typeof e.data?.gr === "number") gr = e.data.gr; };
      const update = (q) => {
        for (const k of ["threshold", "ratio", "attack", "release", "depth"]) put(q[k], node.parameters.get(k));
      };
      update(p);
      return { input, output, update, reduction: () => gr, dispose: () => { try { node.port.postMessage("stop"); node.disconnect(); } catch { /* already gone */ } } };
    }
    case "glue": {
      const c = ctx.createDynamicsCompressor(); const mk = ctx.createGain(); c.knee.value = 6;
      const tap = ctx.createGain(); tap.connect(c).connect(mk);
      const setMix = wetDry(ctx, input, output, { in: tap, out: mk }, p.mix);
      const update = (q) => { put(q.threshold, c.threshold); put(q.ratio, c.ratio); put(q.attack / 1000, c.attack); put(q.release / 1000, c.release); put(dbToGain(q.makeup), mk.gain); setMix(q.mix); };
      update(p);
      return { input, output, update, reduction: () => nativeReductionDb(c.reduction) };
    }
    case "proverb": {
      // The same seeded room as the free reverb (so preview = bounce), shaped by type: a plate is dense and bright
      // with no early gap, a hall slower to build. Damping darkens the tail; width is mid/side on the wet signal.
      const pre = ctx.createDelay(1), conv = ctx.createConvolver(), damp = easy(ctx.createBiquadFilter());
      damp.type = "lowpass";
      const split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2);
      const mid = ctx.createGain(), side = ctx.createGain(), sideAmt = ctx.createGain(), neg = ctx.createGain();
      const lM = ctx.createGain(), rM = ctx.createGain(), lS = ctx.createGain(), rS = ctx.createGain();
      lM.gain.value = rM.gain.value = lS.gain.value = 0.5; rS.gain.value = -0.5; neg.gain.value = -1;
      pre.connect(conv).connect(damp).connect(split);
      split.connect(lM, 0); split.connect(rM, 1); lM.connect(mid); rM.connect(mid);
      split.connect(lS, 0); split.connect(rS, 1); lS.connect(side); rS.connect(side); side.connect(sideAmt);
      mid.connect(merge, 0, 0); mid.connect(merge, 0, 1); sideAmt.connect(merge, 0, 0); sideAmt.connect(neg).connect(merge, 0, 1);
      const shape = (type, decay) => {
        const chans = makeImpulse(ctx.sampleRate, decay * (type === 2 ? 1.25 : type === 0 ? 0.7 : 1));
        if (type === 2) { const ramp = Math.round(ctx.sampleRate * 0.03); chans.forEach((c) => { for (let i = 0; i < ramp && i < c.length; i++) c[i] *= i / ramp; }); }
        const buf = ctx.createBuffer(2, chans[0].length, ctx.sampleRate);
        buf.copyToChannel(chans[0], 0); buf.copyToChannel(chans[1], 1); conv.buffer = buf;
      };
      let last = "";
      const setMix = wetDry(ctx, input, output, { in: pre, out: merge }, p.mix);
      const update = (q) => {
        const key = `${Math.round(q.type)}|${q.decay}`; if (key !== last) { last = key; shape(Math.round(q.type), q.decay); }
        put(q.predelay / 1000, pre.delayTime); put(Math.min(q.damp, ctx.sampleRate * 0.45), damp.frequency); put(q.width / 100, sideAmt.gain); setMix(q.mix);
      };
      update(p);
      return { input, output, update };
    }
    case "prodelay": {
      // Two delay lines, one per side. Everything inside is mono, so the stereo comes from the pair. `pingpong` is how much of each
      // repeat crosses to the other side: 0 keeps every echo where it was made, 100 bounces every one. The input reaches the left
      // line as a mono sum in the same proportion, so a full bounce starts on the left and alternates. The filters and the
      // saturation sit inside the loop, so each repeat is darker and rounder than the one before it.
      const mo = (n) => { n.channelCount = 1; n.channelCountMode = "explicit"; return n; };
      const split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2);
      const lIn = mo(ctx.createGain()), rIn = mo(ctx.createGain());
      const selfL = mo(ctx.createGain()), sumL = mo(ctx.createGain()), sumR = mo(ctx.createGain()), selfR = mo(ctx.createGain());
      const dlIn = mo(ctx.createGain()), drIn = mo(ctx.createGain());
      const dl = mo(ctx.createDelay(4)), dr = mo(ctx.createDelay(4));
      split.connect(lIn, 0); split.connect(rIn, 1);
      lIn.connect(selfL).connect(dlIn); lIn.connect(sumL).connect(dlIn); rIn.connect(sumR).connect(dlIn); rIn.connect(selfR).connect(drIn);
      dlIn.connect(dl); drIn.connect(dr);
      const hpL = mo(easy(ctx.createBiquadFilter())), lpL = mo(easy(ctx.createBiquadFilter())), satL = mo(ctx.createWaveShaper());
      const hpR = mo(easy(ctx.createBiquadFilter())), lpR = mo(easy(ctx.createBiquadFilter())), satR = mo(ctx.createWaveShaper());
      hpL.type = hpR.type = "highpass"; lpL.type = lpR.type = "lowpass";
      const fbSelfL = mo(ctx.createGain()), fbCrossL = mo(ctx.createGain()), fbSelfR = mo(ctx.createGain()), fbCrossR = mo(ctx.createGain());
      dl.connect(merge, 0, 0); dr.connect(merge, 0, 1);
      dl.connect(hpL).connect(lpL).connect(satL);
      satL.connect(fbSelfL).connect(dlIn); satL.connect(fbCrossL).connect(drIn);
      dr.connect(hpR).connect(lpR).connect(satR);
      satR.connect(fbSelfR).connect(drIn); satR.connect(fbCrossR).connect(dlIn);
      const lfoL = ctx.createOscillator(), lfoR = ctx.createOscillator(), wobL = mo(ctx.createGain()), wobR = mo(ctx.createGain());
      lfoL.frequency.value = 0.9; lfoR.frequency.value = 1.3;
      lfoL.connect(wobL).connect(dl.delayTime); lfoR.connect(wobR).connect(dr.delayTime);
      const setMix = wetDry(ctx, input, output, { in: split, out: merge }, p.mix);
      let driven = null;
      const update = (q) => {
        const { left, right } = prodelayTimes(q, bpm);
        put(left, dl.delayTime); put(right, dr.delayTime);
        const bounce = clamp(q.pingpong / 100, 0, 1), fb = clamp(q.feedback / 100, 0, 1);
        put(1 - bounce, selfL.gain, selfR.gain);
        put(0.5 * bounce, sumL.gain, sumR.gain);
        put(fb * (1 - bounce), fbSelfL.gain, fbSelfR.gain);
        put(fb * bounce, fbCrossL.gain, fbCrossR.gain);
        put(q.lowcut, hpL.frequency, hpR.frequency);
        put(Math.min(q.highcut, ctx.sampleRate * 0.45), lpL.frequency, lpR.frequency);
        if (q.drive !== driven) shape(() => { driven = q.drive; satL.curve = satR.curve = driveCurve(q.drive / 100); });
        put((q.wobble / 100) * 0.006, wobL.gain, wobR.gain);   // up to 6 ms of tape drift
        setMix(q.mix);
      };
      update(p);
      lfoL.start(); lfoR.start();
      return { input, output, update };
    }
    case "widen": {
      // Mid/side: M = (L+R)/2 and S = (L-R)/2; width scales S; L = M+S, R = M-S. 100% is untouched, 0% is mono.
      const split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(2);
      const lM = ctx.createGain(), rM = ctx.createGain(), lS = ctx.createGain(), rS = ctx.createGain();
      const mid = ctx.createGain(), side = ctx.createGain(), sideAmt = ctx.createGain(), sideNeg = ctx.createGain();
      lM.gain.value = 0.5; rM.gain.value = 0.5; lS.gain.value = 0.5; rS.gain.value = -0.5; sideNeg.gain.value = -1;
      input.connect(split);
      split.connect(lM, 0); split.connect(rM, 1); lM.connect(mid); rM.connect(mid);
      split.connect(lS, 0); split.connect(rS, 1); lS.connect(side); rS.connect(side);
      side.connect(sideAmt);
      mid.connect(merge, 0, 0); mid.connect(merge, 0, 1);
      sideAmt.connect(merge, 0, 0); sideAmt.connect(sideNeg).connect(merge, 0, 1);
      merge.connect(output);
      const update = (q) => { put(q.width / 100, sideAmt.gain); };
      update(p);
      return { input, output, update };
    }
    default:
      input.connect(output);
      return { input, output, update() {} };
  }
}

/** True when two insert lists differ only in their settings, at any depth (same effects, same order, same on/off, bands, blend and sidechain): then
 *  a playing session takes the change through each effect's own `update`, with no restart. */
export function onlySettingsChanged(prev, next) {
  const shape = (i) => [i?.id, i?.type, i?.on !== false, i?.amount ?? 100, i?.source || "", i?.bands || null, !!i?.mods?.length, i?.expr || "",
    i?.way || "", i?.type === "split" && usesPans(i), (i?.chains || []).map((c) => c.map(shape)), (i?.strip || []).flatMap((x, k) => (x?.sends ? [[k, x.sends]] : [])), (i?.patch || []).map((m) => [m.from, !!m.out, shape(m)])];
  const all = (list) => JSON.stringify((Array.isArray(list) ? list : []).map(shape));
  return all(prev) === all(next);
}
/** The shared effects the chains of a split (at any depth) send to. */
export const chainSends = (ins) => (!ins || ins.on === false ? [] : [...(ins.strip || []).slice(0, ins.chains?.length || 0).flatMap((c) => Object.keys(c.sends || {})), ...(ins.chains || []).flat().flatMap(chainSends)]);
/** The tracks an effect listens to through a sidechain, at any depth. */
export const sidechainsOf = (ins) => (ins?.on === false ? [] : [...(ins?.type === "duck" && ins.source ? [ins.source] : []), ...[...(ins?.chains || []).flat(), ...(ins?.patch || [])].flatMap(sidechainsOf)]);
/** Every effect in a list with everything inside it, for whatever has to be loaded before any of it is built. */
export const everyInsert = (list) => (list || []).flatMap((i) => [i, ...everyInsert((i?.chains || []).flat()), ...everyInsert(i?.patch)]);

/** True when a graph built for one session can go on following the other: the same tracks, effects, sends, stacks, buses and master effects.
 *  Only faders, pans and the settings of the tracks' own effects reach a running graph, so anything else means building it again. */
export function sameWiring(a, b) {
  const ways = (s) => JSON.stringify([s?.tracks?.map((t) => [t.id, t.out || "", t.sends || {}]), s?.buses || [], s?.masterInserts || [], s?.bpm]);
  return ways(a) === ways(b) && (a?.tracks || []).every((t, i) => onlySettingsChanged(t.inserts, b.tracks[i].inserts));
}
