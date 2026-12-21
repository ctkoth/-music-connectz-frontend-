// Notation (Intuition's score editor, first slice): a MIDI part's notes drawn as written music. Read-only and on the device.
// It is a VIEW of the same notes the piano roll holds, so nothing here can change the part. Pure and tested.
//
// What it does, and does not do (the screen says the same): every note is rounded to the nearest sixteenth, one staff in 4/4, sharps only,
// no key signature, no triplets or tuplets, no beams, and horizontal spacing is by time rather than engraved. A note that crosses a bar line
// is cut at it and the pieces are tied. Rests fill the gaps.
const LETTERS = ["C", "C", "D", "D", "E", "F", "F", "G", "G", "A", "A", "B"];
const SHARP = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
const STEP = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
export const BEATS_PER_BAR = 4;
const SIXTEENTH = 0.25;

/** Diatonic step of a MIDI pitch counted from C-1 (C4 = 60 → 35), plus whether it takes a sharp. */
export function spell(midi) {
  const p = Math.round(midi), oct = Math.floor(p / 12) - 1, pc = ((p % 12) + 12) % 12;
  return { step: oct * 7 + STEP[LETTERS[pc]], sharp: !!SHARP[pc], name: `${LETTERS[pc]}${SHARP[pc] ? "#" : ""}${oct}` };
}

/** Treble for a part that lives at or above middle C, bass below it (by the median pitch); an empty part is treble. */
export function clefFor(notes) {
  const ps = (notes || []).filter((n) => Array.isArray(n) && Number.isFinite(n[0])).map((n) => n[0]).sort((a, b) => a - b);
  if (!ps.length) return "treble";
  return ps[Math.floor(ps.length / 2)] >= 60 ? "treble" : "bass";
}

// The step of each clef's bottom line: E4 in treble, G2 in bass.
const BOTTOM = { treble: spell(64).step, bass: spell(43).step };
/** Half-lines above the bottom staff line (0 = bottom line, 2 = second line, -1 = just under it). */
export const staffPos = (midi, clef) => spell(midi).step - BOTTOM[clef];

/** Note values we can write as one symbol, in beats. */
export const VALUES = [
  { beats: 4, name: "whole", open: true, stem: false, flags: 0, dots: 0 },
  { beats: 3, name: "dotted half", open: true, stem: true, flags: 0, dots: 1 },
  { beats: 2, name: "half", open: true, stem: true, flags: 0, dots: 0 },
  { beats: 1.5, name: "dotted quarter", open: false, stem: true, flags: 0, dots: 1 },
  { beats: 1, name: "quarter", open: false, stem: true, flags: 0, dots: 0 },
  { beats: 0.75, name: "dotted eighth", open: false, stem: true, flags: 1, dots: 1 },
  { beats: 0.5, name: "eighth", open: false, stem: true, flags: 1, dots: 0 },
  { beats: 0.25, name: "sixteenth", open: false, stem: true, flags: 2, dots: 0 },
];

/** A length in beats broken into writable values, largest first (0.25 grid, so it always ends exactly). */
export function splitLength(beats) {
  let left = Math.round(beats / SIXTEENTH) * SIXTEENTH;
  const out = [];
  while (left > 1e-9) {
    const v = VALUES.find((x) => x.beats <= left + 1e-9);
    out.push(v); left = Math.round((left - v.beats) / SIXTEENTH) * SIXTEENTH;
  }
  return out;
}

/** Notes → bars of events. An event is { at (beat in bar), value, pitches[], tiedFrom, tiedTo } or a rest { at, value, rest: true }.
 *  Notes sharing a start become one chord whose length is the shortest of them. Returns { clef, bars, bar count, skipped }. */
export function layout(notes, { maxBars = 64 } = {}) {
  const clef = clefFor(notes);
  const q = (notes || []).filter((n) => Array.isArray(n) && Number.isFinite(n[0]) && Number.isFinite(n[1]) && n[2] > 0)
    .map((n) => ({ p: Math.round(n[0]), s: Math.round(n[1] / SIXTEENTH) * SIXTEENTH, l: Math.max(SIXTEENTH, Math.round(n[2] / SIXTEENTH) * SIXTEENTH) }));
  if (!q.length) return { clef, bars: [], count: 0, skipped: 0 };
  const end = Math.max(...q.map((n) => n.s + n.l));
  const count = Math.min(maxBars, Math.max(1, Math.ceil(end / BEATS_PER_BAR - 1e-9)));
  const limit = count * BEATS_PER_BAR;
  const skipped = q.filter((n) => n.s >= limit).length;
  const groups = new Map();
  for (const n of q.filter((x) => x.s < limit)) {
    const g = groups.get(n.s) || { s: n.s, l: n.l, ps: [] };
    g.l = Math.min(g.l, n.l); if (!g.ps.includes(n.p)) g.ps.push(n.p); groups.set(n.s, g);
  }
  const chords = [...groups.values()].sort((a, b) => a.s - b.s);
  const bars = Array.from({ length: count }, () => []);
  let cursor = 0;
  const put = (at, beats, extra) => {            // writes one span, cut at bar lines, into the bars
    let t = at, left = beats, first = true;
    while (left > 1e-9) {
      const b = Math.floor(t / BEATS_PER_BAR + 1e-9);
      if (b >= count) return;
      const room = (b + 1) * BEATS_PER_BAR - t, take = Math.min(room, left);
      const vals = splitLength(take);
      let tt = t;
      vals.forEach((v, i) => {
        const lastPiece = i === vals.length - 1 && take >= left - 1e-9;
        const firstPiece = first && i === 0;
        bars[b].push({ at: tt - b * BEATS_PER_BAR, value: v, ...extra, ...(extra.rest ? {} : { tiedFrom: !firstPiece, tiedTo: !lastPiece }) });
        tt += v.beats;
      });
      t += take; left -= take; first = false;
    }
  };
  for (const c of chords) {
    if (c.s > cursor + 1e-9) put(cursor, c.s - cursor, { rest: true });
    const len = Math.min(c.l, (chords.find((x) => x.s > c.s)?.s ?? Infinity) - c.s, limit - c.s);   // a note ends where the next begins: one voice
    put(c.s, len, { pitches: c.ps.sort((a, b) => a - b) });
    cursor = c.s + len;
  }
  if (cursor < limit - 1e-9) put(cursor, limit - cursor, { rest: true });
  return { clef, bars, count, skipped };
}
