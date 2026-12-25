// What a modulator can listen to: how loud a track is, and when something on it is struck. Worked out from the timeline (the clips, their
// fades and gains, their notes), not from what comes out of the speakers, so it is the same while the song plays, in a freeze and in the
// bounce, and a hit is known the moment it lands instead of a moment after. A muted track can still be listened to, which is how a kick
// nobody hears can pump a pad. Pure and tested; anything slow is worked out once for each recording and each take.
import { fadeShape } from "./fades.js";
import { hiddenSpans } from "./overlap.js";
import { dbToGain } from "./plugins.js";
import { playlistOf } from "./session.js";
import { beatAt } from "./tempoMap.js";
import { findTransients } from "./transients.js";

export const EAR_HOP = 0.005;
const QUIET = -48, FULL = -6;                     // dB: where listening starts, and where it is all the way

/** How loud a recording is, every EAR_HOP: the RMS of its loudest channel. */
export function loudnessOf(channels, rate) {
  const hop = EAR_HOP * rate, n = Math.ceil(channels[0].length / hop), out = new Float32Array(n);
  for (const c of channels) for (let f = 0; f < n; f++) {
    const a = Math.round(f * hop), z = Math.min(c.length, Math.round((f + 1) * hop));
    let s = 0;
    for (let i = a; i < z; i++) s += c[i] * c[i];
    out[f] = Math.max(out[f], Math.sqrt(s / Math.max(1, z - a)));
  }
  return out;
}

const covered = (spans, t) => !!spans?.some(([a, z]) => t >= a && t < z);

/** A take's loudness along the timeline, from its clips as they are set: their gain, fades, and what a clip on top hides. `of(src)` is a recording's own. */
export function lineLoudness(regions, overlap, of) {
  const live = regions.filter((r) => !r.mute && of(r.src)), hidden = hiddenSpans(regions, overlap);
  const out = new Float32Array(Math.ceil(live.reduce((m, r) => Math.max(m, r.at + r.out - r.in), 0) / EAR_HOP) + 1);
  for (const r of live) {
    const x = of(r.src), gain = dbToGain(r.gain || 0), len = r.out - r.in, curve = r.curve === "power" ? "power" : "linear";
    for (let f = Math.ceil(r.at / EAR_HOP - 1e-6); f * EAR_HOP < r.at + len; f++) {
      const t = f * EAR_HOP, pos = t - r.at;
      if (covered(hidden[r.id], t)) continue;
      let v = (x[Math.floor((r.in + pos) / EAR_HOP + 1e-6)] || 0) * gain;
      if (r.fadeIn > 0 && pos < r.fadeIn) v *= fadeShape(pos / r.fadeIn, curve);
      if (r.fadeOut > 0 && pos > len - r.fadeOut) v *= fadeShape((len - pos) / r.fadeOut, curve);
      if (v > out[f]) out[f] = v;
    }
  }
  return out;
}

/** That loudness the way a needle shows it: up in about `rise` seconds, down in about `fall`, 0 at −48 dB and under, 1 at −6 dB and over. */
export function needle(level, rise, fall) {
  const step = (secs) => 1 - Math.exp(-EAR_HOP / Math.max(0.001, secs)), up = step(rise), down = step(fall), out = new Float32Array(level.length);
  let y = 0;
  for (let i = 0; i < level.length; i++) {
    const x = level[i] > 0 ? Math.min(1, Math.max(0, (20 * Math.log10(level[i]) - QUIET) / (FULL - QUIET))) : 0;
    y += (x - y) * (x > y ? up : down);
    out[i] = y;
  }
  return out;
}

/** When something on a take is struck, in seconds on the timeline, in order: the notes of a clip made of notes, the hits found in a recording. */
export function lineHits(regions, overlap, of) {
  const hidden = hiddenSpans(regions, overlap), out = [];
  for (const r of regions) {
    if (r.mute) continue;
    const times = r.midi ? r.midi.notes.map((n) => (n[1] * 60) / r.midi.bpm) : of(r.src) || [];
    for (const x of times) { const t = r.at + x - r.in; if (x > r.in - 0.012 && x < r.out && !covered(hidden[r.id], t)) out.push(Math.max(r.at, t)); }
  }
  return out.sort((a, b) => a - b).filter((t, i, all) => !i || t - all[i - 1] > 0.004);
}

const sounds = new WeakMap(), takes = new WeakMap();
const once = (map, key, make) => { if (!map.has(key)) map.set(key, make()); return map.get(key); };
const channelsOf = (b) => Array.from({ length: b.numberOfChannels }, (_, c) => b.getChannelData(c));
const about = (buffer) => once(sounds, buffer, () => ({}));
const loudOf = (buffer) => (about(buffer).loud ||= loudnessOf(channelsOf(buffer), buffer.sampleRate));
const hitsOf = (buffer) => (about(buffer).hits ||= findTransients(channelsOf(buffer), buffer.sampleRate, { sensitivity: 0.5, minGap: 0.05 }));

/** The ears of a session. `bufferOf(src)` is a recording once it is decoded.
 *  -> (own) => { beat(t), level(src, t, rise, fall) 0..1, since(src, t) seconds or null }, where src "" is the effect's own track. */
export function earsOf(session, bufferOf) {
  const line = (id) => {
    const track = session.tracks.find((t) => t.id === id);
    if (!track) return null;
    const take = playlistOf(track), kept = once(takes, take, () => ({}));
    // A recording still loading is not remembered as silence.
    const have = take.regions.filter((r) => bufferOf(r.src)).length, mark = `${session.overlap}|${have}`;
    if (kept.mark !== mark) Object.assign(kept, { mark, loud: null, hits: null, needles: new Map() });
    return { take, kept };
  };
  const of = (get) => (src) => { const b = bufferOf(src); return b ? get(b) : null; };
  return (own) => ({
    beat: (t) => beatAt(session, t),
    level(src, t, rise, fall) {
      const l = line(src || own);
      if (!l) return 0;
      l.kept.loud ||= lineLoudness(l.take.regions, session.overlap, of(loudOf));
      const n = once(l.kept.needles, `${rise}|${fall}`, () => needle(l.kept.loud, rise, fall)), x = t / EAR_HOP, i = Math.floor(x);
      return i < 0 || i >= n.length ? 0 : n[i] + ((n[i + 1] ?? 0) - n[i]) * (x - i);
    },
    since(src, t) {
      const l = line(src || own);
      if (!l) return null;
      const hits = (l.kept.hits ||= lineHits(l.take.regions, session.overlap, of(hitsOf)));
      let a = 0, z = hits.length;
      while (a < z) { const m = (a + z) >> 1; if (hits[m] <= t + 1e-4) a = m + 1; else z = m; }
      return a ? Math.max(0, t - hits[a - 1]) : null;
    },
  });
}
