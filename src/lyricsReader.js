// Reading lyrics while recording: the pure part. Lyrics here are a COPY of a note (or pasted words) with, once the member has tapped
// them in, the second each line is sung. The note itself is never changed from a recording screen.
import { headerOf } from "./lyricStyle.js";

export const TEXT_MAX = 20000;          // the page's bound, not a plan's
export const SIZES = [16, 18, 20, 24, 28, 32, 38, 44];
export const PACES = [6, 9, 12, 16, 20, 26, 34, 44];     // steady scroll: lines a minute

/** -> [{ text, head, sung }]: `sung` lines are the ones that get a time; section names and gaps don't. */
export const readLines = (text) => String(text || "").replace(/\r\n?/g, "\n").split("\n").map((t) => {
  const line = t.trim(), head = !!line && !!headerOf(line) || /^\[[^\]]{1,40}\]$/.test(line);
  return { text: line, head, sung: !!line && !head };
});

/** What a session (or this device) kept, made safe. Null when there is nothing to read. */
export function cleanLyrics(raw) {
  if (!raw || typeof raw !== "object" || typeof raw.text !== "string" || !raw.text.trim()) return null;
  const text = raw.text.slice(0, TEXT_MAX), n = readLines(text).length;
  const times = Array.isArray(raw.times) ? raw.times.slice(0, n).map((t) => (typeof t === "number" && Number.isFinite(t) && t >= 0 ? Math.round(t * 100) / 100 : null)) : [];
  return { wid: String(raw.wid || "").slice(0, 80), name: String(raw.name || "").slice(0, 120), text, ...(times.some((t) => t !== null) ? { times } : {}) };
}

/** The note was edited since: lines that are still there, in order, keep the time they had. */
export function withText(kept, text, name = kept.name) {
  const was = readLines(kept.text), old = kept.times || [], times = [];
  let from = 0;
  readLines(text).forEach((l, i) => {
    const at = l.sung ? was.findIndex((w, j) => j >= from && w.text === l.text) : -1;
    times[i] = at < 0 ? null : old[at] ?? null;
    if (at >= 0) from = at + 1;
  });
  return cleanLyrics({ ...kept, name, text, times });
}

/** The line being sung `now`, or -1 before the first one (and when nothing is timed). */
export function lineAt(times, now) {
  let best = -1;
  (times || []).forEach((t, i) => { if (typeof t === "number" && t <= now + 0.05 && (best < 0 || t >= times[best])) best = i; });
  return best;
}

/** Tapping lines in: the next line to time after `i` (or the first, from -1), or -1 when they are all done. */
export const nextSung = (lines, i) => lines.findIndex((l, j) => j > i && l.sung);

/** Line `i` starts at `now`. Anything after it is out of date and waits to be tapped again. */
export const tapIn = (times, i, now) => { const out = (times || []).slice(0, i); while (out.length < i) out.push(null); out[i] = Math.max(0, now); return out; };
