// The DAW session: tracks, playlists, regions and every edit, as pure functions over plain data.
//
// ONE model for every DAW in DawZ. Arsenal, Azrael, Studio Dragon and the rest differ in their
// WORKFLOW — which windows they open, how a drag behaves, how a track is laid out — never in what a
// session is, so a session made in one opens in another. Pure, so it runs and is tested under plain
// node, and undo is keeping the previous object (VideoZ's project.js is the same shape).
//
//   * A track is audio. It has a fader (dB), a pan, mute / solo / record-arm, an insert chain of
//     built-in effects (plugins.js) and one or more PLAYLISTS — alternate versions of the track's
//     regions (take 1, take 2, a comp). One playlist plays at a time; switching never deletes one.
//   * A region is a window onto a source (a recording or an imported file): it starts on the
//     timeline at `at`, plays the source from `in` to `out`, with its own gain and fades.
//   * Time is in seconds. Bars and beats are a VIEW over seconds from the tempo and meter, so a
//     tempo change re-reads the grid without moving a recording that was played free.
//
// Edit modes (how a drag behaves) belong to the session, because they are how the person is
// working rather than a property of a region:
//   slip    — a region goes where it is put.
//   grid    — a region's start lands on the nearest grid line.
//   shuffle — regions on a track butt up against each other: moving one re-packs the track and
//             deleting one closes the gap.
// (Spot — typing an exact start — is the region editor's field, available in every mode.)

import { cleanLyrics } from "../lyricsReader.js";
import { cleanMidiClip } from "./midiClip.js";
import { cleanLauncher, padSounds } from "./launcher.js";
import { cleanMarkers as cleanWarpMarkers } from "./warp.js";
import { PARAMS, cleanAuto, cleanLane } from "./automation.js";
import { cleanPat, cleanSnapshots } from "./patlink.js";
import { cleanBy } from "./partby.js";
import { cleanPads } from "./scratch.js";
import { barsBeatsOf, barsBetween, beatAt, beatsBetween, cleanTempos, meterAt, snapToGrid, tempoAt, timeAtBeat } from "./tempoMap.js";
// The engine's own bound on one session, not a tier: how many tracks a member may have is the tier's
// (`addTrack`'s `cap`, Free 3 / Premium 6 / StatZ unlimited), and StatZ's "unlimited" runs up to this.
export const MAX_TRACKS = 128;
export const MAX_REGIONS = 400;
export const MAX_PLAYLISTS = 8;
export const MIN_LEN = 0.02;            // a region shorter than 20 ms is a click, not audio
export const FADE_MAX = 30;
export const GAIN_DB = { min: -60, max: 12 };       // fader and region gain
export const BPM = { min: 30, max: 300, default: 120 };
export const EDIT_MODES = ["slip", "grid", "shuffle"];
export const GRIDS = { "1": 4, "1/2": 2, "1/4": 1, "1/8": 0.5, "1/16": 0.25 };   // in beats
export const COLORS = ["#22d3ee", "#f472b6", "#a78bfa", "#34d399", "#fbbf24", "#fb7185", "#60a5fa", "#f97316"];

const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
let seq = 0;
export const uid = (p = "x") => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;

// ---- making things ----------------------------------------------------------------------------

/** A colour as "#rrggbb", or the fallback: a stored or typed value is never trusted to be a colour. */
export function cleanColor(c, fallback = COLORS[0]) {
  const v = String(c || "").trim();
  return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : fallback;
}

/** An emoji mark for a track or marker: at most two characters as a person sees them (a flag or a family is one), nothing
 *  that is only letters and digits, so the field stays a mark and the name stays the name. */
export function cleanEmoji(e) {
  const chars = typeof Intl !== "undefined" && Intl.Segmenter
    ? Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(String(e || "").trim()), (x) => x.segment)
    : Array.from(String(e || "").trim());
  return chars.slice(0, 2).join("").replace(/[A-Za-z0-9\s]/g, "").slice(0, 16);
}

/** How a recording lands on a track that already has audio under it. Takes keeps what was there on a new playlist (the default, and
 *  the only one that never loses anything); Replace cuts it out of THIS playlist for good; Overdub lays the new audio on top and
 *  leaves what was there playing underneath it. */
export const REC_MODES = {
  takes: { label: "Takes", what: "Keeps what was there: the old take is the previous take in the playlist menu." },
  replace: { label: "Replace", what: "Cuts the old audio out of this take where you record (Undo brings it back)." },
  overdub: { label: "Overdub", what: "Records on top of what is there; both play together." },
};
export const cleanRecMode = (m) => (m in REC_MODES ? m : "takes");

export function newTrack(n = 1, name) {
  return {
    id: uid("t"), name: name || `Audio ${n}`, color: COLORS[(n - 1) % COLORS.length], emoji: "", recMode: "takes",
    gain: 0, pan: 0, mute: false, solo: false, armed: false, inserts: [], auto: {},
    input: { device: "", channel: "both" },
    playlists: [{ id: uid("p"), name: "Take 1", regions: [] }], active: 0,
  };
}

const CHANNELS = ["both", "left", "right"];
/** A track's recording input: a device id ("" = the default mic) and which of its channels. */
export function cleanInput(i) {
  return { device: typeof i?.device === "string" ? i.device.slice(0, 200) : "", channel: CHANNELS.includes(i?.channel) ? i.channel : "both" };
}

export function newSession(name = "Untitled session") {
  const t = newTrack(1);
  return { v: 1, name, bpm: BPM.default, meter: 4, editMode: "slip", grid: "1/4", master: 0, sources: {}, tracks: [t], markers: [], sections: [], key: "", snap: true, genre: "", skills: [], overlap: "top" };
}

// ---- count-in ----------------------------------------------------------------------------------
export const COUNT_INS = [0, 1, 2];                  // bars of click before a recording starts
/** The clicks of a count-in: one per beat, the first of each bar accented, and how long it all lasts. Pure, so it is tested. */
// The tempo and meter are those of the bar the take starts in (`at`), so a count-in into a 3/4 bar at 90 counts three at 90.
export function countInPlan(s, bars, at = 0) {
  const n = COUNT_INS.includes(bars) ? bars : 0;
  const beat = beatSeconds(s, at), meter = meterAt(s, at);
  const beats = Array.from({ length: n * meter }, (_, i) => ({ at: i * beat, accent: i % meter === 0 }));
  return { beats, seconds: n * meter * beat };
}

// ---- punch in / out ----------------------------------------------------------------------------
export const PREROLL_MIN = 1;                        // seconds of the session heard before a punch-in, at least
/** Recording only inside the loop region. The transport starts a bar early so you hear what you are coming in on; the take is
 *  trimmed to [in, out] and the take stops itself at `out`. Null when there is no region to punch (or the flag is off). */
export function punchPlan(s, on) {
  const lp = s.loop;
  if (!on || !lp || !(lp.end - lp.start >= 0.1)) return null;
  const preroll = Math.max(PREROLL_MIN, Math.max(0, lp.start - timeAtBeat(s, beatAt(s, lp.start) - meterAt(s, lp.start))));
  return { from: Math.max(0, lp.start - preroll), in: lp.start, out: lp.end };
}

// ---- loop region -------------------------------------------------------------------------------
// One region on the session: { start, end, on }. Playback wraps from `end` back to `start` while `on`.
export const MIN_LOOP = 0.1;
export function cleanLoop(raw) {
  const start = Math.max(0, num(raw?.start, NaN)); const end = num(raw?.end, NaN);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end - start < MIN_LOOP) return null;
  return { start, end, on: raw?.on !== false };
}
/** Set the region (start/end in seconds, either order) or clear it with null. Too short to be a loop = cleared. */
export function setLoop(s, a, b, on = true) {
  if (a == null) return { ...s, loop: null };
  return { ...s, loop: cleanLoop({ start: Math.min(a, b), end: Math.max(a, b), on }) };
}
export const toggleLoop = (s) => (s.loop ? { ...s, loop: { ...s.loop, on: !s.loop.on } } : s);
/** Where playback goes next: the loop's start once the position reaches its end, else null (carry on). */
export const loopJump = (s, pos) => (s.loop && s.loop.on && pos >= s.loop.end ? s.loop.start : null);

// ---- markers ----------------------------------------------------------------------------------
// A marker is a named, coloured, optionally emoji'd point on the timeline ("Verse 2", "🔥 Drop"). It belongs to the
// SESSION, not a track, so it is the same in every DAW and survives a session being copied from one DAW to another.
export const MAX_MARKERS = 200;
export const MAX_PROJECT_SKILLS = 12;
export const MARKER_COLORS = COLORS;

export function sortedMarkers(s) { return [...(s.markers || [])].sort((a, b) => a.t - b.t); }

/** Add a marker at `t` seconds. A second one at the same moment is nudged out of the first's way rather than refused. */
export function addMarker(s, t, { name, emoji = "", color } = {}) {
  const list = s.markers || [];
  if (list.length >= MAX_MARKERS) return s;
  const n = list.length + 1;
  let at = Math.max(0, num(t, 0));
  while (list.some((m) => Math.abs(m.t - at) < 0.05)) at += 0.1;
  const m = { id: uid("m"), t: at, name: String(name || `Marker ${n}`).slice(0, 40), emoji: cleanEmoji(emoji),
              color: cleanColor(color, MARKER_COLORS[(n - 1) % MARKER_COLORS.length]) };
  return { ...s, markers: [...list, m] };
}

export function updateMarker(s, id, patch) {
  return { ...s, markers: (s.markers || []).map((m) => (m.id !== id ? m : {
    ...m, ...(patch.name !== undefined ? { name: String(patch.name).slice(0, 40) || m.name } : {}),
    ...(patch.emoji !== undefined ? { emoji: cleanEmoji(patch.emoji) } : {}),
    ...(patch.color !== undefined ? { color: cleanColor(patch.color, m.color) } : {}),
    ...(patch.t !== undefined ? { t: Math.max(0, num(patch.t, m.t)) } : {}),
  })) };
}

export function removeMarker(s, id) { return { ...s, markers: (s.markers || []).filter((m) => m.id !== id) }; }

/** The next marker after `t`, or the previous one before it (null at either end) — for jumping around a song. */
export function markerAfter(s, t) { return sortedMarkers(s).find((m) => m.t > t + 0.01) || null; }
export function markerBefore(s, t) { return [...sortedMarkers(s)].reverse().find((m) => m.t < t - 0.01) || null; }

export function cleanMarkers(raw) {
  return (Array.isArray(raw) ? raw : []).slice(0, MAX_MARKERS).filter((m) => m && Number.isFinite(Number(m.t))).map((m, i) => ({
    id: String(m.id || uid("m")), t: Math.max(0, num(m.t, 0)), name: String(m.name || `Marker ${i + 1}`).slice(0, 40),
    emoji: cleanEmoji(m.emoji), color: cleanColor(m.color, MARKER_COLORS[i % MARKER_COLORS.length]),
  }));
}

// ---- song sections (the arranger) ---------------------------------------------------------------
// Named stretches of the song: { id, name, start, end, color }, sorted, never overlapping. Moving them is arranger.js's job; the
// stored shape and its repair are here so every DAW opens a session that has them.
export const MAX_SECTIONS = 64;
export function cleanSections(raw) {
  const rows = (Array.isArray(raw) ? raw : []).slice(0, MAX_SECTIONS)
    .filter((x) => x && Number.isFinite(Number(x.start)) && Number.isFinite(Number(x.end)))
    .map((x, i) => ({ id: String(x.id || uid("sec")), name: String(x.name || `Section ${i + 1}`).slice(0, 40),
      start: Math.max(0, num(x.start, 0)), end: Math.max(0, num(x.end, 0)), color: cleanColor(x.color, COLORS[i % COLORS.length]) }))
    .filter((x) => x.end - x.start >= 0.1)
    .sort((a, b) => a.start - b.start);
  const out = [];
  for (const x of rows) { if (out.length && x.start < out.at(-1).end - 1e-6) continue; out.push(x); }           // an overlapping one is dropped, not guessed at
  return out;
}

// ---- reading ----------------------------------------------------------------------------------

export const playlistOf = (t) => t.playlists[clamp(t.active | 0, 0, t.playlists.length - 1)];
export const regionsOf = (t) => [...playlistOf(t).regions].sort((a, b) => a.at - b.at);
export const lenOf = (r) => r.out - r.in;
export const endOf = (r) => r.at + lenOf(r);
/** One beat, in seconds, at `at` (the tempo map's tempo there; bar 1's with no changes). */
export const beatSeconds = (s, at = 0) => 60 / tempoAt(s, at);
export const gridSeconds = (s, at = 0) => beatSeconds(s, at) * (GRIDS[s.grid] ?? 1);
export const lengthOf = (s) => s.tracks.reduce((m, t) => regionsOf(t).reduce((mm, r) => Math.max(mm, endOf(r)), m), 0);
export const regionCount = (s) => s.tracks.reduce((n, t) => n + t.playlists.reduce((m, p) => m + p.regions.length, 0), 0);

/** Where a region is: its track, playlist and index. Null when it is gone. */
export function findRegion(s, id) {
  for (const t of s.tracks) {
    const p = playlistOf(t);
    const r = p.regions.find((x) => x.id === id);
    if (r) return { track: t, playlist: p, region: r };
  }
  return null;
}

/** Tracks that are heard: solo wins, otherwise everything not muted. A Solo Safe track (Pro Tools) is not silenced by
 *  somebody else's solo — the reverb return or the click stays in while you solo a vocal — unless it is muted itself. */
export function audible(s) {
  const soloed = s.tracks.some((t) => t.solo);
  return s.tracks.filter((t) => (soloed ? t.solo || (t.soloSafe && !t.mute) : !t.mute));
}

/** "5|3|240" — bar | beat | tick (960 to a beat), 1-based like every DAW counter. */
export function barsBeats(s, sec) {
  const { bar, beat, tick } = barsBeatsOf(s, sec);
  return `${bar}|${beat}|${String(tick).padStart(3, "0")}`;
}

export const minSec = (sec, tenths = true) => {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${m}:${(tenths ? rest.toFixed(2) : Math.floor(rest).toString()).padStart(tenths ? 5 : 2, "0")}`;
};

/** Clock label for a ruler tick: 0:05, 1:30, 12:00 (sub-second steps get a tenth). */
export const clockLabel = (sec, tenths = false) => {
  const t = Math.max(0, sec);
  const m = Math.floor(t / 60);
  const r = t - m * 60;
  return `${m}:${tenths ? r.toFixed(1).padStart(4, "0") : String(Math.floor(r + 1e-6)).padStart(2, "0")}`;
};

/** The ruler's marks for a view `width` px wide at `zoom` px/s: bars (always), beats (once they are 14px apart),
 *  and clock ticks at the first "nice" step at least 60px apart. Pure, so it is tested. */
export function rulerTicks(s, zoom, width) {
  const end = width / zoom;
  // Bars and beats come from the tempo map, so a change of tempo or meter moves the lines after it. The thinning is set by the
  // SHORTEST bar on screen, so labels never crowd where the song speeds up.
  const allBars = barsBetween(s, 0, end, 4000);
  let shortest = Infinity;
  for (let i = 1; i < allBars.length; i++) shortest = Math.min(shortest, allBars[i].t - allBars[i - 1].t);
  if (!Number.isFinite(shortest)) shortest = beatSeconds(s) * s.meter;
  const barEvery = Math.max(1, Math.ceil(44 / (shortest * zoom)));
  const bars = allBars.filter((b) => (b.bar - 1) % barEvery === 0).slice(0, 2000).map((b) => ({ t: b.t, label: String(b.bar) }));
  const beats = [];
  const fastest = Math.min(...[0, end].map((t) => beatSeconds(s, t)), beatSeconds(s));
  if (fastest * zoom >= 14 && barEvery === 1) {
    for (const b of beatsBetween(s, 0, end, 8000)) {
      if (!b.down) beats.push({ t: b.t, label: beatSeconds(s, b.t) * zoom >= 30 ? `${b.bar}.${b.beat}` : "" });
    }
  }
  const NICE = [0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1800, 3600];
  const every = NICE.find((n) => n * zoom >= 60) || 3600;
  const clock = [];
  for (let i = 0; i * every <= end && clock.length < 2000; i++) clock.push({ t: i * every, label: clockLabel(i * every, every < 1) });
  return { bars, beats, clock };
}

export function snapTime(s, sec) {
  return Math.max(0, snapToGrid(s, sec, GRIDS[s.grid] ?? 1));
}
/** What a project is called when it is saved or exported: "Genre - Key - Name", leaving out what was not set. */
export const projectTitle = (s) => [s.genre, s.key, s.name].map((x) => String(x || "").trim()).filter(Boolean).join(" - ");

/** The time a click or a new marker lands on: the nearest grid line while Snap is on (the default), exactly where it was while it is off. */
export const snapIf = (s, sec) => (s.snap === false ? Math.max(0, sec) : snapTime(s, sec));

// The project's key, same twenty-four names as Instrumental ConnectZ and the key estimator, or "" for not set.
export const SESSION_KEYS = [
  ...["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"].map((k) => `${k} major`),
  ...["A", "E", "B", "F#", "C#", "G#", "Eb", "Bb", "F", "C", "G", "D"].map((k) => `${k} minor`),
];

// ---- writing ----------------------------------------------------------------------------------

const mapTrack = (s, id, fn) => ({ ...s, tracks: s.tracks.map((t) => (t.id === id ? fn(t) : t)) });
const mapPlaylist = (t, fn) => ({ ...t, playlists: t.playlists.map((p, i) => (i === t.active ? fn(p) : p)) });

/** Pack a track's regions end to end from the first one's start — what shuffle mode keeps true. */
function packed(regions) {
  const sorted = [...regions].sort((a, b) => a.at - b.at);
  let at = sorted.length ? sorted[0].at : 0;
  return sorted.map((r) => { const out = { ...r, at }; at += lenOf(r); return out; });
}
const settle = (s, regions) => (s.editMode === "shuffle" ? packed(regions) : regions);

export function setSession(s, patch) {
  const out = { ...s, ...patch };
  out.bpm = clamp(Math.round(num(out.bpm, BPM.default)), BPM.min, BPM.max);
  out.meter = clamp(Math.round(num(out.meter, 4)), 1, 12);
  out.tempos = cleanTempos(out.tempos);
  if (!EDIT_MODES.includes(out.editMode)) out.editMode = "slip";
  if (!(out.grid in GRIDS)) out.grid = "1/4";
  out.master = clamp(num(out.master, 0), GAIN_DB.min, GAIN_DB.max);
  out.masterInserts = Array.isArray(out.masterInserts) ? out.masterInserts.slice(0, 8) : [];
  out.buses = cleanBuses(out.buses);     // the master track's own effects
  if ((out.tracks || []).some((t) => t.out)) out.tracks = out.tracks.map((t) => { if (!t.out || out.buses.some((b) => b.stack && b.id === t.out)) return t; const { out: _gone, ...rest } = t; return rest; });   // an output only names a stack that exists
  out.name = String(out.name || "Untitled session").slice(0, 60);
  out.key = SESSION_KEYS.includes(out.key) ? out.key : "";
  out.snap = out.snap !== false;
  out.genre = String(out.genre || "").trim().slice(0, 60);
  out.vca = cleanVca(out.vca);
  out.soloMode = out.soloMode in SOLO_MODES ? out.soloMode : "sip";
  out.overlap = out.overlap === "top" ? "top" : "mix";      // see overlap.js: a session from before the setting keeps "mix"
  out.skills = [...new Set((Array.isArray(out.skills) ? out.skills : []).map((k) => String(k).slice(0, 60)).filter(Boolean))].slice(0, MAX_PROJECT_SKILLS);
  return out;
}

/** Add a track — unless the session already holds `cap` (the tier's count; null/undefined = no tier ceiling). */
export function addTrack(s, name, cap) {
  if (s.tracks.length >= Math.min(MAX_TRACKS, cap ?? MAX_TRACKS)) return s;
  return { ...s, tracks: [...s.tracks, newTrack(s.tracks.length + 1, name)] };
}

/** Why this track cannot be cloned right now, as a code, or "" when it can: "gone" (no such track), "cap" (the tier's count is full:
 *  a clone is one more track, so it has the same ceiling as adding one), "clips" (no room for the copies of its clips). The Clone
 *  button and cloneTrack both read this one rule, so a control that looks live is never a refusal waiting to happen. */
export function cloneBlockedBy(s, id, cap) {
  const t = s.tracks.find((x) => x.id === id);
  if (!t) return "gone";
  if (s.tracks.length >= Math.min(MAX_TRACKS, cap ?? MAX_TRACKS)) return "cap";
  const take = t.playlists[t.active] || t.playlists[0];
  if (regionCount(s) + (take?.regions.length || 0) > MAX_REGIONS) return "clips";
  return "";
}

/** The name a copy gets: the original's name with " (clone)", or " (clone 2)", " (clone 3)"… when that name is already taken, so two
 *  copies are never indistinguishable in the list. A copy of a copy keeps the original's name rather than stacking suffixes. */
export function cloneName(s, name) {
  const base = String(name || "Track").replace(/ \(clone( \d+)?\)$/, "").slice(0, 30);
  const taken = new Set(s.tracks.map((x) => x.name));
  let out = `${base} (clone)`;
  for (let k = 2; taken.has(out) && k < 1000; k += 1) out = `${base} (clone ${k})`;
  return out.slice(0, 40);
}

/** A copy of a track, placed straight after it. The copy takes the take that plays: its clips get new ids over the same audio, so
 *  the copy sounds exactly like the take did. Its effects and automation are copied with their own ids, and its fader and pan too.
 *  The other takes stay with the original. The copy starts unarmed and unsoloed, and it leaves any track group, so muting the copy
 *  does not mute the original. Muting the copy keeps the original audible, which is how an old verse stays as a backup while a new
 *  one is recorded. Refused (the session comes back unchanged) when cloneBlockedBy says why. */
export function cloneTrack(s, id, cap) {
  if (cloneBlockedBy(s, id, cap)) return s;
  const i = s.tracks.findIndex((t) => t.id === id);
  const t = s.tracks[i];
  const take = t.playlists[t.active] || t.playlists[0];
  const copy = {
    ...t,
    id: uid("t"),
    name: cloneName(s, t.name),
    color: COLORS[s.tracks.length % COLORS.length],
    group: "",
    armed: false,
    solo: false,
    inserts: (t.inserts || []).map((x) => ({ ...x, id: uid("i") })),
    auto: JSON.parse(JSON.stringify(t.auto || {})),
    playlists: [{ id: uid("p"), name: take?.name || "Take 1", regions: (take?.regions || []).map((r) => ({ ...r, id: uid("r") })) }],
    active: 0,
  };
  return { ...s, tracks: [...s.tracks.slice(0, i + 1), copy, ...s.tracks.slice(i + 1)] };
}

export function removeTrack(s, id) {
  if (s.tracks.length <= 1) return s;
  return pruneSources({ ...s, tracks: s.tracks.filter((t) => t.id !== id) });
}

export function moveTrack(s, id, dir) {
  const i = s.tracks.findIndex((t) => t.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= s.tracks.length) return s;
  const tracks = [...s.tracks];
  [tracks[i], tracks[j]] = [tracks[j], tracks[i]];
  return { ...s, tracks };
}

/** Replace one automation lane of a track (see automation.js for how a lane is made and edited). */
export function setAuto(s, id, param, lane) {
  if (!PARAMS[param]) return s;
  return mapTrack(s, id, (t) => ({ ...t, auto: { ...(t.auto || {}), [param]: cleanLane(param, lane) } }));
}

export const GROUPS = ["A", "B", "C", "D"];
/** A change to one track, carried to every track in its group (Pro Tools' track groups): a volume move moves them all by the
 *  same number of dB (so their balance is kept), and mute and solo are set to the same value. Everything else, and a track
 *  in no group, changes alone. */
export function setTrackGrouped(s, id, patch) {
  const t = s.tracks.find((x) => x.id === id);
  if (!t || !t.group || !GROUPS.includes(t.group)) return setTrack(s, id, patch);
  const mates = s.tracks.filter((x) => x.group === t.group);
  let out = setTrack(s, id, patch);
  const linked = {};
  if (patch.mute !== undefined) linked.mute = !!patch.mute;
  if (patch.solo !== undefined) linked.solo = !!patch.solo;
  const delta = patch.gain !== undefined ? num(patch.gain, 0) - num(t.gain, 0) : 0;
  for (const m of mates) {
    if (m.id === id) continue;
    const p2 = { ...linked };
    if (delta) p2.gain = (m.gain || 0) + delta;
    if (Object.keys(p2).length) out = setTrack(out, m.id, p2);
  }
  return out;
}

// ---- VCA masters (Pro Tools): one fader per group that moves every track in it by the same dB, carrying no sound itself ----
// A VCA is not a bus: nothing is summed through it, so each track keeps its own effects, sends and meter, and the balance
// between them is untouched. It also scales a track's volume automation, as Pro Tools' VCA does, so a ride written on a track
// rides on top of the group's level. A group with no VCA move stores nothing.
export const VCA_DB = { min: GAIN_DB.min, max: GAIN_DB.max };
export const FADER_SUM = { min: -120, max: 24 };     // a track fader plus its VCA: +12 and +12 is the loudest a track can be pushed
export function cleanVca(raw) {
  const out = {};
  if (raw && typeof raw === "object") for (const g of GROUPS) {
    const n = clamp(Math.round(num(raw[g], 0) * 10) / 10, VCA_DB.min, VCA_DB.max);
    if (n) out[g] = n;
  }
  return out;
}
export const vcaDb = (s, t) => (t && GROUPS.includes(t.group) ? num(s.vca?.[t.group], 0) : 0);
/** What a track's fader actually plays at: its own dB plus its group's VCA. */
export const faderDb = (s, t) => clamp(num(t.gain, 0) + vcaDb(s, t), FADER_SUM.min, FADER_SUM.max);
export function setVca(s, group, db) {
  if (!GROUPS.includes(group)) return s;
  return { ...s, vca: cleanVca({ ...(s.vca || {}), [group]: db }) };
}
/** The groups that have tracks in them — the VCA faders worth drawing. */
export const vcaGroups = (s) => GROUPS.filter((g) => s.tracks.some((t) => t.group === g));

// ---- Solo modes: Solo In Place, AFL, PFL ----
// In Place is the mix with the others muted (buses, master effects and master fader still in). AFL (after-fader listen) and PFL
// (pre-fader listen) take the soloed tracks OUT of the mix to the speakers alone: AFL as they leave their fader and pan, PFL as they
// leave their effects, before the fader, centred. They are for LISTENING only — a bounce, a freeze and stems are always the mix.
export const SOLO_MODES = {
  sip: { label: "In place", why: "Solo mutes everything else; you hear the soloed tracks through the buses and the master, as in the mix." },
  afl: { label: "AFL", why: "After-fader listen: the soloed tracks alone, after their fader and pan, with no buses or master effects." },
  pfl: { label: "PFL", why: "Pre-fader listen: the soloed tracks alone, after their effects but before the fader, centred — the level the fader is working with." },
};
/** Null when the speakers carry the mix; otherwise { mode, ids } — the tracks heard on their own. */
export function listening(s) {
  const mode = s.soloMode in SOLO_MODES ? s.soloMode : "sip";
  if (mode === "sip") return null;
  const ids = s.tracks.filter((t) => t.solo).map((t) => t.id);
  return ids.length ? { mode, ids: new Set(ids) } : null;
}

export const MAX_BUSES = 4;
/** A track's send amounts: { busId: 0-100 }, only for real numbers above 0. */
export function cleanSends(raw) {
  const out = {};
  if (raw && typeof raw === "object") for (const [k, v] of Object.entries(raw)) { const n = clamp(Math.round(num(v, 0)), 0, 100); if (n > 0) out[String(k).slice(0, 24)] = n; }
  return out;
}
/** The send buses: shared effects (a reverb, a delay) that several tracks feed by an amount. */
export function cleanBuses(raw) {
  return (Array.isArray(raw) ? raw : []).slice(0, MAX_BUSES).map((b, i) => ({
    id: String(b?.id || `bus${i + 1}`).slice(0, 24), name: String(b?.name || `Bus ${i + 1}`).slice(0, 24),
    inserts: Array.isArray(b?.inserts) ? b.inserts.slice(0, 8) : [], level: clamp(num(b?.level, 0), GAIN_DB.min, GAIN_DB.max),
    ...(b?.stack ? { stack: true } : {}),      // a summing stack: tracks are routed INTO it instead of the master (their output), not sent to by an amount
  }));
}

export function setTrack(s, id, patch) {
  return mapTrack(s, id, (t) => {
    const out = { ...t, ...patch };
    out.gain = clamp(num(out.gain, 0), GAIN_DB.min, GAIN_DB.max);
    out.pan = clamp(num(out.pan, 0), -1, 1);
    out.name = String(out.name || t.name).slice(0, 40);
    out.color = cleanColor(out.color, t.color);
    out.emoji = cleanEmoji(out.emoji);
    out.recMode = cleanRecMode(out.recMode);
    out.input = cleanInput(out.input);
    out.sends = cleanSends(out.sends);
    out.group = GROUPS.includes(out.group) ? out.group : "";
    if ("out" in out) { out.out = String(out.out || "").slice(0, 24); if (!out.out) delete out.out; }   // the summing stack this track plays through (checked against the buses in setSession)
    if ("recSafe" in out) { out.recSafe = !!out.recSafe; if (out.recSafe) out.armed = false; }
    if (out.frozen) out.armed = false;
    if ("soloSafe" in out) out.soloSafe = !!out.soloSafe;
    if ("semis" in out) out.semis = clamp(Math.round(num(out.semis, 0) * 100) / 100, -12, 12);   // pitch, to a hundredth of a semitone
    if ("by" in out) { const by = cleanBy(out.by); if (by) out.by = by; else delete out.by; }      // who made it (partby.js): a declaration, confirmed on the server
    return out;
  });
}

/** Arm or disarm one track. Several may be armed at once — a band, or an interface's channels — as
 *  long as each records its own input (`inputClash` says when two would record the same sound). */
export function armTrack(s, id) {
  // Rec Safe (Pro Tools): a track marked safe cannot be armed, so a finished take cannot be recorded over by a stray R.
  // A frozen track cannot be armed either: a take recorded onto the printed copy would not come back with Unfreeze.
  return { ...s, tracks: s.tracks.map((t) => (t.id === id && !t.recSafe && !t.frozen ? { ...t, armed: !t.armed } : t)) };
}

export const armedTrack = (s) => s.tracks.find((t) => t.armed) || null;
export const armedTracks = (s) => s.tracks.filter((t) => t.armed);

/** Two armed tracks on the same input (same device, overlapping channel) would be two copies of one
 *  take: the pair, so the screen can say which, or null. Left and right of one device do not clash. */
export function inputClash(tracks) {
  for (let i = 0; i < tracks.length; i++) for (let j = i + 1; j < tracks.length; j++) {
    const a = cleanInput(tracks[i].input), b = cleanInput(tracks[j].input);
    if (a.device !== b.device) continue;
    if (a.channel === "both" || b.channel === "both" || a.channel === b.channel) return [tracks[i], tracks[j]];
  }
  return null;
}

/** Register a source (a decoded file or a recording) so regions can point at it. */
export function addSource(s, { id, name, duration, channels = 2, rate = 48000 }) {
  return { ...s, sources: { ...s.sources, [id]: { name: String(name || "Audio").slice(0, 80), duration: num(duration, 0), channels, rate } } };
}

/** Drop sources no region on any playlist points at — a deleted take should not haunt the session. */
export function pruneSources(s) {
  const used = new Set(padSounds(s));        // a launcher pad is a clip of its own, wherever else its recording is used
  s.tracks.forEach((t) => t.playlists.forEach((p) => p.regions.forEach((r) => used.add(r.src))));
  // A scratch pad holds a whole arrangement, so the sound it plays must outlive edits to the live one.
  (Array.isArray(s.pads) ? s.pads : []).forEach((pd) => (pd?.snap?.tracks || []).forEach((tr) => (tr.playlists || []).forEach((pl) => (pl.regions || []).forEach((r) => used.add(r.src)))));
  const sources = Object.fromEntries(Object.entries(s.sources).filter(([k]) => used.has(k)));
  return { ...s, sources };
}

/** A whole source as a region on a track's active playlist. */
export function addRegion(s, trackId, { src, at = 0, name, midi = null }) {
  const source = s.sources[src];
  if (!source || regionCount(s) >= MAX_REGIONS) return s;
  const start = s.editMode === "grid" ? snapTime(s, at) : Math.max(0, at);
  const r = { id: uid("r"), src, name: String(name || source.name).slice(0, 80), at: start, in: 0, out: source.duration, gain: 0, fadeIn: 0, fadeOut: 0 };
  { const m = cleanMidiClip(midi); if (m) r.midi = { ...m, src }; }
  return mapTrack(s, trackId, (t) => mapPlaylist(t, (p) => ({ ...p, regions: settle(s, [...p.regions, r]) })));
}

/** Move a region in time (and optionally to another track's active playlist). */
export function moveRegion(s, id, at, toTrack) {
  const hit = findRegion(s, id);
  if (!hit) return s;
  const start = s.editMode === "grid" ? snapTime(s, at) : Math.max(0, num(at, hit.region.at));
  const moved = { ...hit.region, at: start };
  const dest = toTrack && toTrack !== hit.track.id && s.tracks.some((t) => t.id === toTrack) ? toTrack : hit.track.id;
  let out = mapTrack(s, hit.track.id, (t) => mapPlaylist(t, (p) => ({ ...p, regions: p.regions.filter((r) => r.id !== id) })));
  out = mapTrack(out, dest, (t) => mapPlaylist(t, (p) => ({ ...p, regions: settle(s, [...p.regions, moved]) })));
  if (dest !== hit.track.id && s.editMode === "shuffle") {
    out = mapTrack(out, hit.track.id, (t) => mapPlaylist(t, (p) => ({ ...p, regions: packed(p.regions) })));
  }
  return out;
}

/** Trim an edge to timeline time `t`. The source's own length is the limit — a region cannot play audio that isn't there. */
export function trimRegion(s, id, edge, t) {
  const hit = findRegion(s, id);
  if (!hit) return s;
  const r = hit.region;
  const dur = s.sources[r.src]?.duration ?? r.out;
  const time = s.editMode === "grid" ? snapTime(s, t) : t;
  let next;
  if (edge === "start") {
    const shift = clamp(time - r.at, -r.in, lenOf(r) - MIN_LEN);
    next = { ...r, at: r.at + shift, in: r.in + shift };
  } else {
    next = { ...r, out: clamp(r.in + (time - r.at), r.in + MIN_LEN, dur) };
  }
  next.fadeIn = Math.min(next.fadeIn, lenOf(next));
  next.fadeOut = Math.min(next.fadeOut, lenOf(next) - next.fadeIn);
  return mapTrack(s, hit.track.id, (tr) => mapPlaylist(tr, (p) => ({ ...p, regions: settle(s, p.regions.map((x) => (x.id === id ? next : x))) })));
}

/** Split at timeline time `t` into two regions that play exactly what the one did. */
export function splitRegion(s, id, t) {
  const hit = findRegion(s, id);
  if (!hit) return s;
  const r = hit.region;
  if (t <= r.at + MIN_LEN || t >= endOf(r) - MIN_LEN || regionCount(s) >= MAX_REGIONS) return s;
  const cut = r.in + (t - r.at);
  const a = { ...r, out: cut, fadeOut: 0 };
  const b = { ...r, id: uid("r"), at: t, in: cut, fadeIn: 0 };
  return mapTrack(s, hit.track.id, (tr) => mapPlaylist(tr, (p) => ({ ...p, regions: p.regions.flatMap((x) => (x.id === id ? [a, b] : [x])) })));
}

export function updateRegion(s, id, patch) {
  const hit = findRegion(s, id);
  if (!hit) return s;
  const r = { ...hit.region, ...patch };
  r.name = String(r.name || "").slice(0, 80);
  if ("by" in r) { const by = cleanBy(r.by); if (by) r.by = by; else delete r.by; }
  if ("midi" in r) { const m = cleanMidiClip(r.midi); if (m) r.midi = m; else delete r.midi; }
  r.gain = clamp(num(r.gain, 0), GAIN_DB.min, GAIN_DB.max);
  r.at = Math.max(0, num(r.at, hit.region.at));
  const len = lenOf(r);
  r.fadeIn = clamp(num(r.fadeIn, 0), 0, Math.min(FADE_MAX, len));
  r.fadeOut = clamp(num(r.fadeOut, 0), 0, Math.min(FADE_MAX, len - r.fadeIn));
  return mapTrack(s, hit.track.id, (tr) => mapPlaylist(tr, (p) => ({ ...p, regions: settle(s, p.regions.map((x) => (x.id === id ? r : x))) })));
}

export function removeRegion(s, id) {
  const hit = findRegion(s, id);
  if (!hit) return s;
  return pruneSources(mapTrack(s, hit.track.id, (tr) => mapPlaylist(tr, (p) => ({ ...p, regions: settle(s, p.regions.filter((x) => x.id !== id)) }))));
}

/** A copy placed straight after the original — the Pro Tools "duplicate" move. */
export function duplicateRegion(s, id) {
  const hit = findRegion(s, id);
  if (!hit || regionCount(s) >= MAX_REGIONS) return s;
  const copy = { ...hit.region, id: uid("r"), at: endOf(hit.region) };
  return mapTrack(s, hit.track.id, (tr) => mapPlaylist(tr, (p) => ({ ...p, regions: settle(s, [...p.regions, copy]) })));
}

/** Lay `times` more copies of a clip end to end after it (Mixcraft's "# Loops"): a bar of beat becomes a verse's worth. */
export function repeatRegion(s, id, times) {
  const hit = findRegion(s, id);
  const n = Math.max(0, Math.min(64, Math.floor(Number(times) || 0)));
  if (!hit || !n) return s;
  const len = endOf(hit.region) - hit.region.at;
  if (!(len > 0)) return s;
  const room = Math.max(0, MAX_REGIONS - regionCount(s));
  const copies = Array.from({ length: Math.min(n, room) }, (_, k) => ({ ...hit.region, id: uid("r"), at: hit.region.at + len * (k + 1) }));
  if (!copies.length) return s;
  return mapTrack(s, hit.track.id, (tr) => mapPlaylist(tr, (p) => ({ ...p, regions: settle(s, [...p.regions, ...copies]) })));
}

/** Heal Separation (Pro Tools): rejoin a clip with the neighbours it was split from. Two clips heal only when nothing
 *  would change by joining them — the same recording (and the same key), the second picking up exactly where the first
 *  stops in the source AND on the timeline, at the same gain. So it never joins two takes that merely sit side by side, and
 *  healing is the exact undo of splitting. Returns the new session, how many joins were made and the id of the whole clip. */
export function healRegions(s, id) {
  const hit = findRegion(s, id);
  if (!hit) return { session: s, joined: 0, id };
  const list = hit.playlist.regions.slice().sort((a, b) => a.at - b.at);
  const joins = (a, b) => a.src === b.src && (a.orig || null) === (b.orig || null) && (a.semis || 0) === (b.semis || 0)
    && a.gain === b.gain && Math.abs(b.in - a.out) < 0.002 && Math.abs(b.at - endOf(a)) < 0.002;
  let i = list.findIndex((x) => x.id === id);
  while (i > 0 && joins(list[i - 1], list[i])) i--;          // start from the first piece of the chain
  let head = list[i], joined = 0;
  while (i + 1 < list.length && joins(head, list[i + 1])) {
    const next = list[i + 1];
    head = { ...head, out: next.out, fadeOut: next.fadeOut };
    list.splice(i, 2, head);
    joined++;
  }
  if (!joined) return { session: s, joined: 0, id };
  return { session: mapTrack(s, hit.track.id, (tr) => mapPlaylist(tr, (p) => ({ ...p, regions: settle(s, list) }))), joined, id: head.id };
}

/** Cut one clip at every time in `times` (timeline seconds) — Separate at transients, bar lines, whatever the caller found.
 *  Times outside the clip, or so close to an edge or each other that they would leave a click, are skipped. */
export function splitAtTimes(s, id, times) {
  let cur = s, made = 0;
  const hit = findRegion(s, id);
  if (!hit) return { session: s, count: 0 };
  const track = hit.track.id;
  for (const t of [...times].sort((a, b) => a - b)) {
    const piece = findTrackRegionAt(cur, track, t);
    if (!piece) continue;
    const next = splitRegion(cur, piece.id, t);
    if (next !== cur) { cur = next; made++; }
  }
  return { session: cur, count: made };
}
/** Beat Detective's Conform (Pro Tools): cut one clip at its hits and move each hit toward the nearest grid line. `hits` are
 *  timeline seconds inside the clip (transients.js finds them). `strength` 0..1 is how far each hit moves (1 = onto the line,
 *  0.5 = half way, so some feel is kept); a hit already within `exclude` of a grid step (a fraction, 0..0.5) is left alone.
 *  The clip's own start stays where it is — conform moves the hits inside it.
 *  Edit smoothing, so the cuts are not heard: each piece starts `xf` before its hit with a fade-in that ends ON the hit (the attack
 *  is never faded), and the piece before runs on to meet it with a fade-out over the same stretch. A piece never plays past the
 *  start of the next hit in the recording, so widening a gap can never bring a hit in twice (a flam): a gap wider than the sound
 *  before the next hit is left as a short silence. Needs Slip or Grid (Shuffle would pack the pieces back together).
 *  Returns { session, made, moved, kept, pieces, maxShift } or { session, made: false, why }. */
export const CONFORM_XF = 0.005;
export function conformRegion(s, id, hits, { strength = 1, exclude = 0, xf = CONFORM_XF } = {}) {
  const hit = findRegion(s, id);
  if (!hit) return { session: s, made: false, why: "gone" };
  if (s.editMode === "shuffle") return { session: s, made: false, why: "shuffle" };
  const r = hit.region;
  const end = endOf(r);
  const minGap = Math.max(MIN_LEN, 2 * xf);
  const times = [...new Set((hits || []).map(Number).filter(Number.isFinite))].sort((a, b) => a - b)
    .filter((t) => t - r.at >= minGap && end - t >= minGap);
  if (!times.length) return { session: s, made: false, why: "no-hits" };
  if (regionCount(s) + times.length > MAX_REGIONS) return { session: s, made: false, why: "full" };
  const k = clamp(num(strength, 1), 0, 1), exFrac = clamp(num(exclude, 0), 0, 0.5);
  // Where each hit goes. A move that would cross the hit before it (or crowd it) is not made.
  const plan = [];
  let prev = r.at, moved = 0, kept = 0, maxShift = 0;
  for (const h of times) {
    const line = snapTime(s, h);                                       // the tempo map's grid, so a tempo change moves the lines
    let to = Math.abs(line - h) <= exFrac * gridSeconds(s, h) ? h : h + k * (line - h);
    if (!(to - prev >= minGap)) to = h;
    if (!(to - prev >= minGap)) continue;                      // too close to the hit before it even unmoved: no cut here
    if (Math.abs(to - h) > 1e-6) { moved++; maxShift = Math.max(maxShift, Math.abs(to - h)); } else kept++;
    plan.push({ src: r.in + (h - r.at), to: Math.round(to * 1e6) / 1e6 });
    prev = to;
  }
  if (!moved) return { session: s, made: false, why: "on-grid", kept };
  const pieces = [];
  const starts = [{ src: r.in, to: r.at }, ...plan];
  for (let i = 0; i < starts.length; i++) {
    const cur = starts[i], next = starts[i + 1];
    const first = i === 0, last = !next;
    const pre = first ? 0 : Math.min(xf, cur.src - r.in);           // a little of the recording before the hit, for the fade-in
    const inn = cur.src - pre, at = cur.to - pre;
    let out;
    if (last) out = r.out;
    else out = Math.min(next.src, inn + (next.to - at));             // run on to meet the next piece, never past the next hit
    if (!(out - inn >= MIN_LEN)) return { session: s, made: false, why: "crowded" };
    const reaches = !last && Math.abs(at + (out - inn) - next.to) < 1e-6;
    pieces.push({
      ...r, id: first ? r.id : uid("r"), at: Math.max(0, at), in: inn, out,
      fadeIn: first ? r.fadeIn : pre, fadeOut: last ? r.fadeOut : (reaches ? Math.min(xf, out - inn) : Math.min(xf, (out - inn) / 2)),
    });
  }
  const others = hit.playlist.regions.filter((x) => x.id !== r.id);
  const session = mapTrack(s, hit.track.id, (tr) => mapPlaylist(tr, (p) => ({ ...p, regions: settle(s, [...others, ...pieces]) })));
  return { session, made: true, moved, kept, pieces: pieces.length, maxShift };
}

const findTrackRegionAt = (s, trackId, t) => {
  const tr = s.tracks.find((x) => x.id === trackId);
  return tr ? playlistOf(tr).regions.find((r) => t > r.at && t < endOf(r)) : null;
};

/** Crossfade (Pro Tools) the selected clip into the one it meets — the next one if it touches or overlaps it, else the previous. A
 *  crossfade needs audio from BOTH sides, so where the clips only butt together (a cut) it borrows from each clip's own recording
 *  beyond its edge, centred on the cut, as far as that recording goes. Where they already overlap, the whole overlap is crossfaded.
 *  `length` is the length wanted, in seconds; `curve` "power" suits two different sounds, "linear" two copies of one.
 *  Returns { session, made, length } or { session, made: false, why }. Needs Slip or Grid: Shuffle packs clips end to end. */
export function crossfadeRegions(s, id, { length = 0.05, curve = "power" } = {}) {
  const hit = findRegion(s, id);
  if (!hit) return { session: s, made: false, why: "gone" };
  if (s.editMode === "shuffle") return { session: s, made: false, why: "shuffle" };
  const list = hit.playlist.regions.slice().sort((a, b) => a.at - b.at);
  const i = list.findIndex((r) => r.id === id);
  const TOUCH = 0.005;
  let A, B;
  if (list[i + 1] && list[i + 1].at <= endOf(list[i]) + TOUCH) { A = list[i]; B = list[i + 1]; }
  else if (list[i - 1] && endOf(list[i - 1]) >= list[i].at - TOUCH) { A = list[i - 1]; B = list[i]; }
  else return { session: s, made: false, why: "alone" };
  const want = clamp(num(length, 0.05), 0.002, FADE_MAX);
  const overlap = Math.max(0, endOf(A) - B.at);
  let a = A, b = B;
  if (overlap < want) {
    const need = want - overlap;
    const room = Math.max(0, (s.sources[A.src]?.duration ?? A.out) - A.out);   // recording left after A's end
    let eB = Math.min(B.in, need / 2);
    const eA = Math.min(room, need - eB);
    eB = Math.min(B.in, need - eA);
    a = { ...A, out: A.out + eA };
    b = { ...B, at: B.at - eB, in: B.in - eB };
  }
  const xf = Math.min(endOf(a) - b.at, lenOf(a) - a.fadeIn, lenOf(b) - b.fadeOut);
  if (!(xf > 0.001)) return { session: s, made: false, why: "no-audio" };
  const A2 = { ...a, fadeOut: xf, ...(curve === "power" ? { curve: "power" } : { curve: undefined }) };
  const B2 = { ...b, fadeIn: xf, ...(curve === "power" ? { curve: "power" } : { curve: undefined }) };
  if (curve !== "power") { delete A2.curve; delete B2.curve; }
  const next = list.map((r) => (r.id === A.id ? A2 : r.id === B.id ? B2 : r));
  return { session: mapTrack(s, hit.track.id, (tr) => mapPlaylist(tr, (p) => ({ ...p, regions: next }))), made: true, length: xf };
}

/** Ripple delete: take the stretch [from, to) out of the song and close the gap. On every track in `trackIds` (null = all), on EVERY take
 *  (so a track's takes stay lined up), a clip inside the stretch goes, a clip across an edge is trimmed to what is outside it, and
 *  everything after moves earlier by the length removed. Markers, song sections, automation points on those tracks and the loop go
 *  with it: a point inside the stretch is moved to its start, one after it is shifted. Nothing is touched outside `trackIds`, so a
 *  ripple on one track alone leaves the others where they were. Returns { session, removed, shifted, length } or { session, made: false }. */
export function rippleDelete(s, { from, to, trackIds = null } = {}) {
  const a = Math.max(0, num(from, NaN)), b = num(to, NaN);
  if (!Number.isFinite(a) || !Number.isFinite(b) || b - a < 0.005) return { session: s, made: false };
  const d = b - a;
  const pull = (t) => (t <= a ? t : t >= b ? t - d : a);
  const scoped = (t) => !trackIds || trackIds.includes(t.id);
  let removed = 0, shifted = 0;
  const tracks = s.tracks.map((t) => {
    if (!scoped(t)) return t;
    const playlists = t.playlists.map((p) => {
      const out = [];
      for (const r of p.regions) {
        const e = endOf(r);
        if (e <= a) { out.push(r); continue; }
        if (r.at >= b) { out.push({ ...r, at: r.at - d }); shifted++; continue; }
        if (r.at >= a && e <= b) { removed++; continue; }
        const left = r.at < a ? { ...r, out: r.in + (a - r.at), fadeOut: 0 } : null;
        const right = e > b ? { ...r, id: left ? uid("r") : r.id, at: a, in: r.in + (b - r.at), fadeIn: 0 } : null;
        if (left) out.push(left);
        if (right) out.push(right);
      }
      return { ...p, regions: out.filter((r) => lenOf(r) > MIN_LEN) };
    });
    const auto = {};
    for (const [k, lane] of Object.entries(t.auto || {})) {
      const pts = (lane.points || []).filter((q) => !(q.t > a && q.t < b)).map((q) => ({ ...q, t: q.t >= b ? q.t - d : q.t }));
      auto[k] = { ...lane, points: pts };
    }
    return { ...t, playlists, auto };
  });
  const sections = (s.sections || []).map((x) => ({ ...x, start: pull(x.start), end: pull(x.end) })).filter((x) => x.end - x.start >= 0.1);
  const markers = (s.markers || []).map((m) => ({ ...m, t: pull(m.t) }));
  const loop = s.loop && s.loop.end > s.loop.start ? { ...s.loop, start: pull(s.loop.start), end: pull(s.loop.end) } : s.loop;
  const next = pruneSources({ ...s, tracks, sections, markers, ...(loop ? { loop } : {}) });
  return { session: next, made: true, removed, shifted, length: d };
}

/** Which clips a Consolidate covers on a track's playing take: the ones that touch [from, to] (no range = all of them), and how
 *  far they reach. Null when there is nothing to consolidate. */
export function consolidateSpan(s, trackId, { from = null, to = null } = {}) {
  const t = s.tracks.find((x) => x.id === trackId);
  if (!t) return null;
  const lo = from == null ? -Infinity : from, hi = to == null ? Infinity : to;
  const hit = playlistOf(t).regions.filter((r) => endOf(r) > lo && r.at < hi);
  if (!hit.length) return null;
  return { ids: hit.map((r) => r.id), start: Math.min(...hit.map((r) => r.at)), end: Math.max(...hit.map(endOf)) };
}

/** Consolidate (Pro Tools): `ids` become ONE clip made from `meta`, a recording the caller rendered from them (their gain, fades
 *  and pitch, no effects). It sits where the first of them began and the clips it replaces leave the take; Undo brings them back. */
export function consolidateRegions(s, trackId, ids, meta) {
  const t = s.tracks.find((x) => x.id === trackId);
  const gone = new Set(ids);
  if (!t || !playlistOf(t).regions.some((r) => gone.has(r.id))) return s;
  const cur = addSource(s, { id: meta.id, name: meta.name, duration: meta.duration, channels: meta.channels, rate: meta.rate });
  if (!cur.sources[meta.id]) return s;
  const clip = { id: uid("r"), src: meta.id, name: String(meta.name).slice(0, 80), at: Math.max(0, meta.at), in: 0, out: meta.duration, gain: 0, fadeIn: 0, fadeOut: 0 };
  return pruneSources(mapTrack(cur, trackId, (tr) => mapPlaylist(tr, (p) => ({ ...p, regions: settle(cur, [...p.regions.filter((r) => !gone.has(r.id)), clip]) }))));
}

/** Freeze (Pro Tools): the track's sound, effects included, printed to one clip on a new "Frozen" take, and the effects set aside so
 *  nothing is processed twice. The fader, pan and automation stay live. The original take and effects are kept, so Unfreeze is exact.
 *  `meta` is the rendered recording: {id, name, duration, channels, rate, at}. */
export function freezeTrack(s, trackId, meta) {
  const t = s.tracks.find((x) => x.id === trackId);
  if (!t || t.frozen || t.playlists.length >= MAX_PLAYLISTS || !playlistOf(t).regions.length) return s;
  const cur = addSource(s, { id: meta.id, name: meta.name, duration: meta.duration, channels: meta.channels, rate: meta.rate });
  if (!cur.sources[meta.id]) return s;
  const to = uid("p"), from = playlistOf(t).id;
  const pl = { id: to, name: "Frozen", regions: [{ id: uid("r"), src: meta.id, name: `${t.name} (frozen)`.slice(0, 80), at: Math.max(0, meta.at), in: 0, out: meta.duration, gain: 0, fadeIn: 0, fadeOut: 0 }] };
  return mapTrack(cur, trackId, (tr) => ({ ...tr, playlists: [...tr.playlists, pl], active: tr.playlists.length, frozen: { from, to, inserts: tr.inserts || [] }, inserts: [], armed: false }));
}

/** Unfreeze: the original take and effects come back exactly, and the printed copy goes. Effects added while it was frozen are kept after them. */
export function unfreezeTrack(s, trackId) {
  const t = s.tracks.find((x) => x.id === trackId);
  if (!t || !t.frozen) return s;
  const { from, to, inserts } = t.frozen;
  const playlists = t.playlists.filter((p) => p.id !== to);
  const { frozen, ...rest } = t;
  void frozen;
  return pruneSources(mapTrack(s, trackId, () => ({ ...rest, playlists, active: Math.max(0, playlists.findIndex((p) => p.id === from)), inserts: [...inserts, ...(t.inserts || [])].slice(0, 8) })));
}

/** Commit (Pro Tools): keep the printed sound for good. The track is no longer frozen — there is nothing to thaw — and the effects it
 *  was printed through are gone from it. The take it was printed from stays as "Before commit", so the notes are never lost. */
export function commitTrack(s, trackId) {
  const t = s.tracks.find((x) => x.id === trackId);
  if (!t || !t.frozen) return s;
  const { from } = t.frozen;
  const { frozen, ...rest } = t;
  void frozen;
  return mapTrack(s, trackId, () => ({ ...rest, playlists: t.playlists.map((p) => (p.id === from ? { ...p, name: "Before commit" } : p)) }));
}

/** Replace one clip with the pieces of it worth keeping (Strip Silence). `segments` are {from, to} in seconds of the SOURCE;
 *  each piece stays exactly where it was on the timeline, so the gaps between them are real gaps. */
export function stripRegion(s, id, segments) {
  const hit = findRegion(s, id);
  if (!hit) return s;
  const r = hit.region;
  const pieces = (segments || []).map((g) => ({ from: Math.max(r.in, g.from), to: Math.min(r.out, g.to) })).filter((g) => g.to - g.from >= MIN_LEN);
  if (!pieces.length || regionCount(s) - 1 + pieces.length > MAX_REGIONS) return s;
  const made = pieces.map((g, i) => ({
    ...r, id: i === 0 ? r.id : uid("r"), at: r.at + (g.from - r.in), in: g.from, out: g.to,
    fadeIn: g.from > r.in ? Math.min(0.01, (g.to - g.from) / 2) : r.fadeIn, fadeOut: g.to < r.out ? Math.min(0.01, (g.to - g.from) / 2) : r.fadeOut,
  }));
  return mapTrack(s, hit.track.id, (tr) => mapPlaylist(tr, (p) => ({ ...p, regions: settle(s, [...p.regions.filter((x) => x.id !== id), ...made]) })));
}

/** Nudge by grid steps (negative is earlier), whatever the edit mode. */
export function nudgeRegion(s, id, steps) {
  const hit = findRegion(s, id);
  if (!hit) return s;
  return { ...moveRegion({ ...s, editMode: "slip" }, id, hit.region.at + steps * gridSeconds(s)), editMode: s.editMode };
}

/**
 * Lay a new recording onto a track the way a tape machine would: anything already on the track
 * inside the recorded span is cut out so the new take is the only thing heard there. When something
 * WAS there, the cut happens on a new playlist (a copy of the current one), so the previous take is
 * still one switch away rather than gone. Returns { session, keptPrevious }.
 */
export function recordInto(s, trackId, { src, at, name }) {
  const source = s.sources[src];
  const t = s.tracks.find((x) => x.id === trackId);
  if (!source || !t) return { session: s, keptPrevious: false };
  const from = Math.max(0, at);
  const to = from + source.duration;
  const hits = playlistOf(t).regions.some((r) => r.at < to && endOf(r) > from);
  const mode = cleanRecMode(t.recMode);
  const keep = mode === "takes" && hits && t.playlists.length < MAX_PLAYLISTS;
  let out = keep ? newPlaylist(s, trackId, { copy: true }) : s;
  if (hits && mode !== "overdub") {
    out = mapTrack(out, trackId, (tr) => mapPlaylist(tr, (p) => ({
      ...p,
      regions: p.regions.flatMap((r) => {
        if (endOf(r) <= from || r.at >= to) return [r];
        const parts = [];
        if (r.at < from) parts.push({ ...r, out: r.in + (from - r.at), fadeOut: 0 });
        if (endOf(r) > to) parts.push({ ...r, id: uid("r"), at: to, in: r.in + (to - r.at), fadeIn: 0 });
        return parts.filter((x) => lenOf(x) >= MIN_LEN);
      }),
    })));
  }
  const r = { id: uid("r"), src, name: String(name || source.name).slice(0, 80), at: from, in: 0, out: source.duration, gain: 0, fadeIn: 0, fadeOut: 0 };
  out = mapTrack(out, trackId, (tr) => mapPlaylist(tr, (p) => ({ ...p, regions: [...p.regions, r] })));
  return { session: out, keptPrevious: keep };
}

// ---- playlists --------------------------------------------------------------------------------

/** A new playlist on a track. `copy` starts it from the current one (to comp from); otherwise it is empty (to record a new take). */
export function newPlaylist(s, trackId, { copy = false } = {}) {
  return mapTrack(s, trackId, (t) => {
    if (t.playlists.length >= MAX_PLAYLISTS) return t;
    const from = playlistOf(t);
    const p = { id: uid("p"), name: `Take ${t.playlists.length + 1}`, regions: copy ? from.regions.map((r) => ({ ...r, id: uid("r") })) : [] };
    return { ...t, playlists: [...t.playlists, p], active: t.playlists.length };
  });
}

export const switchPlaylist = (s, trackId, index) =>
  mapTrack(s, trackId, (t) => ({ ...t, active: clamp(index | 0, 0, t.playlists.length - 1) }));

export const renamePlaylist = (s, trackId, name) =>
  mapTrack(s, trackId, (t) => mapPlaylist(t, (p) => ({ ...p, name: String(name || p.name).slice(0, 40) })));

/** Delete the active playlist. A track always keeps one; deleting is the only way a take goes. */
export function deletePlaylist(s, trackId) {
  return pruneSources(mapTrack(s, trackId, (t) => {
    if (t.playlists.length <= 1) return t;
    const playlists = t.playlists.filter((_, i) => i !== t.active);
    return { ...t, playlists, active: Math.min(t.active, playlists.length - 1) };
  }));
}

/** Take lanes (playlists) with nothing in them, beyond the one every track must keep. Overdubbing and "new take" leave these behind. */
export function emptyTakeCount(s, trackId) {
  return s.tracks.reduce((n, t) => {
    if (trackId && t.id !== trackId) return n;
    const empties = t.playlists.filter((p) => !p.regions.length).length;
    return n + (empties === t.playlists.length ? empties - 1 : empties);   // an all-empty track keeps one
  }, 0);
}
/** Delete the empty take lanes (one track, or all). The active take stays the same take; a track left with only empties keeps its first. */
export function removeEmptyTakes(s, trackId) {
  return pruneSources({
    ...s,
    tracks: s.tracks.map((t) => {
      if (trackId && t.id !== trackId) return t;
      const keepIdx = t.playlists.map((p, i) => (p.regions.length || i === (t.playlists.every((q) => !q.regions.length) ? t.active : -1) ? i : -1)).filter((i) => i >= 0);
      if (keepIdx.length === t.playlists.length) return t;
      const playlists = keepIdx.map((i) => t.playlists[i]);
      const at = keepIdx.indexOf(t.active);
      return { ...t, playlists, active: at >= 0 ? at : Math.min(t.active, playlists.length - 1) };
    }),
  });
}

/** Remove a take lane only if it is empty AND there is another lane on the track. For StatZ's automatic clean-up after a
 *  deletion: it targets the one lane the member just emptied, never a lane that is merely new (an overdub's). */
export function dropIfEmptied(s, trackId, playlistId) {
  const t = s.tracks.find((x) => x.id === trackId);
  const i = t ? t.playlists.findIndex((p) => p.id === playlistId) : -1;
  if (i < 0 || t.playlists[i].regions.length || t.playlists.length < 2) return s;
  const playlists = t.playlists.filter((_, k) => k !== i);
  const active = t.active === i ? Math.min(i, playlists.length - 1) : t.active > i ? t.active - 1 : t.active;
  return pruneSources({ ...s, tracks: s.tracks.map((x) => (x.id === trackId ? { ...x, playlists, active } : x)) });
}

// ---- loading ----------------------------------------------------------------------------------

/** Repair a stored session: anything missing gets its default, anything out of range is clamped, regions pointing at a missing source are dropped. */
export function cleanSession(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.tracks)) return newSession();
  const base = setSession({ ...newSession(raw.name), ...raw, overlap: raw.overlap, sources: raw.sources && typeof raw.sources === "object" ? raw.sources : {} }, {});
  const snaps = cleanSnapshots(raw.patterns);
  { const lyr = cleanLyrics(raw.lyrics); if (lyr) base.lyrics = lyr; else delete base.lyrics; }      // the words read while recording
  const tracks = raw.tracks.slice(0, MAX_TRACKS).map((t, i) => {
    const d = newTrack(i + 1);
    const playlists = (Array.isArray(t?.playlists) && t.playlists.length ? t.playlists : d.playlists).slice(0, MAX_PLAYLISTS).map((p) => ({
      id: String(p?.id || uid("p")), name: String(p?.name || "Take").slice(0, 40), ...(p?.comp ? { comp: true } : {}),
      regions: (Array.isArray(p?.regions) ? p.regions : []).filter((r) => r && base.sources[r.src]).map((r) => ({
        id: String(r.id || uid("r")), src: r.src, name: String(r.name || "").slice(0, 80),
        at: Math.max(0, num(r.at, 0)), in: Math.max(0, num(r.in, 0)), out: Math.max(num(r.in, 0) + MIN_LEN, num(r.out, MIN_LEN)),
        gain: clamp(num(r.gain, 0), GAIN_DB.min, GAIN_DB.max), fadeIn: clamp(num(r.fadeIn, 0), 0, FADE_MAX), fadeOut: clamp(num(r.fadeOut, 0), 0, FADE_MAX),
        ...(r.curve === "power" ? { curve: "power" } : {}),
        ...(r.mute ? { mute: true } : {}),
        ...(cleanBy(r.by) ? { by: cleanBy(r.by) } : {}),
        ...(cleanMidiClip(r.midi) ? { midi: cleanMidiClip(r.midi) } : {}),
        // A live pattern clip (livepat.js): linked to a rack pattern the session carries a snapshot of; the link is dropped when its snapshot is gone.
        ...(cleanPat(r.pat, snaps) ? { pat: cleanPat(r.pat, snaps) } : {}),
        // A transposed region plays a shifted copy; `orig` is the recording it was made from, so a
        // new key is always made from the original and 0 gives the original back exactly.
        ...(r.from ? { from: String(r.from).slice(0, 60) } : {}),
        ...(r.orig && base.sources[r.orig] ? { orig: String(r.orig), semis: clamp(Math.round(num(r.semis, 0) * 100) / 100, -12, 12) } : {}),
        // A warped clip (warp.js) plays a render; `warp.base` is the recording it was made from, kept while that recording is.
        ...(r.warp && base.sources[r.warp.base] && num(r.warp.len, 0) > 0
          ? { warp: { base: String(r.warp.base), in: Math.max(0, num(r.warp.in, 0)), len: num(r.warp.len, 0), markers: cleanWarpMarkers(r.warp.markers, num(r.warp.len, 0)) } } : {}),
      })),
    }));
    const cleaned = {
      ...d, ...t, id: String(t?.id || d.id), name: String(t?.name || d.name).slice(0, 40),
      color: cleanColor(t?.color, d.color), emoji: cleanEmoji(t?.emoji), recMode: cleanRecMode(t?.recMode),
      gain: clamp(num(t?.gain, 0), GAIN_DB.min, GAIN_DB.max), pan: clamp(num(t?.pan, 0), -1, 1),
      mute: !!t?.mute, solo: !!t?.solo, armed: false, inserts: Array.isArray(t?.inserts) ? t.inserts : [],
      input: cleanInput(t?.input), auto: cleanAuto(t?.auto, t?.inserts),
      playlists, active: clamp(num(t?.active, 0) | 0, 0, playlists.length - 1),
    };
    // A track's pitch (semitones, to a hundredth) survives a reload and stays in range; a track with none carries no key at all.
    // A frozen marker is kept only while BOTH takes it names still exist, so a take deleted by hand never leaves a track
    // that claims to be frozen with nothing to thaw.
    const fz = t?.frozen;
    if (fz && typeof fz === "object" && playlists.some((p) => p.id === fz.from) && playlists.some((p) => p.id === fz.to)) {
      cleaned.frozen = { from: String(fz.from), to: String(fz.to), inserts: Array.isArray(fz.inserts) ? fz.inserts.slice(0, 8) : [] };
    } else delete cleaned.frozen;
    { const by = cleanBy(t?.by); if (by) cleaned.by = by; else delete cleaned.by; }
    if (t?.recSafe) cleaned.recSafe = true; else delete cleaned.recSafe;
    if (t?.soloSafe) cleaned.soloSafe = true; else delete cleaned.soloSafe;
    if (num(t?.semis, 0)) cleaned.semis = clamp(Math.round(num(t.semis, 0) * 100) / 100, -12, 12); else delete cleaned.semis;
    return cleaned;
  });
  const launcher = cleanLauncher(raw.launcher, base.sources, tracks), { launcher: _was, ...rest } = base;
  return { ...rest, patterns: snaps, tracks: tracks.length ? tracks : [newTrack(1)], markers: cleanMarkers(raw.markers), sections: cleanSections(raw.sections), loop: cleanLoop(raw.loop), ...(Array.isArray(raw.pads) && raw.pads.length ? { pads: cleanPads(raw.pads) } : {}), ...(launcher ? { launcher } : {}) };
}

// ---- Razor edits (Reaper's signature): one rectangle across time AND tracks ----

export const RAZOR_MIN = 0.02;   // seconds; a narrower drag is a click, not an area

/** A razor area, cleaned: start before end, snapped to the session length floor, only tracks that exist (in lane order). Null if it holds no span or no track. */
export function cleanRazor(s, raw) {
  if (!raw) return null;
  const a = Math.max(0, num(raw.start, NaN)), b = num(raw.end, NaN);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const start = Math.min(a, b), end = Math.max(a, b);
  if (end - start < RAZOR_MIN) return null;
  const want = new Set(Array.isArray(raw.trackIds) ? raw.trackIds : []);
  const trackIds = s.tracks.filter((t) => want.has(t.id)).map((t) => t.id);
  return trackIds.length ? { start, end, trackIds } : null;
}

/** How many clips the razor touches (on every take, so a take lane that is not playing counts too) — said on the buttons before they are pressed. */
export function razorTouches(s, razor) {
  const z = cleanRazor(s, razor);
  if (!z) return { clips: 0, crossing: 0 };
  let clips = 0, crossing = 0;
  for (const t of s.tracks) {
    if (!z.trackIds.includes(t.id)) continue;
    for (const p of t.playlists) for (const r of p.regions) {
      const e = endOf(r);
      if (e <= z.start || r.at >= z.end) continue;
      clips++;
      if (r.at < z.start || e > z.end) crossing++;
    }
  }
  return { clips, crossing };
}

/** Cut every clip inside the razor at its two edges, on every take of the chosen tracks, so each edge becomes a clip boundary. Nothing is removed. */
export function razorSplit(s, razor) {
  const z = cleanRazor(s, razor);
  if (!z) return { session: s, made: false, cuts: 0 };
  let out = s, cuts = 0;
  for (const edge of [z.start, z.end]) {
    for (const t of out.tracks) {
      if (!z.trackIds.includes(t.id)) continue;
      for (const p of t.playlists) for (const r of p.regions) {
        if (edge > r.at + MIN_LEN && edge < endOf(r) - MIN_LEN) {
          const next = splitRegion(out, r.id, edge);
          if (next !== out) { out = next; cuts++; }
        }
      }
    }
  }
  return { session: out, made: cuts > 0, cuts };
}

/**
 * Remove what is inside the razor and leave the gap, on every take of the chosen tracks. A clip that crosses an edge keeps its outside part (the
 * left piece stops at the razor's start; the right piece starts at its end, from the right point of the recording). Automation points inside the razor
 * on those tracks go with the audio. Markers, the loop and other tracks are untouched. rippleDelete is the one that closes the gap.
 */
export function razorCut(s, razor) {
  const z = cleanRazor(s, razor);
  if (!z) return { session: s, made: false, removed: 0 };
  const a = z.start, b = z.end;
  let removed = 0;
  const tracks = s.tracks.map((t) => {
    if (!z.trackIds.includes(t.id)) return t;
    const playlists = t.playlists.map((p) => {
      const out = [];
      for (const r of p.regions) {
        const e = endOf(r);
        if (e <= a || r.at >= b) { out.push(r); continue; }
        removed++;
        const left = r.at < a ? { ...r, out: r.in + (a - r.at), fadeOut: 0 } : null;
        const right = e > b ? { ...r, id: left ? uid("r") : r.id, at: b, in: r.in + (b - r.at), fadeIn: 0 } : null;
        if (left) out.push(left);
        if (right) out.push(right);
      }
      return { ...p, regions: out.filter((r) => lenOf(r) > MIN_LEN) };
    });
    const auto = {};
    for (const [k, lane] of Object.entries(t.auto || {})) auto[k] = { ...lane, points: (lane.points || []).filter((q) => !(q.t > a && q.t < b)) };
    return { ...t, playlists, auto };
  });
  return { session: removed ? pruneSources({ ...s, tracks }) : s, made: removed > 0, removed };
}

/** Take the razor's stretch out of ONLY its tracks and close the gap on them (other tracks stay where they were). */
export const razorRipple = (s, razor) => {
  const z = cleanRazor(s, razor);
  return z ? rippleDelete(s, { from: z.start, to: z.end, trackIds: z.trackIds }) : { session: s, made: false };
};
