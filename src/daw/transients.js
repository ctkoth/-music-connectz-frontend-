// Finding where the hits are in a recording, for Tab to Transient and Separate at Transients — and parsing a typed
// position for Spot. Pure (Float32Arrays and numbers in, numbers out) so it runs under node.
//
// The detector is the plain, reliable kind: short-frame loudness in dB, the RISE from one frame to the next, and a peak in
// that rise that stands out from its own neighbourhood. It finds drum hits, plucks, consonants and the start of a note;
// it does not pretend to find the beat of a pad. `sensitivity` 0..1 trades missed hits for extra ones.

const FRAME = 512;      // ~11 ms at 44.1 kHz
const DB_FLOOR = -90;

function frameDb(channels, from, to) {
  let sum = 0, n = 0;
  for (const c of channels) for (let i = from; i < to; i++) { const v = c[i]; sum += v * v; n++; }
  const rms = Math.sqrt(sum / Math.max(1, n));
  return rms > 0 ? Math.max(DB_FLOOR, 20 * Math.log10(rms)) : DB_FLOOR;
}

/** Transient times in seconds from the start of `channels` (an array of Float32Array). */
export function findTransients(channels, rate, { sensitivity = 0.5, minGap = 0.06 } = {}) {
  const len = channels[0]?.length || 0;
  const frames = Math.floor(len / FRAME);
  if (frames < 4) return [];
  const db = new Float32Array(frames);
  for (let f = 0; f < frames; f++) db[f] = frameDb(channels, f * FRAME, (f + 1) * FRAME);
  const rise = new Float32Array(frames);
  for (let f = 1; f < frames; f++) rise[f] = Math.max(0, db[f] - db[f - 1]);
  // A hit has to rise by a real amount (not 1 dB of wobble) AND stand out from the rises around it.
  const need = 12 - 8 * Math.max(0, Math.min(1, sensitivity));          // 12 dB at the least sensitive, 4 dB at the most
  const win = Math.max(4, Math.round(0.4 * rate / FRAME));
  const out = [];
  let last = -Infinity;
  for (let f = 1; f < frames; f++) {
    if (rise[f] < need || db[f] < -60) continue;
    let top = true;
    for (let k = Math.max(1, f - 2); k <= Math.min(frames - 1, f + 2); k++) if (rise[k] > rise[f]) { top = false; break; }
    if (!top) continue;
    let local = 0, n = 0;
    for (let k = Math.max(1, f - win); k <= Math.min(frames - 1, f + win); k++) { local += rise[k]; n++; }
    if (rise[f] < 1.5 * (local / Math.max(1, n))) continue;
    // The hit starts where the loudness first started climbing, not at the loudest frame.
    let start = f;
    while (start > 1 && rise[start - 1] > 0.25 * rise[f]) start--;
    const t = (start * FRAME) / rate;
    if (t - last < minGap) continue;
    out.push(Math.round(t * 1000) / 1000);
    last = t;
  }
  return out;
}

/** A clip's transients on the timeline: source times inside its in..out, moved to where the clip plays. */
export function transientsInRegion(times, region) {
  const eps = 0.01;
  return times.filter((t) => t > region.in + eps && t < region.out - eps).map((t) => Math.round((region.at + (t - region.in)) * 1000) / 1000);
}

/** The next mark after `now` (dir +1) or before it (dir -1); null when there is none. */
export function nextMark(marks, now, dir) {
  const eps = 0.005;
  const sorted = [...marks].sort((a, b) => a - b);
  return dir > 0 ? (sorted.find((t) => t > now + eps) ?? null) : ([...sorted].reverse().find((t) => t < now - eps) ?? null);
}

/** A typed position, in seconds, or null if it is not one. Understood: "12.5" (seconds), "1:23.4" (m:ss), and
 *  "3|2" / "3|2|480" (bar | beat | tick, bars and beats from 1, 960 ticks to a beat) at the project's tempo and meter. */
// `toTime(bar, beats)` and `meterOf(bar)` read bars|beats through the session's tempo map (tempoMap.js), so a spot after a tempo or
// meter change lands where the counter says; without them it is the one tempo and meter given.
export function parseSpot(text, { bpm = 120, meter = 4, toTime = null, meterOf = null } = {}) {
  const raw = String(text ?? "").trim().replace(",", ".");
  if (!raw) return null;
  if (raw.includes("|")) {
    const [bar, beat = "1", tick = "0"] = raw.split("|").map((x) => x.trim());
    const b = Number(bar), q = Number(beat), k = Number(tick);
    const m = meterOf ? meterOf(Math.floor(b)) : meter;
    if (![b, q, k].every(Number.isFinite) || b < 1 || q < 1 || q > m + 0.999 || k < 0) return null;
    if (toTime) return Math.round(toTime(Math.floor(b), (b - Math.floor(b)) * m + (q - 1) + k / 960) * 1000) / 1000;
    return Math.round((((b - 1) * meter + (q - 1) + k / 960) * 60 / bpm) * 1000) / 1000;
  }
  if (raw.includes(":")) {
    const [m, sec] = raw.split(":");
    const mm = Number(m), ss = Number(sec);
    if (!Number.isFinite(mm) || !Number.isFinite(ss) || mm < 0 || ss < 0 || ss >= 60) return null;
    return Math.round((mm * 60 + ss) * 1000) / 1000;
  }
  const v = Number(raw);
  return Number.isFinite(v) && v >= 0 ? Math.round(v * 1000) / 1000 : null;
}
