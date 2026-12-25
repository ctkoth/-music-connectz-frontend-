// VideoZ's project: tracks, clips and every edit, as pure functions over plain
// data — so they run under plain node, are tested there, and undo is just
// keeping the previous object.
//
// The model is a multitrack timeline in the Sony Vegas sense:
//
//   * Tracks are listed TOP to BOTTOM. Video tracks come first, and an UPPER
//     video track plays OVER the ones below it — a smaller picture on track 1 is
//     picture-in-picture over a full-frame clip on track 2; a title on track 1
//     sits over everything.
//   * A clip sits on a track at a time (`at`) and can be anywhere: gaps are
//     black (or silence), and two clips on one track that OVERLAP crossfade,
//     the later one rising over the earlier — Vegas's own behaviour, so
//     dragging one clip onto the tail of another is how a dissolve is made.
//   * A clip is a video, a photo, a title (text on nothing) or an audio file.
//     Videos, photos and titles go on video tracks; audio on audio tracks. A
//     video carries its own sound, on its own track's clip.
//
// The engine (render.js) asks `activeAt(project, t)` what is on screen and in
// the speakers at time t, and draws exactly that — preview and export are the
// same schedule.
import { cleanWave } from "./wave.js";
import { FILTERS, MOTIONS, TEXT_MAX, TEXT_SPOTS } from "./look.js";
import { cleanLip } from "./lipsync.js";
import { cleanChroma } from "./chroma.js";
import { captionAt } from "./captions.js";
import { animAt, cleanKeys, rebaseKeys, splitKeys, staticOf } from "./keys.js";

export const ASPECTS = {
  "16:9": { w: 1280, h: 720, label: "16:9 · YouTube" },
  "9:16": { w: 720, h: 1280, label: "9:16 · Reels / TikTok" },
  "1:1": { w: 1080, h: 1080, label: "1:1 · Square" },
};
export const FPS = 30;
export const MAX_CLIPS = 80;
// The tab's own bound on tracks; how many a member may ADD is their tier's (`videoz_tracks`,
// Free 3, Premium 6, StatZ up to this), checked by the screen with canAddTrack.
export const MAX_TRACKS = 32;
export const canAddTrack = (p, cap) => p.tracks.length < Math.min(MAX_TRACKS, cap ?? MAX_TRACKS);

// How the incoming clip arrives where it overlaps the one before it on its track. Ladder order:
// a tier may use the first N (Free 3, Premium 6, StatZ all), so the everyday ones come first.
export const TRANSITIONS = [
  ["crossfade", "Crossfade"], ["dipblack", "Dip to black"], ["wipe", "Wipe"],
  ["slide", "Slide"], ["zoom", "Zoom"], ["circle", "Circle reveal"],
  ["dipwhite", "Dip to white"], ["wipeup", "Wipe up"],
];
const TRANSITION_KEYS = new Set(TRANSITIONS.map(([k]) => k));
// Export runs at playback speed, so the ceiling is how long somebody will keep
// a tab on screen — said beside the button, not discovered.
export const MAX_SECONDS = 15 * 60;
export const STILL_SECONDS = { min: 0.2, max: 60, default: 3 };
export const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 4];
export const FADE_MAX = 10;
export const MIN_LEN = 0.1;

const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
let seq = 0;
export const uid = (p = "c") => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;

export const isVisual = (kind) => kind === "video" || kind === "image" || kind === "text" || kind === "wave";
export const trackKindFor = (clipKind) => (clipKind === "audio" ? "audio" : "video");
const isMedia = (kind) => kind === "video" || kind === "audio";

export function newProject() {
  return {
    aspect: "16:9", fit: "cover", fadeIn: 0, fadeOut: 0,
    tracks: [
      { id: "v1", kind: "video", mute: false, solo: false, level: 100 },
      { id: "v2", kind: "video", mute: false, solo: false, level: 100 },
      { id: "a1", kind: "audio", mute: false, solo: false, level: 100 },
    ],
    clips: [],
  };
}

/** A project from this device's storage: every clip cleaned, on a track that exists. */
export function cleanProject(raw) {
  const base = newProject(), tracks = (Array.isArray(raw?.tracks) && raw.tracks.some((t) => t?.kind === "video") ? raw.tracks : base.tracks).slice(0, MAX_TRACKS), on = new Set(tracks.map((t) => t.id));
  return { ...base, ...raw, aspect: ASPECTS[raw?.aspect] ? raw.aspect : base.aspect, tracks, clips: (raw?.clips || []).filter((c) => on.has(c?.track)).slice(0, MAX_CLIPS).map(cleanClip) };
}

/** "Video 1" is the top video track; names follow position so they never disagree with it. */
export function trackName(p, id) {
  const t = p.tracks.find((x) => x.id === id);
  if (!t) return "";
  const same = p.tracks.filter((x) => x.kind === t.kind);
  return `${t.kind === "video" ? "Video" : "Audio"} ${same.indexOf(t) + 1}`;
}

/** How long a clip with no file of its own may be: a visualizer lasts as long as a song, a photo or a title does not. */
export const longest = (kind) => (kind === "wave" ? MAX_SECONDS : STILL_SECONDS.max);
/** What is cut off each edge, in percent, or null for nothing. At least a tenth of the picture is always left. */
export const CROP_MAX = 90;
export function cleanCrop(c) {
  const [l, r] = pair(c?.l, c?.r), [t, b] = pair(c?.t, c?.b);
  return l || r || t || b ? { l, r, t, b } : null;
}
const pair = (a, b) => { const x = clamp(num(a, 0), 0, CROP_MAX), y = clamp(num(b, 0), 0, CROP_MAX); return x + y > CROP_MAX ? [x, CROP_MAX - x] : [x, y]; };

/** A clip with every field present and in range. */
export function cleanClip(c) {
  const kind = ["video", "image", "audio", "text", "wave"].includes(c?.kind) ? c.kind : "video";
  const out = {
    id: c?.id || uid(), track: c?.track, kind, name: String(c?.name || "").slice(0, 120), src: c?.src || "",
    taken: num(c?.taken, 0),
    at: Math.max(0, num(c?.at, 0)),
    speed: isMedia(kind) && SPEEDS.includes(Number(c?.speed)) ? Number(c.speed) : 1,
    volume: clamp(num(c?.volume, 100), 0, 200),
    fadeIn: clamp(num(c?.fadeIn, 0), 0, FADE_MAX),
    fadeOut: clamp(num(c?.fadeOut, 0), 0, FADE_MAX),
    filter: FILTERS[c?.filter] ? c.filter : "none",
    adj: { ...(c?.adj || {}) },
    motion: kind === "image" && MOTIONS[c?.motion] ? c.motion : "none",
    text: String(c?.text || "").slice(0, TEXT_MAX),
    textAt: TEXT_SPOTS.includes(c?.textAt) ? c.textAt : (kind === "text" ? "middle" : "bottom"),
    color: /^#[0-9a-f]{6}$/i.test(c?.color || "") ? c.color : "#ffffff",
    scale: clamp(num(c?.scale, 100), 5, 300),
    x: clamp(num(c?.x, 0), -100, 100),
    y: clamp(num(c?.y, 0), -100, 100),
    opacity: clamp(num(c?.opacity, 100), 0, 100),
    width: num(c?.width, 0), height: num(c?.height, 0),
    // Only a photo can be lip-synced: a video's mouth already moves.
    lip: kind === "image" ? cleanLip(c?.lip) : cleanLip(null),
    transition: TRANSITION_KEYS.has(c?.transition) ? c.transition : "crossfade",
    // Size / position / opacity over time (keys.js). Sound has no picture to animate.
    keys: kind === "audio" ? [] : cleanKeys(c?.keys, staticOf(c)),
  };
  // Green screen (chroma.js). Only a picture has one, and a clip without it carries no key at all.
  const chroma = kind === "video" || kind === "image" ? cleanChroma(c?.chroma) : null;
  if (chroma) out.chroma = chroma;
  const crop = kind === "video" || kind === "image" ? cleanCrop(c?.crop) : null;
  if (crop) out.crop = crop;
  if (kind === "wave") out.wave = cleanWave(c?.wave);
  if (c?.lost) out.lost = String(c.lost).slice(0, 40);          // its file isn't on this device any more (store.js)
  if (isMedia(kind)) {
    const dur = Math.max(0, num(c?.duration, 0));
    out.duration = dur;
    out.in = clamp(num(c?.in, 0), 0, Math.max(0, dur - MIN_LEN));
    out.out = clamp(num(c?.out, dur), out.in + MIN_LEN, Math.max(out.in + MIN_LEN, dur));
    out.seconds = (out.out - out.in) / out.speed;
  } else {
    out.duration = 0;
    out.seconds = clamp(num(c?.seconds, STILL_SECONDS.default), STILL_SECONDS.min, longest(kind));
    out.in = 0;
    out.out = out.seconds;
  }
  return out;
}

export const lenOf = (c) => (isMedia(c.kind) ? (c.out - c.in) / c.speed : c.seconds);
export const endOf = (c) => c.at + lenOf(c);
export const lengthOf = (p) => (p.clips || []).reduce((m, c) => Math.max(m, endOf(c)), 0);
export const clipsOn = (p, trackId) => (p.clips || []).filter((c) => c.track === trackId).sort((a, b) => a.at - b.at);
const trackOf = (p, id) => p.tracks.find((t) => t.id === id);

/** How far a clip's start overlaps the clip before it on its track (the crossfade into it). */
function overlapIn(p, c) {
  let o = 0;
  for (const q of p.clips) {
    if (q.id === c.id || q.track !== c.track || q.at > c.at || (q.at === c.at && q.id > c.id)) continue;
    o = Math.max(o, Math.min(endOf(q), endOf(c)) - c.at);
  }
  return clamp(o, 0, lenOf(c));
}
/** How far the next clip on the track overlaps this one's end. */
function overlapOut(p, c) {
  let o = 0;
  for (const q of p.clips) {
    if (q.id === c.id || q.track !== c.track || q.at < c.at || (q.at === c.at && q.id < c.id)) continue;
    o = Math.max(o, endOf(c) - q.at);
  }
  return clamp(o, 0, lenOf(c));
}

const ramp = (x, len) => (len > 0 ? clamp(x / len, 0, 1) : 1);

// ---- ducking: an audio track (the music) lowers itself while chosen tracks (the voice) have a clip ----
export const DUCK_DB = { min: 3, max: 24, default: 12 };
export const DUCK_EASE = { min: 0.1, max: 2, default: 0.4 };

/** A track's duck setting with every field in range and only tracks that exist; null when it ducks for nothing. */
export function cleanDuck(d, p, selfId) {
  if (!d || typeof d !== "object") return null;
  const ids = new Set((p?.tracks || []).map((t) => t.id));
  const by = [...new Set((Array.isArray(d.by) ? d.by : []).filter((x) => typeof x === "string" && x !== selfId && ids.has(x)))];
  if (!by.length) return null;
  return {
    by,
    db: clamp(Math.round(num(d.db, DUCK_DB.default)), DUCK_DB.min, DUCK_DB.max),
    ease: clamp(Math.round(num(d.ease, DUCK_EASE.default) * 10) / 10, DUCK_EASE.min, DUCK_EASE.max),
  };
}

/** Does this clip put sound in the speakers (a video with its volume at 0 is not a voice)? */
const sounds = (c) => c.kind === "audio" || (c.kind === "video" && c.volume > 0);

/**
 * How much track `tk` is lowered at time t, as a multiplier in (0, 1]. It dips over `ease` seconds BEFORE a source
 * clip starts, so the music is already down when the voice arrives, and comes back over `ease` after it ends. With
 * several clips the dip is the deepest of them, so a gap shorter than two eases never pumps the music back up.
 * It follows where the clips ARE, never what is said inside them: a quiet stretch of a clip still ducks.
 */
export function duckGain(p, tk, t) {
  const d = cleanDuck(tk.duck, p, tk.id);
  if (!d) return 1;
  const live = new Set([...liveTracks(p, "video"), ...liveTracks(p, "audio")]);
  let depth = 0;
  for (const c of p.clips) {
    if (!d.by.includes(c.track) || !live.has(c.track) || !sounds(c)) continue;
    const e = Math.min(clamp((t - (c.at - d.ease)) / d.ease, 0, 1), clamp((endOf(c) + d.ease - t) / d.ease, 0, 1));
    if (e > depth) depth = e;
  }
  return depth <= 0 ? 1 : Math.pow(10, (-d.db * depth) / 20);
}

/** Set (or clear, with `null` or no tracks) the duck on an audio track. Only audio tracks duck. */
export function setDuck(p, id, duck) {
  const tk = trackOf(p, id);
  if (!tk || tk.kind !== "audio") return p;
  const next = duck ? cleanDuck(duck, p, id) : null;
  return setTrack(p, id, { duck: next || undefined });
}

/** Which tracks of a kind are heard/seen: solo wins within its kind, mute always. */
function liveTracks(p, kind) {
  const ts = p.tracks.filter((t) => t.kind === kind);
  const solo = ts.some((t) => t.solo);
  return new Set(ts.filter((t) => !t.mute && (!solo || t.solo)).map((t) => t.id));
}

/**
 * What is on screen and in the speakers at `t`.
 *   video: layers to draw BOTTOM first — { clip, into, media, alpha }
 *   audio: { clip, media, gain } for every clip that sounds
 *   caption: the caption over it all, or null (captions.js)
 *   master: the whole video's fade from/to black (multiplies both)
 */
export function activeAt(p, t) {
  const seen = liveTracks(p, "video");
  const heard = liveTracks(p, "audio");
  const vt = p.tracks.filter((x) => x.kind === "video");
  const video = [];
  const audio = [];
  // Bottom video track first, so upper tracks are drawn over it.
  for (const track of [...vt].reverse()) {
    if (!seen.has(track.id)) continue;
    for (const c of clipsOn(p, track.id)) {
      if (t < c.at || t >= endOf(c)) continue;
      const into = t - c.at, left = endOf(c) - t;
      // A crossfade raises the incoming clip over the outgoing one, which stays
      // solid beneath it: fading both would dip the frame toward black.
      const ov = overlapIn(p, c);
      // Any transition but the crossfade draws the incoming clip at full strength and shapes HOW
      // it arrives instead (`trans`, drawn by the renderer); the crossfade is the alpha ramp itself.
      const shaped = ov > 0 && into < ov && c.transition !== "crossfade";
      const fi = shaped ? c.fadeIn : Math.max(c.fadeIn, ov);
      // With keyframes the picture's size, place and opacity are the animation's at this moment.
      const anim = animAt(c, into);
      const a = Math.min(ramp(into, fi), ramp(left, c.fadeOut)) * (anim.opacity / 100) * (track.level / 100);
      const media = c.in + into * c.speed;
      video.push({ clip: c, into, media, anim, alpha: clamp(a, 0, 1), ...(shaped ? { trans: { style: c.transition, k: clamp(into / ov, 0, 1) } } : {}) });
      if (c.kind === "video") {
        const g = Math.min(ramp(into, fi), ramp(left, Math.max(c.fadeOut, overlapOut(p, c)))) * (c.volume / 100);
        audio.push({ clip: c, media, gain: clamp(g, 0, 2) });
      }
    }
  }
  for (const track of p.tracks.filter((x) => x.kind === "audio")) {
    if (!heard.has(track.id)) continue;
    const duck = duckGain(p, track, t);
    for (const c of clipsOn(p, track.id)) {
      if (t < c.at || t >= endOf(c)) continue;
      const into = t - c.at, left = endOf(c) - t;
      // Sound crossfades both ways: the outgoing falls as the incoming rises.
      const g = Math.min(ramp(into, Math.max(c.fadeIn, overlapIn(p, c))), ramp(left, Math.max(c.fadeOut, overlapOut(p, c))))
        * (c.volume / 100) * (track.level / 100) * duck;
      audio.push({ clip: c, media: c.in + into * c.speed, gain: clamp(g, 0, 4) });
    }
  }
  const total = lengthOf(p);
  const master = Math.min(ramp(t, p.fadeIn), ramp(total - t, p.fadeOut));
  return { video, audio, caption: captionAt(p, t), master: clamp(master, 0, 1) };
}

// ---- edits: each returns a NEW project ----

const withClips = (p, clips) => ({ ...p, clips });

export function addTrack(p, kind) {
  if (p.tracks.length >= MAX_TRACKS) return p;
  const t = { id: uid(kind === "audio" ? "a" : "v"), kind, mute: false, solo: false, level: 100 };
  // A new video track goes on top (it is usually an overlay); a new audio track at the bottom.
  return { ...p, tracks: kind === "video" ? [t, ...p.tracks] : [...p.tracks, t] };
}

export function removeTrack(p, id) {
  const t = trackOf(p, id);
  if (!t) return p;
  if (t.kind === "video" && p.tracks.filter((x) => x.kind === "video").length <= 1) return p;
  return { ...p, tracks: p.tracks.filter((x) => x.id !== id), clips: p.clips.filter((c) => c.track !== id) };
}

export function moveTrack(p, id, dir) {
  const t = trackOf(p, id);
  if (!t) return p;
  const same = p.tracks.filter((x) => x.kind === t.kind);
  const i = same.indexOf(t), j = i + dir;
  if (j < 0 || j >= same.length) return p;
  [same[i], same[j]] = [same[j], same[i]];
  const video = t.kind === "video" ? same : p.tracks.filter((x) => x.kind === "video");
  const aud = t.kind === "audio" ? same : p.tracks.filter((x) => x.kind === "audio");
  return { ...p, tracks: [...video, ...aud] };
}

export const setTrack = (p, id, patch) => ({ ...p, tracks: p.tracks.map((t) => (t.id === id ? { ...t, ...patch } : t)) });

/** The track a new clip of this kind lands on: titles on the top video track, other pictures on the bottom one. */
export function defaultTrack(p, clipKind) {
  const ts = p.tracks.filter((t) => t.kind === trackKindFor(clipKind));
  if (!ts.length) return null;
  return clipKind === "text" || clipKind === "wave" ? ts[0].id : ts[ts.length - 1].id;
}

/** Add clips end to end, in the order given, after whatever is already on the track (or from `at`). */
export function addClips(p, list, { track, at } = {}) {
  let next = p;
  const added = [];
  for (const raw of list || []) {
    if (next.clips.length >= MAX_CLIPS) break;
    let q = next;
    let tid = track && trackOf(q, track)?.kind === trackKindFor(raw.kind) ? track : defaultTrack(q, raw.kind);
    if (!tid) { q = addTrack(q, trackKindFor(raw.kind)); tid = defaultTrack(q, raw.kind); }
    const on = clipsOn(q, tid);
    const start = at != null && added.length === 0 ? at : (at != null ? endOf(added[added.length - 1]) : (on.length ? endOf(on[on.length - 1]) : 0));
    const c = cleanClip({ ...raw, id: raw.id || uid(), track: tid, at: start });
    added.push(c);
    next = withClips(q, [...q.clips, c]);
  }
  return next;
}

export function updateClip(p, id, patch) {
  return withClips(p, p.clips.map((c) => (c.id === id ? cleanClip({ ...c, ...patch }) : c)));
}

export const removeClip = (p, id) => withClips(p, p.clips.filter((c) => c.id !== id));

/** Move a clip in time and, if asked, to another track of the right kind. */
export function moveClip(p, id, at, trackId) {
  const c = p.clips.find((x) => x.id === id);
  if (!c) return p;
  const t = trackId && trackOf(p, trackId)?.kind === trackKindFor(c.kind) ? trackId : c.track;
  return updateClip(p, id, { at: Math.max(0, at), track: t });
}

/**
 * Drag an edge to time `t`. The START edge moves the clip's start and eats into
 * (or gives back) its beginning; the END edge does the same at the far end. A
 * video or audio file can never be stretched past what it holds; a photo or a
 * title is as long as you make it.
 */
export function trimClip(p, id, edge, t) {
  const c = p.clips.find((x) => x.id === id);
  if (!c) return p;
  const end = endOf(c);
  if (edge === "start") {
    if (isMedia(c.kind)) {
      const lo = c.at - c.in / c.speed;                 // where the file's first frame would sit
      const at = clamp(t, Math.max(0, lo), end - MIN_LEN);
      return updateClip(p, id, { at, in: c.in + (at - c.at) * c.speed, keys: rebaseKeys(c, at - c.at) });
    }
    const at = clamp(t, Math.max(0, end - longest(c.kind)), end - STILL_SECONDS.min);
    return updateClip(p, id, { at, seconds: end - at, keys: rebaseKeys(c, at - c.at) });
  }
  if (isMedia(c.kind)) {
    const hi = c.at + (c.duration - c.in) / c.speed;
    const e = clamp(t, c.at + MIN_LEN, hi);
    return updateClip(p, id, { out: c.in + (e - c.at) * c.speed });
  }
  return updateClip(p, id, { seconds: clamp(t - c.at, STILL_SECONDS.min, longest(c.kind)) });
}

/** Cut a clip in two at `t` (Vegas's S). Nothing happens unless `t` is inside it. */
export function splitClip(p, id, t) {
  const c = p.clips.find((x) => x.id === id);
  if (!c || t <= c.at + MIN_LEN / 2 || t >= endOf(c) - MIN_LEN / 2) return p;
  const into = t - c.at;
  let a, b;
  const [ka, kb] = splitKeys(c, into);   // the animation carries across the cut without a jump
  if (isMedia(c.kind)) {
    const cut = c.in + into * c.speed;
    a = cleanClip({ ...c, out: cut, fadeOut: 0, keys: ka });
    b = cleanClip({ ...c, id: uid(), at: t, in: cut, fadeIn: 0, keys: kb });
  } else {
    a = cleanClip({ ...c, seconds: into, fadeOut: 0, keys: ka });
    b = cleanClip({ ...c, id: uid(), at: t, seconds: lenOf(c) - into, fadeIn: 0, keys: kb });
  }
  return withClips(p, p.clips.flatMap((x) => (x.id === id ? [a, b] : [x])));
}

/** A copy straight after the clip, on the same track. */
export function duplicateClip(p, id) {
  const c = p.clips.find((x) => x.id === id);
  if (!c || p.clips.length >= MAX_CLIPS) return p;
  return withClips(p, [...p.clips, cleanClip({ ...c, id: uid(), at: endOf(c) })]);
}

/** Why a clip's sound can't be split off, or null when it can. */
export function detachProblem(p, id) {
  const c = p.clips.find((x) => x.id === id);
  if (!c) return "Pick a clip first.";
  if (c.kind !== "video") return "Only a video clip has sound to split off.";
  if (!(c.volume > 0)) return "Its sound is already off (volume 0), so there is nothing to split.";
  if (p.clips.length >= MAX_CLIPS) return `A project holds ${MAX_CLIPS} clips.`;
  return null;
}

/**
 * Split a video clip's sound onto its own audio clip: the same file, the same stretch of it, the same moment on the
 * timeline, speed, volume and fades, on an audio track. The picture keeps playing with its sound off (volume 0),
 * so nothing is heard twice and nothing is lost. It goes on the first audio track with room for it, else a new one.
 * Undo is the editor's own. Returns the project unchanged when `detachProblem` says no.
 */
export function detachAudio(p, id) {
  if (detachProblem(p, id)) return p;
  const c = p.clips.find((x) => x.id === id);
  const end = endOf(c);
  const room = (t) => !clipsOn(p, t.id).some((o) => o.at < end - 1e-6 && endOf(o) > c.at + 1e-6);
  let q = p, track = p.tracks.find((t) => t.kind === "audio" && room(t));
  if (!track) {
    q = addTrack(p, "audio");
    if (q === p) return p;                                  // the project is out of tracks
    track = q.tracks[q.tracks.length - 1];
  }
  const sound = cleanClip({
    kind: "audio", name: `${c.name || "Clip"} (sound)`, src: c.src, taken: c.taken, track: track.id, at: c.at,
    duration: c.duration, in: c.in, out: c.out, speed: c.speed, volume: c.volume, fadeIn: c.fadeIn, fadeOut: c.fadeOut,
  });
  return withClips(q, [...q.clips.map((x) => (x.id === id ? cleanClip({ ...x, volume: 0 }) : x)), sound]);
}

export const FREEZE_SECONDS = { min: 0.5, max: 10, default: 2 };
export const cleanFreezeSeconds = (v) => Math.round(clamp(num(v, FREEZE_SECONDS.default), FREEZE_SECONDS.min, FREEZE_SECONDS.max) * 10) / 10;

/** Why a frame cannot be held here, or null. The playhead must be INSIDE the video clip, because holding means cutting there. */
export function freezeProblem(p, id, t, seconds = FREEZE_SECONDS.default) {
  const c = p.clips.find((x) => x.id === id);
  if (!c) return "Pick a clip first.";
  if (c.kind !== "video") return "Only a video clip has a frame to hold.";
  if (!(t > c.at + MIN_LEN / 2 && t < endOf(c) - MIN_LEN / 2)) return "Move the playhead inside this clip, where the frame is.";
  if (p.clips.length + 2 > MAX_CLIPS) return `Holding a frame cuts the clip and adds a still, which needs room for two more clips (a project holds ${MAX_CLIPS}).`;
  if (lengthOf(p) + cleanFreezeSeconds(seconds) > MAX_SECONDS) return "That would make the project longer than VideoZ holds.";
  return null;
}

/**
 * Freeze frame: cut the clip at `t`, hold the picture as a still of `seconds`, and carry on. `still` is the frame itself
 * ({src, width, height}, grabbed by the screen from the clip's own file, never from the composed preview, so titles and
 * other layers are not baked in). The clips AFTER the cut on this track move later by the hold; clips on other tracks do
 * not move (the same rule as ripple delete), so a title that sat over later footage is now early by `seconds`.
 * The still takes the look of the clip at that moment, including where its animation had got to, and is silent: the clip's
 * sound pauses for the hold. Returns the project unchanged when `freezeProblem` says no.
 */
export function freezeFrame(p, id, t, still, seconds = FREEZE_SECONDS.default) {
  const hold = cleanFreezeSeconds(seconds);
  if (freezeProblem(p, id, t, hold) || !still?.src) return p;
  const c = p.clips.find((x) => x.id === id);
  const cut = splitClip(p, id, t);
  const tail = cut.clips.find((x) => x.id !== id && x.track === c.track && x.src === c.src && Math.abs(x.at - t) < 1e-6);
  if (!tail) return p;
  const look = animAt(c, t - c.at);
  const moved = cut.clips.map((x) => (x.track === c.track && x.at >= t - 1e-6 ? cleanClip({ ...x, at: x.at + hold }) : x));
  const held = cleanClip({
    kind: "image", name: `${c.name || "Clip"} (frozen)`, src: still.src, taken: c.taken, track: c.track, at: t, seconds: hold,
    width: still.width, height: still.height, filter: c.filter, adj: c.adj, chroma: c.chroma, scale: look.scale, x: look.x, y: look.y, opacity: look.opacity,
  });
  return withClips(cut, [...moved, held]);
}

/** The video track just above a clip's own, or null when it is on the top one already. */
export function trackAbove(p, id) {
  const c = p.clips.find((x) => x.id === id);
  const vt = p.tracks.filter((x) => x.kind === "video").map((x) => x.id);
  return c ? vt[vt.indexOf(c.track) - 1] || null : null;
}

/** Whether anything on a LOWER video track is on screen during this clip: what a green screen would show through to. */
export function somethingBehind(p, id) {
  const c = p.clips.find((x) => x.id === id);
  if (!c) return false;
  const vt = p.tracks.filter((x) => x.kind === "video").map((x) => x.id);
  const mine = vt.indexOf(c.track);
  return p.clips.some((o) => vt.indexOf(o.track) > mine && o.at < endOf(c) && endOf(o) > c.at);
}

/** Lay a track's clips end to end from 0:00 in their current order — gaps and overlaps gone. */
export function closeGaps(p, trackId) {
  return relay(p, trackId, clipsOn(p, trackId));
}

/** Put a track's clips in the order they were TAKEN (the file's own date), end to end. */
export function orderByTaken(p, trackId) {
  return relay(p, trackId, [...clipsOn(p, trackId)].sort((a, b) => a.taken - b.taken || a.at - b.at));
}

function relay(p, trackId, ordered) {
  let t = 0;
  const at = new Map();
  for (const c of ordered) { at.set(c.id, t); t += lenOf(c); }
  return withClips(p, p.clips.map((c) => (at.has(c.id) ? cleanClip({ ...c, at: at.get(c.id) }) : c)));
}

/** The nearest edge to snap to — 0:00, the playhead, or any other clip's start or end — within `tol` seconds. */
export function snap(p, t, { except, tol = 0.15, playhead } = {}) {
  let best = t, d = tol;
  const consider = (x) => { if (Math.abs(x - t) < d) { d = Math.abs(x - t); best = x; } };
  consider(0);
  if (playhead != null) consider(playhead);
  for (const m of p.markers || []) consider(m.t);
  for (const c of p.clips) {
    if (c.id === except) continue;
    consider(c.at); consider(endOf(c));
  }
  return best;
}

/** Cut every clip the playhead crosses (Vegas's S with nothing selected). */
export function splitAll(p, t) {
  let next = p;
  for (const c of p.clips) next = splitClip(next, c.id, t);
  return next;
}

/**
 * Take a clip out AND close the gap it leaves on its track (Vegas's ripple delete): clips that began at or
 * after its end move earlier by its length. Other tracks are not touched, so a title over it stays where it
 * was — ripple across tracks would cut and slide clips the member never selected.
 */
export function rippleDelete(p, id) {
  const c = p.clips.find((x) => x.id === id);
  if (!c) return p;
  const len = lenOf(c), end = endOf(c);
  return withClips(p, p.clips.filter((x) => x.id !== id).map((x) =>
    (x.track === c.track && x.at >= end - 1e-6 ? cleanClip({ ...x, at: Math.max(0, x.at - len) }) : x)));
}

/** A copy of `c` placed at `at`, on `trackId` when that is a track of its kind, else the clip's own track. */
export function pasteClip(p, c, at, trackId) {
  if (!c || p.clips.length >= MAX_CLIPS) return p;
  const kindOk = trackId && trackOf(p, trackId)?.kind === trackKindFor(c.kind);
  const track = kindOk ? trackId : (trackOf(p, c.track) ? c.track : defaultTrack(p, c.kind));
  if (!track) return p;
  return withClips(p, [...p.clips, cleanClip({ ...c, id: uid(), track, at: Math.max(0, at) })]);
}

// ---- markers: named moments on the ruler, snapped to and jumped between ----
export const MAX_MARKERS = 50;
export const MARKER_NAME_MAX = 40;

export function addMarker(p, t, name = "") {
  const list = p.markers || [];
  if (list.length >= MAX_MARKERS) return p;
  const at = Math.max(0, num(t, 0));
  if (list.some((m) => Math.abs(m.t - at) < 0.05)) return p;          // one marker per spot
  const m = { id: uid("m"), t: at, name: String(name || `Marker ${list.length + 1}`).slice(0, MARKER_NAME_MAX) };
  return { ...p, markers: [...list, m].sort((a, b) => a.t - b.t) };
}
export const removeMarker = (p, id) => ({ ...p, markers: (p.markers || []).filter((m) => m.id !== id) });
export const renameMarker = (p, id, name) => ({
  ...p, markers: (p.markers || []).map((m) => (m.id === id ? { ...m, name: String(name || "").slice(0, MARKER_NAME_MAX) || m.name } : m)),
});
/** The nearest marker after (dir 1) or before (dir -1) `t`, or null. */
export function stepMarker(p, t, dir) {
  const list = [...(p.markers || [])].sort((a, b) => a.t - b.t);
  const eps = 0.02;
  return (dir > 0 ? list.find((m) => m.t > t + eps) : [...list].reverse().find((m) => m.t < t - eps)) || null;
}

/** Why a project cannot be exported yet, as one sentence, or "" when it can. Said beside Export. */
export function blockedReason(p, { recorder = true } = {}) {
  if (!recorder) return "This browser can't record a canvas, so it can't make the file. Chrome, Edge, Firefox or a recent Safari can.";
  if (!p.clips.some((c) => isVisual(c.kind))) return "Add at least one video, photo or title.";
  if (p.clips.some((c) => isMedia(c.kind) && !(c.duration > 0))) return "A file is still loading.";
  const total = lengthOf(p);
  if (total > MAX_SECONDS) return `That runs ${clock(total)} — the most is ${clock(MAX_SECONDS)}, because export runs at playback speed.`;
  return "";
}

export const clock = (s, tenths = false) => {
  const v = Math.max(0, num(s, 0));
  const whole = tenths ? Math.floor(v) : Math.round(v);
  const base = `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
  return tenths ? `${base}.${Math.floor((v - whole) * 10)}` : base;
};

/** The file type to record, best first; the first the browser takes wins. */
export const RECORD_TYPES = [
  "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
  "video/mp4",
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
];
export function pickRecordType(isSupported) {
  for (const t of RECORD_TYPES) {
    try { if (isSupported(t)) return t; } catch { /* a browser that throws on the question has not got it */ }
  }
  return "";
}
export const extFor = (type) => (String(type).startsWith("video/mp4") ? "mp4" : "webm");

/** What kind of clip a file makes, from its type. Null for anything VideoZ cannot use. */
export function kindOfFile(type) {
  const t = String(type || "");
  if (t.startsWith("video/")) return "video";
  if (t.startsWith("image/")) return "image";
  if (t.startsWith("audio/")) return "audio";
  return null;
}
