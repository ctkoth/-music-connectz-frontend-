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

// ---- Follow actions (Bitwig's clip follow actions) ------------------------------------------------------------------------------
// A pad can carry a rule: after N bars, STOP, play the NEXT pad in its column, or a RANDOM other pad in its column. A rule books ordinary events
// into the same list, so what the pads show, what is heard and what is placed on the timeline are still one list. Rules are booked a couple of bars
// ahead as the clock runs (an endless chain cannot be precomputed). "Random" is seeded by the pad and the bar it starts on, so a recorded performance
// replays the same way. Pressing a playing pad cancels a booked follow, as pressing cancels any booked change.
export const FOLLOW_BARS = [1, 2, 4, 8];
export const FOLLOW_ACTIONS = [["stop", "Stop"], ["next", "Play the next in the column"], ["random", "Play a random one in the column"]];
export const FOLLOW_LOOKAHEAD_BARS = 2;
export const BEATS_PER_BAR = 4;

/** "next:4" → { action: "next", bars: 4 }; anything else is no rule. */
export function parseFollow(v) {
  const [a, b] = String(v || "").split(":"), bars = Number(b);
  return FOLLOW_ACTIONS.some(([k]) => k === a) && FOLLOW_BARS.includes(bars) ? { action: a, bars } : null;
}
export const followValue = (r) => (r ? `${r.action}:${r.bars}` : "");

const seeded = (pad, bar) => { let x = ((pad + 1) * 2654435761 + (bar + 1) * 40503) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };

/** The pad a follow action plays: the next one down the same column (wrapping), or a seeded random other; null when none in the column has a sound. */
export function followTarget(pad, action, cols, count, has, startBeat = 0) {
  const col = pad % cols, mates = [];
  for (let p = col; p < count; p += cols) if (p === pad || has(p)) mates.push(p);
  const others = mates.filter((p) => p !== pad);
  if (!others.length) return null;
  if (action === "random") return others[Math.floor(seeded(pad, Math.floor(startBeat / BEATS_PER_BAR)) * others.length)];
  const i = mates.indexOf(pad);
  return mates[(i + 1) % mates.length];
}

/** Book the follow actions that fall inside the lookahead. `rules`: pad → { action, bars }. Returns the SAME array when there is nothing to book. */
export function followUp(events, beat, rules, { cols = 4, count = 12, has = () => true, lookBars = FOLLOW_LOOKAHEAD_BARS } = {}) {
  let out = events, changed = false;
  for (let guard = 0; guard < 64; guard++) {          // a chain can book several steps in one look; the guard only stops a bad rule from spinning
    let booked = false;
    const pads = [...new Set(out.map((e) => e.pad))];
    for (const p of pads) {
      const rule = rules?.[p]; if (!rule) continue;
      const mine = out.filter((e) => e.pad === p).sort((a, b) => a.at - b.at);
      const last = mine[mine.length - 1];
      if (!last?.on) continue;                          // stopped, or a stop is already booked: nothing follows
      const end = last.at + rule.bars * BEATS_PER_BAR;
      if (end > beat + lookBars * BEATS_PER_BAR + 1e-9) continue;
      const add = [{ pad: p, at: end, on: false }];
      if (rule.action !== "stop") {
        const t = followTarget(p, rule.action, cols, count, has, last.at);
        if (t != null && !playingAt(out, t, end - 1e-6) && !out.some((e) => e.pad === t && e.at >= end - 1e-9)) add.push({ pad: t, at: end, on: true });
      }
      out = [...out, ...add]; booked = changed = true;
    }
    if (!booked) break;
  }
  return changed ? out : events;
}
