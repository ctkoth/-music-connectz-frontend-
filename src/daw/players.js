// Session Players — Intuition's bass and keys players (Logic's Session Players), following the chord track.
//
// The member picks a style and moves two dials, BUSY (how many notes) and HARD (how strongly), and the player plays the progression the Songwriter
// holds. Like the Smart Drummer it is deterministic: the same settings always give the same part, so what is heard is what is sent. Every note is a
// chord tone of the chord it sits under (or, for the walking bass, a one-semitone approach to the NEXT chord's root) — nothing is improvised outside the
// key. The theory here is pure and tested; the synth is the Songwriter's own (chords.js), so it only runs in a browser.
import { noteHz } from "./rack.js";
import { synthNote } from "./chords.js";

// For each style: [events always played, events added when busier, events added when busiest]. An event is [beat in the bar, role].
const R = (...e) => e;
export const BASS_STYLES = {
  root: { label: "Root notes", what: "the root, held and re-struck", tiers: [R([0, "root"]), R([2, "root"]), R([1, "root"], [3, "root"])] },
  eighths: { label: "Driving eighths", what: "eighth notes on the root, jumping an octave on the offbeats when busiest", tiers: [R([0, "root"], [1, "root"], [2, "root"], [3, "root"]), R([0.5, "root"], [2.5, "root"]), R([1.5, "oct"], [3.5, "oct"])] },
  walk: { label: "Walking", what: "root, fifth, third, then a step into the next chord", tiers: [R([0, "root"], [2, "fifth"]), R([1, "third"], [3, "approach"]), R([1.5, "fifth"])] },
  syncop: { label: "Syncopated", what: "the root pushed off the beat", tiers: [R([0, "root"], [2.5, "root"]), R([1.5, "fifth"], [3.5, "root"]), R([3, "fifth"])] },
};
export const KEYS_STYLES = {
  block: { label: "Held chords", what: "the chord held, struck again as it gets busier", tiers: [R([0, "chord"]), R([2, "chord"]), R([1, "chord"], [3, "chord"])] },
  comp: { label: "Comping", what: "short chord stabs around the beat", tiers: [R([0, "chord"], [1.5, "chord"], [2.5, "chord"]), R([3.5, "chord"]), R([0.5, "chord"])] },
  arp: { label: "Broken chords", what: "the chord's notes one at a time", tiers: [R([0, "arp0"], [1, "arp1"], [2, "arp2"], [3, "arp1"]), R([0.5, "arp1"], [1.5, "arp2"], [2.5, "arp1"], [3.5, "arp0"]), R([0.25, "arp2"], [1.25, "arp0"], [2.25, "arp2"], [3.25, "arp0"])] },
  ballad: { label: "Ballad", what: "a long held chord with a quiet lift", tiers: [R([0, "chord"]), R([2, "chord"]), R([3, "arp2"])] },
};
export const PLAYERS = {
  bass: { label: "Bass", styles: BASS_STYLES, default: "walk" },
  keys: { label: "Keys", styles: KEYS_STYLES, default: "comp" },
};
export const BUSY = [{ key: 0, label: "Simple" }, { key: 1, label: "Busy" }, { key: 2, label: "Busiest" }];
export const HARD = [{ key: 0, label: "Soft", vel: 0.55 }, { key: 1, label: "Medium", vel: 0.75 }, { key: 2, label: "Hard", vel: 0.95 }];

/** What the member picked, as settings the screen can use. */
export function cleanPlayer(raw, player = "bass") {
  const r = raw && typeof raw === "object" ? raw : {};
  const def = PLAYERS[player] || PLAYERS.bass;
  const lvl = (v, d) => (Number.isInteger(v) && v >= 0 && v <= 2 ? v : d);
  return { style: def.styles[r.style] ? r.style : def.default, busy: lvl(r.busy, 1), hard: lvl(r.hard, 1) };
}

/**
 * The notes one player plays over `chords`, `beatsPerChord` beats each, as { at (beats), len (beats), midi[], vel }. `chords` are chordAt() results.
 * The pattern is written for a bar of four beats; a chord of 2 beats plays the first half of it and one of 8 plays it twice.
 */
export function playNotes(player, chords, { style, busy = 1, hard = 1, beatsPerChord = 4 } = {}) {
  const def = PLAYERS[player]; if (!def || !chords.length) return [];
  const st = def.styles[style] || def.styles[def.default];
  const vel = (HARD[hard] || HARD[1]).vel;
  const events = st.tiers.slice(0, Math.max(0, Math.min(2, busy)) + 1).flat().sort((a, b) => a[0] - b[0]);
  const out = [];
  chords.forEach((c, n) => {
    const next = chords[(n + 1) % chords.length];
    for (let bar = 0; bar * 4 < beatsPerChord; bar++) {
      for (const [pos, role] of events) {
        const beat = bar * 4 + pos;
        if (beat >= beatsPerChord) continue;
        const note = player === "bass" ? bassMidi(c, next, role) : keysMidi(c, role);
        if (note == null) continue;
        out.push({ at: n * beatsPerChord + beat, midi: note, vel: pos % 1 === 0 && pos % 2 === 0 ? vel : vel * 0.82, role });
      }
    }
  });
  out.sort((a, b) => a.at - b.at);
  // A note lasts until the next one starts (a held chord), never longer than two beats, and a sixteenth-note part is cut short.
  const total = chords.length * beatsPerChord;
  return out.map((e, i) => {
    const nextAt = out.slice(i + 1).find((x) => x.at > e.at + 1e-9)?.at ?? total;
    return { at: e.at, len: Math.max(0.1, Math.min(nextAt - e.at, e.role.startsWith("arp") ? 0.9 : 2) * 0.92), midi: e.midi, vel: e.vel };
  });
}

function bassMidi(c, next, role) {
  const [r, t, f] = [c.notes[0], c.notes[1], c.notes[2]];
  const low = (m) => m - 12;                                        // an octave under the chord's own triad, where a bass sits
  switch (role) {
    case "root": return [low(r)];
    case "oct": return [low(r) + 12];
    case "third": return [low(t)];
    case "fifth": return [low(f)];
    case "approach": { const nr = low(next.notes[0]); return [nr + (nr >= low(r) ? -1 : 1)]; }   // a semitone toward the next root, from the side we are on
    default: return null;
  }
}
function keysMidi(c, role) {
  if (role === "chord") return c.notes.map((m) => m + 12);
  const i = Number(role.slice(3));
  return [c.notes[i] + 12];
}

/** Render the part, `times` through the progression, as one AudioBuffer exactly that long (so it loops and lines up bar for bar). Browser only. */
export async function renderPlayer(player, chords, { bpm, beatsPerChord = 4, times = 1, style, busy, hard, rate = 44100 }) {
  const beat = 60 / bpm;
  const per = chords.length * beatsPerChord;
  const notes = playNotes(player, chords, { style, busy, hard, beatsPerChord });
  const ctx = new OfflineAudioContext(2, Math.ceil(per * times * beat * rate), rate);
  const out = ctx.createGain(); out.gain.value = 0.8; out.connect(ctx.destination);
  for (let k = 0; k < times; k++) for (const e of notes) for (const m of e.midi) {
    synthNote(ctx, out, player === "bass"
      ? { hz: noteHz(m), type: "sawtooth", t: (k * per + e.at) * beat, dur: e.len * beat, peak: 0.28 * e.vel, attack: 0.01, release: 0.08, cutoff: 600 }
      : { hz: noteHz(m), type: "triangle", t: (k * per + e.at) * beat, dur: e.len * beat, peak: 0.1 * e.vel, attack: 0.006, release: Math.min(0.4, e.len * beat * 0.6) });
  }
  return ctx.startRendering();
}

/**
 * Render a played chord progression (events from strips.js, each { at, len, chord }) as keys, and a root bass under it when `bass` is on, as one AudioBuffer
 * `total` beats long. Each chord is played by the keys player for exactly its own length. Browser only.
 */
export async function renderEvents(events, { bpm, total, style, busy, hard, bass = false, rate = 44100 }) {
  const beat = 60 / bpm;
  const ctx = new OfflineAudioContext(2, Math.max(1, Math.ceil(total * beat * rate)), rate);
  const out = ctx.createGain(); out.gain.value = 0.8; out.connect(ctx.destination);
  for (const e of events) {
    for (const n of playNotes("keys", [e.chord], { style, busy, hard, beatsPerChord: e.len })) for (const m of n.midi)
      synthNote(ctx, out, { hz: noteHz(m), type: "triangle", t: (e.at + n.at) * beat, dur: n.len * beat, peak: 0.1 * n.vel, attack: 0.006, release: Math.min(0.4, n.len * beat * 0.6) });
    if (bass) for (const n of playNotes("bass", [e.chord], { style: "root", busy: 0, hard, beatsPerChord: e.len }))
      synthNote(ctx, out, { hz: noteHz(n.midi[0]), type: "sawtooth", t: (e.at + n.at) * beat, dur: n.len * beat, peak: 0.28 * n.vel, attack: 0.01, release: 0.08, cutoff: 600 });
  }
  return ctx.startRendering();
}
