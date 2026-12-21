// Video scoring: a reference picture that follows the DAW's transport. Pure and tested; VideoPanel.jsx owns the <video>.
// The video never changes the song and is never exported with it: it is a picture to score to, kept on this device.
export const DRIFT = 0.25;                        // seconds the picture may stray from the playhead before it is pulled back
export const OFFSET_MAX = 600;                    // the song may start up to ten minutes before or after the picture

export const cleanOffset = (v) => { const n = Number(v); return Number.isFinite(n) ? Math.max(-OFFSET_MAX, Math.min(OFFSET_MAX, Math.round(n * 100) / 100)) : 0; };

/** Where the video should be for a playhead and an offset (positive offset: the picture starts later than the song).
 *  Null before the picture begins and after it ends, so the screen holds on its first or last frame instead of guessing. */
export function wantedTime(playhead, offset, duration) {
  const t = playhead - cleanOffset(offset);
  if (!(t >= 0)) return null;
  if (Number.isFinite(duration) && duration > 0 && t > duration) return null;
  return t;
}

/** What to do with the element right now: hold, seek to a time, or leave it be. */
export function syncAction({ playhead, offset, duration, current, playing }) {
  const want = wantedTime(playhead, offset, duration);
  if (want == null) return { pause: true, seek: playhead - cleanOffset(offset) < 0 ? 0 : null };
  const off = Math.abs((current ?? 0) - want);
  if (!playing) return off > 0.02 ? { seek: want, pause: true } : { pause: true };
  return off > DRIFT ? { seek: want, play: true } : { play: true };
}

/** A frame time as it reads on a ruler: 1:02.40. */
export const frameClock = (s) => { const x = Math.max(0, Number(s) || 0), m = Math.floor(x / 60); return `${m}:${(x - m * 60).toFixed(2).padStart(5, "0")}`; };
