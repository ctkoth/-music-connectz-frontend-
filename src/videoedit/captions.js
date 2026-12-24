// VideoZ's captions: words with a start and an end, over the whole video. Pure, so it runs and is tested under plain node.
//
// They are NOT clips. A project holds 80 clips and a three-minute song can have more lines than that, so captions are their
// own list on the project (`captions`), and a project with none carries no key at all. They are timed against the VIDEO, not
// against a clip, so moving a clip does not move them; the screen says so and `shiftCaptions` is the answer to it.
//
// Files are SRT and VTT, both ways. Whatever a file holds is read as plain text: tags and styling are dropped, and a part
// that cannot be read is counted and said, never dropped quietly.
export const MAX_CUES = 1000;            // the page's own bound, not a plan's number
export const CUE_TEXT_MAX = 200;
export const CUE_MIN = 0.1;
export const CUE_DEFAULT = 2;
export const LAST_LINE = 4;              // how long the last tapped line stays when nothing ends it
export const FILE_MAX = 2 * 1024 * 1024;
export const SIZES = { small: { label: "Small", k: 0.045 }, medium: { label: "Medium", k: 0.06 }, large: { label: "Large", k: 0.08 } };
export const SPOTS = { top: "Top", middle: "Middle", bottom: "Bottom" };
export const LOOKS = { shadow: "Shadow", box: "Dark box" };
const STYLE = { on: true, size: "medium", at: "bottom", look: "shadow", color: "#ffffff" };

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const ms = (v) => Math.round(Number(v) * 1000) / 1000;
let seq = 0;
const cueId = () => `q${Date.now().toString(36)}${(seq++).toString(36)}`;

/** Up to three lines, each trimmed, blanks gone, cut at the limit. */
export function cleanText(v) {
  return String(v ?? "").replace(/\r\n?/g, "\n").split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, 3).join("\n").slice(0, CUE_TEXT_MAX).trim();
}

export function cleanCue(c) {
  const start = ms(c?.start), end = ms(c?.end), text = cleanText(c?.text);
  if (!text || !Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start) return null;
  return { id: c.id || cueId(), start, end: Math.max(end, ms(start + CUE_MIN)), text };
}

/** The captions with every field in range, in time order; null when there are none. */
export function cleanCaptions(c) {
  const cues = (Array.isArray(c?.cues) ? c.cues : []).map(cleanCue).filter(Boolean).sort((a, b) => a.start - b.start || a.end - b.end).slice(0, MAX_CUES);
  if (!cues.length) return null;
  return {
    on: c.on !== false,
    size: has(SIZES, c.size) ? c.size : STYLE.size,
    at: has(SPOTS, c.at) ? c.at : STYLE.at,
    look: has(LOOKS, c.look) ? c.look : STYLE.look,
    color: /^#[0-9a-f]{6}$/i.test(c.color || "") ? c.color : STYLE.color,
    cues,
  };
}

export const cuesOf = (p) => p?.captions?.cues || [];

/** Set the captions' cues or their look. None left takes the key away. */
export function setCaptions(p, patch) {
  const next = cleanCaptions({ ...STYLE, ...(p.captions || {}), ...patch });
  const { captions: _gone, ...rest } = p;
  return next ? { ...rest, captions: next } : rest;
}

/** The caption on screen at `t`: where two overlap, the one that started later. */
export function captionAt(p, t) {
  const c = p?.captions;
  if (!c?.on) return null;
  let hit = null;
  for (const q of c.cues) {
    if (q.start > t) break;
    if (t < q.end) hit = q;
  }
  return hit;
}

// ---- editing ----

/** A caption at the playhead: two seconds, or up to the next one if that comes sooner. The new cue's id comes back. */
export function addCueAt(p, t, text = "New caption") {
  const list = cuesOf(p);
  if (list.length >= MAX_CUES) return { project: p, id: null };
  const start = ms(Math.max(0, t));
  const next = list.find((q) => q.start > start + CUE_MIN);
  const cue = cleanCue({ start, end: Math.min(start + CUE_DEFAULT, next ? next.start : Infinity), text });
  return { project: setCaptions(p, { cues: [...list, cue] }), id: cue.id };
}

/** Why this change can't be kept, or "". */
export function cueProblem(q) {
  if (!cleanText(q.text)) return "A caption needs some words. Delete it if you don't want it.";
  if (!Number.isFinite(q.start) || !Number.isFinite(q.end) || q.start < 0) return "Write the time as 1:02.5 or as seconds.";
  if (q.end <= q.start) return "A caption has to end after it starts.";
  return "";
}

export function updateCue(p, id, patch) {
  const cur = cuesOf(p).find((q) => q.id === id);
  if (!cur) return p;
  const next = { ...cur, ...patch };
  if (cueProblem(next)) return p;
  return setCaptions(p, { cues: cuesOf(p).map((q) => (q.id === id ? next : q)) });
}

export const removeCue = (p, id) => setCaptions(p, { cues: cuesOf(p).filter((q) => q.id !== id) });

/** Every caption earlier or later by `by` seconds. Never before 0:00: the whole set stops there, so their spacing is kept. */
export function shiftCaptions(p, by) {
  const list = cuesOf(p);
  if (!list.length || !Number.isFinite(by)) return p;
  const d = Math.max(by, -list[0].start);
  if (!d) return p;
  return setCaptions(p, { cues: list.map((q) => ({ ...q, start: q.start + d, end: q.end + d })) });
}

/** How many captions start at or after the video's end, where nobody will see them. */
export const cuesPastEnd = (p, length) => cuesOf(p).filter((q) => q.start >= length).length;

// ---- time, as people write it ----

/** "1:02.5", "62.5" or "0:01:02,500" as seconds; NaN for anything else. */
export function readTime(v) {
  const s = String(v ?? "").trim().replace(",", ".");
  if (!/^(?:\d+:){0,2}\d+(?:\.\d+)?$/.test(s)) return NaN;
  return ms(s.split(":").reduce((a, b) => a * 60 + Number(b), 0));
}

export function showTime(s) {
  const tenths = Math.round(Math.max(0, s) * 100);
  const m = Math.floor(tenths / 6000), rest = (tenths % 6000) / 100;
  return `${m}:${rest.toFixed(2).padStart(5, "0")}`;
}

function stamp(s, dot) {
  const v = Math.round(s * 1000), p = (n, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(v / 3600000))}:${p(Math.floor(v / 60000) % 60)}:${p(Math.floor(v / 1000) % 60)}${dot}${p(v % 1000, 3)}`;
}

// ---- files ----

const ENTITIES = { amp: "&", lt: "<", gt: ">", nbsp: " ", quot: "\"", lrm: "", rlm: "" };
const plain = (s) => s
  .replace(/\{\\[^}]*\}/g, "")                 // {\an8} and friends
  .replace(/<\/?[a-z0-9:][^<>]*>/gi, "")       // <i>, <c.yellow>, <v Sam>, <00:01.000>
  .replace(/&(amp|lt|gt|nbsp|quot|lrm|rlm);/gi, (_, k) => ENTITIES[k.toLowerCase()]);

const ARROW = /^\s*([\d:.,]+)\s*-->\s*([\d:.,]+)/;

/**
 * An SRT or VTT file as captions: { cues, bad, cut, dropped }.
 *   bad     — blocks whose times could not be read
 *   cut     — captions shortened to fit (over CUE_TEXT_MAX characters or three lines)
 *   dropped — captions past MAX_CUES
 */
export function readCaptionFile(text) {
  const lines = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n");
  const cues = [];
  let bad = 0, cut = 0;
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].includes("-->")) continue;
    const m = ARROW.exec(lines[i]);
    const body = [];
    let j = i + 1;
    // A block ends at a blank line, or at the next block when a file forgot the blank line between them.
    while (j < lines.length && lines[j].trim() && !lines[j].includes("-->")) { body.push(lines[j]); j++; }
    if (j < lines.length && lines[j].includes("-->") && /^\s*\d+\s*$/.test(body.at(-1) || "")) body.pop();
    i = j - 1;
    const words = plain(body.join("\n"));
    if (!words.trim()) continue;               // a block with no words is a gap, not a mistake
    const cue = m && cleanCue({ start: readTime(m[1]), end: readTime(m[2]), text: words });
    if (!cue) { bad++; continue; }
    if (cue.text.replace(/\s+/g, "") !== words.replace(/\s+/g, "")) cut++;
    cues.push(cue);
  }
  cues.sort((a, b) => a.start - b.start);
  return { cues: cues.slice(0, MAX_CUES), bad, cut, dropped: Math.max(0, cues.length - MAX_CUES) };
}

const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** What came in and what did not, in a sentence. */
export function importLine({ cues, bad, cut, dropped }) {
  const out = [`${count(cues.length, "caption")} in.`];
  if (bad) out.push(`${count(bad, "block")} left out because ${bad === 1 ? "its" : "their"} times couldn't be read.`);
  if (cut) out.push(`${cut} shortened to ${CUE_TEXT_MAX} characters or three lines.`);
  if (dropped) out.push(`${dropped} past the ${MAX_CUES} a video holds were left out.`);
  return out.join(" ");
}

export const toSrt = (cues) => cues.map((q, i) => `${i + 1}\r\n${stamp(q.start, ",")} --> ${stamp(q.end, ",")}\r\n${q.text.replace(/\n/g, "\r\n")}\r\n`).join("\r\n");
export const toVtt = (cues) => `WEBVTT\n\n${cues.map((q) => `${stamp(q.start, ".")} --> ${stamp(q.end, ".")}\n${q.text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}\n`).join("\n")}`;

// ---- tap along: pasted lines, timed by tapping as each one starts ----

/** The lines of pasted words. Section headers like [Chorus] are for reading, not for the screen. */
export const tapLines = (text) => String(text || "").split(/\r?\n/).map((l) => cleanText(l)).filter((l) => l && !/^\[[^\]]*\]$/.test(l)).slice(0, MAX_CUES);

/** One tap. `clear` ends the line on screen without starting the next. A tap at or before the last one is ignored. */
export function tap(taps, t, clear = false) {
  const last = taps.at(-1);
  if (last && t < last.t + CUE_MIN) return taps;
  if (clear && (!last || last.clear)) return taps;
  return [...taps, clear ? { t: ms(t), clear: true } : { t: ms(t) }];
}
export const tappedLines = (taps) => taps.filter((x) => !x.clear).length;

/** The captions those taps make: each line stays until the next tap, the last one LAST_LINE seconds. */
export function cuesFromTaps(lines, taps) {
  let n = 0;
  return taps.flatMap((x, i) => {
    if (x.clear) return [];
    const text = lines[n++];
    const cue = text && cleanCue({ start: x.t, end: taps[i + 1]?.t ?? x.t + LAST_LINE, text });
    return cue ? [cue] : [];
  });
}

/** Put tapped captions in, replacing only what was already there across the stretch they cover. */
export function placeCues(p, cues) {
  if (!cues.length) return p;
  const a = cues[0].start, b = cues.at(-1).end;
  return setCaptions(p, { cues: [...cuesOf(p).filter((q) => q.end <= a || q.start >= b), ...cues] });
}

// ---- drawing ----

/** Wrap to `max` wide. A run with no spaces (Japanese, or one very long word) is broken between characters. */
export function wrapText(text, measure, max) {
  const out = [];
  for (const line of text.split("\n")) {
    let cur = "";
    for (const word of line.split(" ")) {
      const next = cur ? `${cur} ${word}` : word;
      if (measure(next) <= max) { cur = next; continue; }
      if (cur) out.push(cur);
      cur = "";
      for (const ch of word) {
        if (cur && measure(cur + ch) > max) { out.push(cur); cur = ch; } else cur += ch;
      }
    }
    if (cur) out.push(cur);
  }
  return out;
}

/** Draw one caption over the finished frame. */
export function drawCaption(ctx, W, H, c, text) {
  const size = Math.round(Math.min(W, H) * SIZES[c.size].k);
  ctx.save();
  ctx.font = `700 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = wrapText(text, (s) => ctx.measureText(s).width, W * 0.88);
  const lh = size * 1.3, block = lh * lines.length;
  const top = c.at === "top" ? H * 0.06 : c.at === "middle" ? (H - block) / 2 : H * 0.94 - block;
  if (c.look === "box") {
    ctx.fillStyle = "rgba(0,0,0,0.72)";
    lines.forEach((l, i) => {
      const w = ctx.measureText(l).width + size * 0.7;
      ctx.fillRect((W - w) / 2, top + i * lh, w, lh + 0.5);
    });
  } else {
    ctx.shadowColor = "rgba(0,0,0,0.9)";
    ctx.shadowBlur = size * 0.35;
  }
  ctx.fillStyle = c.color;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, top + (i + 0.5) * lh));
  ctx.restore();
}
