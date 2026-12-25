// BreathZ's sounds, so a breath can be followed with the eyes closed: a soft tone that climbs for as long as you breathe in, falls for as long as
// you let it out, and holds still while you hold. Booked on the audio clock for the whole session at the start, so a phone that slows the page down
// can't make one late. `cuesFor` is pure and tested.
export const LOW = 196, HIGH = 293.66;           // G3 to D4: under a voice, over a phone's small speaker

/** Every sound of a session, seconds from its start: { at, secs, from, to, phase }. A quiet tick marks each second of a hold. */
export function cuesFor(plan) {
  let at = 0, pitch = LOW;
  return plan.map((s) => { const to = s.phase === "in" ? HIGH : s.phase === "out" ? LOW : pitch, cue = { at, secs: s.seconds, from: pitch, to, phase: s.phase }; at += s.seconds; pitch = to; return cue; });
}
/** What each step feels like in the hand: one long buzz to breathe in, two short ones to let go, one short one to hold. */
export const BUZZ = { in: [180], out: [60, 80, 60], hold: [50] };

/** Play a plan's sounds from now. -> stop() */
export function playCues(plan) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return () => {};
  const ctx = new AC(), out = ctx.createGain(), t0 = ctx.currentTime + 0.05;
  ctx.resume?.(); out.gain.value = 0.5; out.connect(ctx.destination);
  for (const c of cuesFor(plan)) {
    const a = t0 + c.at, z = a + c.secs, o = ctx.createOscillator(), g = ctx.createGain(), loud = c.phase === "hold" ? 0.035 : 0.16, edge = Math.min(0.25, c.secs / 4);
    o.type = "sine"; o.frequency.setValueAtTime(c.from, a); o.frequency.exponentialRampToValueAtTime(c.to, z);
    g.gain.setValueAtTime(0.0001, a); g.gain.linearRampToValueAtTime(loud, a + edge); g.gain.setValueAtTime(loud, z - edge); g.gain.linearRampToValueAtTime(0.0001, z);
    o.connect(g).connect(out); o.start(a); o.stop(z + 0.02);
  }
  return () => { try { out.gain.setTargetAtTime(0, ctx.currentTime, 0.03); } catch { /* closed */ } setTimeout(() => ctx.close().catch(() => {}), 200); };
}
