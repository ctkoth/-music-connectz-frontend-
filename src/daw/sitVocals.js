// Sit the vocals: one pass over every track, with the lead vocal in charge. Pure arithmetic on what this device measured; node runs it.
//
// In order: every part's loudness is set against the lead by what it is (ROLES, the same table as TrackZ's "Suggest a balance"); rumble under
// voices and instruments is cut; a lead whose lines differ a lot in level is evened out; what still covers the voice where words are heard
// is dipped there; and the whole mix lands with room for mastering. It is a starting point by measurement, not a verdict on taste.
import { bandSpectrum } from "../mastering/meter.js";
import { ROLES, measureTrack, suggestMix } from "../mastering/multitrack.js";
import { HP_BY_ROLE } from "../mastering/strip.js";
import { envelope, HEADROOM_TARGET } from "./mixcheck.js";
import { GAIN_DB } from "./session.js";

export const MINE = "sit-";                    // the effects this puts on a track, so running it again replaces them instead of stacking
export const WORDS = [1000, 1250, 1600, 2000, 2500, 3150, 4000];      // where consonants are heard
export const CLEAR_DB = 3;                     // the lead over everything else there, while it is singing
export const DIP_MAX = 5, DIP_HZ = 2200, DIP_Q = 0.7;
export const UNEVEN_DB = 10;                   // loud lines against quiet ones, past which the lead is evened out
const SINGING = -26;                           // a block counts as sung within this of the lead's loudest

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), r1 = (v) => Math.round(v * 10) / 10;
const pct = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
const signed = (v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(r1(v)).toFixed(1)} dB`;
const ins = (id, type, rest) => ({ id: `${MINE}${id}`, type, on: true, params: {}, ...rest });

/** Only the stretches where `on` is true, joined up. Blocks are 50 ms (mixcheck's envelope). */
function during(channels, rate, on) {
  const step = Math.max(1, Math.round(rate * 0.05)), n = on.filter(Boolean).length * step;
  return channels.map((c) => { const out = new Float32Array(n); let w = 0; on.forEach((x, i) => { if (x) { out.set(c.subarray(i * step, Math.min(c.length, (i + 1) * step)), w); w += step; } }); return out; });
}
const wordsPower = (channels, rate) => bandSpectrum(channels, rate).filter((b) => WORDS.some((f) => Math.abs(b.f - f) / f < 0.03) && b.db != null).reduce((a, b) => a + 10 ** (b.db / 10), 0);

/**
 * rows: [{ id, name, role, pan, follows, squeezed, channels, rate }] — each track measured alone at unity. `follows`: its volume line plays, so its
 * fader does nothing. `squeezed`: it has a compressor of the member's already.
 * -> { moves: [{ id, name, gain, pan, inserts, why }], left: [sentence], lead, clear: { was, now } | null }, or null with no lead vocal.
 */
export function sitVocals(rows) {
  const all = rows.map((t) => ({ ...t, m: measureTrack(t.channels, t.rate) }));
  const live = all.filter((t) => Number.isFinite(t.m.lufs));
  const leads = live.filter((t) => t.role === "lead");
  if (!leads.length) return null;
  const left = all.filter((t) => !live.includes(t)).map((t) => `${t.name} is silent, so it was left alone.`);
  const role = (t) => ROLES[t.role] || ROLES.other;
  const pans = new Map(suggestMix(live).map((s, i) => [live[i].id, s.pan]));
  const out = new Map(live.map((t) => [t.id, { id: t.id, name: t.name, raw: role(t).level - t.m.lufs, pan: t.pan || 0, inserts: [], why: [] }]));

  // Which moments are sung, by any lead.
  const envs = leads.map((t) => envelope(t.channels, t.rate)), n = Math.max(...envs.map((e) => e.length));
  const sung = Array.from({ length: n }, (_, i) => envs.some((e) => (e[i] ?? -120) > SINGING));

  // The lead's own evenness, over the moments it sings.
  leads.forEach((t, k) => {
    const lines = envs[k].filter((d) => d > SINGING).sort((a, b) => a - b), spread = lines.length ? pct(lines, 0.9) - pct(lines, 0.2) : 0;
    if (spread <= UNEVEN_DB || t.squeezed) return;
    const top = t.channels.reduce((m, c) => { const step = Math.round(t.rate * 0.05); let best = m; for (let i = 0; i + step <= c.length; i += step) { let s = 0; for (let j = 0; j < step; j++) s += c[i + j] ** 2; best = Math.max(best, s / step); } return best; }, 1e-12);
    const topDb = 10 * Math.log10(top), threshold = clamp(Math.round(topDb + pct(lines, 0.45)), -60, -6), ratio = 3;
    const cut = lines.reduce((a, d) => a + Math.max(0, topDb + d - threshold) * (1 - 1 / ratio), 0) / lines.length;
    out.get(t.id).inserts.push(ins("comp", "comp", { params: { threshold, ratio, attack: 8, release: 140, knee: 8, makeup: r1(clamp(cut, 0, 12)) } }));
    out.get(t.id).why.push(`Its loud and quiet lines were ${Math.round(spread)} dB apart, so a gentle compressor evens them out and no word drops away.`);
  });

  // Is the lead clear of everything else where words are heard, while it sings, at the levels above?
  const power = new Map(live.map((t) => [t.id, wordsPower(during(t.channels, t.rate, sung.slice(0, Math.floor(t.channels[0].length / Math.round(t.rate * 0.05)))), t.rate) * 10 ** (out.get(t.id).raw / 10)]));
  const sum = (list) => list.reduce((a, t) => a + power.get(t.id), 0), others = live.filter((t) => t.role !== "lead");
  const voice = sum(leads), rest = sum(others);
  let clear = null;
  if (voice > 0 && rest > 0) {
    const was = 10 * Math.log10(voice / rest), dip = r1(clamp(CLEAR_DB - was, 0, DIP_MAX));
    clear = { was: r1(was), now: r1(was) };
    if (dip >= 1) {
      // The parts that are really in the way, not every part, and never the bass.
      const over = others.filter((t) => t.role !== "bass" && power.get(t.id) > rest * 0.12);
      over.forEach((t) => { const o = out.get(t.id); o.dip = dip; o.why.push(`A wide ${dip.toFixed(1)} dB dip around ${DIP_HZ / 1000} kHz, where it covered the words.`); });
      const after = others.reduce((a, t) => a + power.get(t.id) * (over.includes(t) ? 10 ** (-dip * 0.85 / 10) : 1), 0);
      clear.now = r1(10 * Math.log10(voice / after));
    }
  }

  // One EQ a track for the low cut and the dip together.
  for (const t of live) {
    const o = out.get(t.id), hp = HP_BY_ROLE[t.role], bands = [];
    if (hp) { bands.push({ type: "highpass", f: hp.hz, gain: 0, q: 0.71, slope: 12 }); o.why.push(`Cut below ${hp.hz} Hz: ${hp.why}.`); }
    if (o.dip) bands.push({ type: "peaking", f: DIP_HZ, gain: -o.dip, q: DIP_Q });
    if (bands.length) o.inserts.unshift(ins("eq", "eq", { bands }));
    // Only a part still in the middle is moved out of the lead's way. A pan the member set is theirs.
    const p = pans.get(t.id) || 0;
    if (!o.pan && p) { o.pan = p; o.why.push(`Moved ${Math.round(Math.abs(p) * 100)}% ${p < 0 ? "left" : "right"}, so the middle belongs to the voice.`); }
  }

  // The faders: the balance above, moved together until the mix peaks with room for mastering.
  const moving = live.filter((t) => !t.follows), len = Math.max(...live.map((t) => t.channels[0].length));
  let peak = 0;
  const g = live.map((t) => 10 ** (out.get(t.id).raw / 20));
  for (let c = 0; c < 2; c++) for (let i = 0; i < len; i++) { let v = 0; for (let k = 0; k < live.length; k++) v += ((live[k].channels[c] || live[k].channels[0])[i] || 0) * g[k]; peak = Math.max(peak, Math.abs(v)); }
  const shift = HEADROOM_TARGET - 20 * Math.log10(Math.max(peak, 1e-9)), ref = leads[0];
  for (const t of live) {
    const o = out.get(t.id), want = o.raw + shift;
    o.gain = r1(clamp(want, GAIN_DB.min, GAIN_DB.max)); delete o.raw; delete o.dip;
    const lvl = role(t).level;
    o.why.unshift(t.follows ? "Its level follows the volume line you drew, so that was left alone."
      : `Fader ${signed(o.gain)}: ${t === ref ? "the voice everything else is set against" : t.role === "lead" ? `as loud as ${ref.name}` : `${Math.abs(lvl)} dB under the voice`}.${Math.abs(want - o.gain) > 0.5 ? ` It needed ${signed(want)}, which is past the end of the fader.` : ""}`);
    if (t.follows) o.gain = null;
  }
  return { moves: [...out.values()], left, lead: ref.name, clear, moved: moving.length };
}

/** A track with this pass's moves on it. Effects from an earlier pass go; the member's own stay, after them. */
export function withMove(track, m) {
  return { ...(m.gain === null ? {} : { gain: m.gain }), pan: m.pan, inserts: [...m.inserts, ...(track.inserts || []).filter((x) => !String(x.id).startsWith(MINE))] };
}
/** A track as it was before any pass, for measuring it again. */
export const withoutMine = (track) => ({ ...track, inserts: (track.inserts || []).filter((x) => !String(x.id).startsWith(MINE)) });
