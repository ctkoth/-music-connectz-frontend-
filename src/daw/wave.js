// Edison's edits — the wave editor in Fruity Möbius. Pure: every edit takes channels (Float32Array[]) and a selection in seconds and returns NEW channels;
// nothing is changed in place, so the screen can keep a history and Undo is exact. A selection of nothing (or a blip) means the whole recording.
export const MIN_SELECT = 0.005;       // under 5 ms is a click of the mouse, not a selection
export const MAX_FADE = 30;            // seconds, the engine's bound
export const EDITS = [
  { key: "reverse", label: "Reverse", what: "Plays the selection backwards." },
  { key: "fadein", label: "Fade in", what: "Rises from silence across the selection." },
  { key: "fadeout", label: "Fade out", what: "Falls to silence across the selection." },
  { key: "normalize", label: "Normalize", what: "Raises or lowers the selection so its loudest point reaches −1 dBFS." },
  { key: "silence", label: "Silence", what: "Replaces the selection with silence and keeps the length." },
  { key: "cut", label: "Cut out", what: "Removes the selection and closes the gap, so the recording gets shorter." },
  { key: "crop", label: "Keep only this", what: "Throws away everything outside the selection." },
  { key: "invert", label: "Flip polarity", what: "Turns every sample upside down. It sounds the same alone and changes how it adds with other tracks." },
];
export const GAIN_DB = 24;

export const frames = (channels) => (channels && channels[0] ? channels[0].length : 0);

/** A selection as sample indexes, clamped to the recording; too small a selection is the whole thing. */
export function range(channels, rate, sel) {
  const n = frames(channels);
  const a = Number(sel?.[0]), b = Number(sel?.[1]);
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b - a) < MIN_SELECT) return { from: 0, to: n, whole: true };
  const from = Math.max(0, Math.min(n, Math.round(Math.min(a, b) * rate)));
  const to = Math.max(0, Math.min(n, Math.round(Math.max(a, b) * rate)));
  return to - from < 1 ? { from: 0, to: n, whole: true } : { from, to, whole: false };
}

export function peakOf(channels, from = 0, to = frames(channels)) {
  let m = 0;
  for (const c of channels) for (let i = from; i < to; i++) { const v = Math.abs(c[i]); if (v > m) m = v; }
  return m;
}

const dup = (channels) => channels.map((c) => Float32Array.from(c));

export function applyEdit(channels, rate, kind, sel, opts = {}) {
  const { from, to } = range(channels, rate, sel);
  if (kind === "cut") return channels.map((c) => { const o = new Float32Array(c.length - (to - from)); o.set(c.subarray(0, from), 0); o.set(c.subarray(to), from); return o; });
  if (kind === "crop") return channels.map((c) => Float32Array.from(c.subarray(from, to)));
  const out = dup(channels);
  const len = to - from;
  for (const c of out) {
    if (kind === "reverse") { const part = Float32Array.from(c.subarray(from, to)).reverse(); c.set(part, from); }
    else if (kind === "silence") c.fill(0, from, to);
    else if (kind === "invert") for (let i = from; i < to; i++) c[i] = -c[i];
    else if (kind === "fadein") for (let i = 0; i < len; i++) c[from + i] *= len > 1 ? i / (len - 1) : 1;
    else if (kind === "fadeout") for (let i = 0; i < len; i++) c[from + i] *= len > 1 ? 1 - i / (len - 1) : 1;
  }
  if (kind === "normalize") {
    const p = peakOf(channels, from, to);
    if (p <= 1e-6) return out;                    // silence has nothing to raise
    const g = 10 ** (-1 / 20) / p;
    for (const c of out) for (let i = from; i < to; i++) c[i] = Math.max(-1, Math.min(1, c[i] * g));
  }
  if (kind === "gain") {
    const db = Math.max(-GAIN_DB, Math.min(GAIN_DB, Number(opts.db) || 0));
    const g = 10 ** (db / 20);
    for (const c of out) for (let i = from; i < to; i++) c[i] = Math.max(-1, Math.min(1, c[i] * g));
  }
  return out;
}

/** What an edit would do, in words, before it is pressed. */
export function describe(kind, channels, rate, sel, opts = {}) {
  const { from, to, whole } = range(channels, rate, sel);
  const secs = ((to - from) / rate).toFixed(2);
  const where = whole ? "the whole recording" : `${secs} s of it`;
  if (kind === "gain") return `${(Number(opts.db) || 0) >= 0 ? "+" : ""}${Math.round((Number(opts.db) || 0) * 10) / 10} dB on ${where}.`;
  const e = EDITS.find((x) => x.key === kind);
  if (!e) return "";
  if (kind === "cut") return `${e.what} ${secs} s comes out.`;
  return `${e.label} on ${where}. ${e.what}`;
}
