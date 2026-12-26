// The studio anybody can try: a beat, a voice and a chain, as a real DAW session. Pure, so node can test it; PublicStudio.jsx plays it.
import { addSource, addTrack, newSession, recordInto, setSession, setTrack } from "./daw/session.js";
import { STARTERS, chainToInserts } from "./daw/tonePresets.js";
import { suggestMix } from "./mastering/multitrack.js";

export const TAKE_SECONDS = 14;
/** Whole bars of four, an even number, nearest to a take's length. */
export const takeBars = (bpm) => Math.max(2, 2 * Math.round(TAKE_SECONDS / (240 / bpm) / 2));
export const takeLength = (bpm) => (takeBars(bpm) * 240) / bpm;

// What a voice is tried through first. The StatZ ones are heard here and say whose they are.
export const TRY_CHAINS = ["rap_upfront", "clean_vocal", "warm_rnb", "radio_voice", "pro_lead_vocal", "pro_rap_vocal"].map((k) => STARTERS.find((s) => s.key === k)).filter(Boolean);
export const chainFor = (key) => { const s = TRY_CHAINS.find((x) => x.key === key); return s ? chainToInserts(s.chain()) : []; };

/** beat and voice: { id, duration, channels, rate, m } (`m` from measureTrack); beat null for a take with no beat under it. */
export function trySession({ beat, voice, bpm, name = "My first take", chain = "" }) {
  let s = setSession(newSession(name), { bpm });
  const vox = s.tracks[0].id;
  s = setTrack(s, vox, { name: "Lead vocal", inserts: chainFor(chain) });
  if (beat) s = addTrack(s, "Beat");
  const level = beat && voice ? suggestMix([{ role: "lead", m: voice.m }, { role: "beat", m: beat.m }]) : [];
  if (voice) { s = addSource(s, { ...voice, name: "Lead vocal" }); s = recordInto(s, vox, { src: voice.id, at: 0, name: "Lead vocal" }).session; }
  if (beat) {
    const id = s.tracks[1].id;
    s = addSource(s, { ...beat, name: "Beat" }); s = recordInto(s, id, { src: beat.id, at: 0, name: "Beat" }).session;
    // Whichever is too loud comes down, so the voice is never pushed up into clipping.
    const cut = Math.min(0, level[1]?.gainDb ?? 0), lift = Math.max(0, level[1]?.gainDb ?? 0);
    s = setTrack(s, id, { gain: Math.max(-24, cut) }); s = setTrack(s, vox, { gain: -Math.min(12, lift) });
  }
  return s;
}
export const withChain = (s, key) => setTrack(s, s.tracks[0].id, { inserts: chainFor(key) });
