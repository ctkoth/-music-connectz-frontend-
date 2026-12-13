// Witchcraft's Performance panel, the pure half: pads launch loops IN TIME. A press never starts a loop on the spot; it books the
// start (or stop) for the next boundary of the chosen grid, so everything lands on the beat. Nothing here touches audio or the
// clock: it is a list of booked events { pad, at, on } in beats, and answers about them. The panel plays them; the timeline gets them
// as clips. Pure and tested, so what the pads show, what is heard and what is put on the timeline are one list.

export const QUANTS = [
  { key: "bar", label: "Next bar", beats: 4 },
  { key: "half", label: "Next 2 beats", beats: 2 },
  { key: "beat", label: "Next beat", beats: 1 },
  { key: "now", label: "Right away", beats: 0 },
];
export const quantBeats = (key) => (QUANTS.find((q) => q.key === key) || QUANTS[0]).beats;

/** The next grid line at or after `beat` (a press exactly on a line takes that line). 0 = no grid. */
export function nextBoundary(beat, q) {
  if (!(q > 0)) return beat;
  return Math.ceil(beat / q - 1e-9) * q + 0;
}

/** Is `pad` playing at `beat`? The last booked event at or before it decides; none means stopped. */
export function playingAt(events, pad, beat) {
  let on = false;
  for (const e of events) if (e.pad === pad && e.at <= beat + 1e-9) on = e.on;
  return on;
}

/** stopped | queued (a start is booked) | playing | stopping (a stop is booked). */
export function padState(events, pad, beat) {
  const now = playingAt(events, pad, beat);
  const pending = events.some((e) => e.pad === pad && e.at > beat + 1e-9);
  if (now) return pending ? "stopping" : "playing";
  return pending ? "queued" : "stopped";
}

/**
 * One press on a pad. `family(pad)` names the pad's exclusive group (a drum loop replaces a drum loop; null = never exclusive).
 *   - a booked change not yet reached is CANCELLED by pressing again (an accidental press is undone, not doubled);
 *   - a playing pad books a stop on the grid;
 *   - a stopped pad books a start on the grid and stops any other playing pad of its family on the same line.
 * Returns a new list; the input is never changed.
 */
export function press(events, pad, beat, q, family = () => null) {
  const pendingHere = events.some((e) => e.pad === pad && e.at > beat + 1e-9);
  if (pendingHere) return events.filter((e) => !(e.pad === pad && e.at > beat + 1e-9));
  const at = nextBoundary(beat, q);
  if (playingAt(events, pad, beat)) return [...events, { pad, at, on: false }];
  const fam = family(pad);
  const out = [...events];
  if (fam != null) {
    const others = new Set(events.map((e) => e.pad));
    for (const p of others) if (p !== pad && family(p) === fam && playingAt(events, p, beat)) {
      // a pad whose own stop is already booked earlier needs nothing more
      if (!events.some((e) => e.pad === p && e.at > beat + 1e-9)) out.push({ pad: p, at, on: false });
    }
  }
  out.push({ pad, at, on: true });
  return out;
}

/**
 * A scene (Bitwig's row of the launcher): launch every pad in `pads` that is not already playing or booked, all on the same line.
 * Each pad goes through press(), so a pad replaces whatever else is playing in its own group (its column, in the launcher). A pad that is
 * already playing is left to play; a scene never stops anything by being pressed again (Stop all does that).
 */
export function launchScene(events, pads, beat, q, family = () => null) {
  let out = events;
  for (const p of pads) if (padState(out, p, beat) === "stopped") out = press(out, p, beat, q, family);
  return out;
}

/** Book a stop for everything playing, and cancel everything booked but not yet reached. */
export function stopAll(events, beat, q) {
  const at = nextBoundary(beat, q);
  const kept = events.filter((e) => e.at <= beat + 1e-9);
  const pads = new Set(kept.map((e) => e.pad));
  const out = [...kept];
  for (const p of pads) if (playingAt(kept, p, beat)) out.push({ pad: p, at, on: false });
  return out;
}

/**
 * The performance between `from` and `to` (beats) as clips: one per unbroken stretch a pad played, clipped to the window and
 * measured from `from`. A pad already playing when the window opens starts at 0; one still playing at the end is cut there.
 * Stretches shorter than a sixteenth of a beat are noise and are left out.
 */
export function clipsBetween(events, from, to) {
  const clips = [];
  const pads = [...new Set(events.map((e) => e.pad))].sort((a, b) => a - b);
  for (const p of pads) {
    const mine = events.filter((e) => e.pad === p).sort((a, b) => a.at - b.at);
    let open = playingAt(events, p, from) ? from : null;
    for (const e of mine) {
      if (e.at <= from + 1e-9) continue;
      if (e.at >= to - 1e-9) break;
      if (e.on && open == null) open = e.at;
      else if (!e.on && open != null) { clips.push({ pad: p, start: open - from, end: e.at - from }); open = null; }
    }
    if (open != null) clips.push({ pad: p, start: open - from, end: to - from });
  }
  return clips.filter((c) => c.end - c.start >= 1 / 16).sort((a, b) => a.start - b.start || a.pad - b.pad);
}

/** "Bar 3 · beat 2" for a beat count from the start (1-based, as a musician reads it). */
export function barBeat(beat, perBar = 4) {
  const b = Math.max(0, Math.floor(beat + 1e-9));
  return `Bar ${Math.floor(b / perBar) + 1} · beat ${(b % perBar) + 1}`;
}

/** Samples of one channel list tiled to `length` frames: a loop laid end to end. Returns new arrays. */
export function tileChannels(channels, length) {
  return channels.map((ch) => {
    const out = new Float32Array(length);
    if (!ch.length) return out;
    for (let i = 0; i < length; i++) out[i] = ch[i % ch.length];
    return out;
  });
}
