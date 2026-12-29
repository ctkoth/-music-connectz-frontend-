// One player for the whole app. A track started in one tab keeps playing in
// the bar above the dock while the member moves to another — the pattern
// exchange apps use, so listening and browsing are not either/or.
//
// Listening still counts the honest way: the bar's <audio> is handed to
// trackListening (listen.js), so seconds are banked only while it actually
// plays and the tab is visible, and what a card shows is what the SERVER
// credited. Cards subscribe to `heard[item]` to unlock rating in place.
//
// A playlist is a QUEUE (playQueue.js is the rules): `q` is null for a single track.
import { useEffect, useState } from "react";
import { back, current, forward, makeQueue, markBad, nextRepeat, setShuffle } from "./playQueue.js";

const KEEP = "mcz_player";           // shuffle and repeat, on this device
const kept = () => { try { return JSON.parse(localStorage.getItem(KEEP)) || {}; } catch { return {}; } };
const keep = (q) => { try { localStorage.setItem(KEEP, JSON.stringify({ shuffle: q.shuffle, repeat: q.repeat })); } catch { /* this visit only */ } };

let state = { track: null, heard: {}, q: null, note: "", playing: false };   // track: {item, src, title, author, url}
const subs = new Set();
const set = (patch) => { state = { ...state, ...patch }; subs.forEach((f) => f(state)); };
export const keyOf = (t) => t?.key || t?.item || "";
const toggle = () => window.dispatchEvent(new Event("mcz-player-toggle"));

export function playTrack(track) {
  if (state.track?.item === track.item) return toggle();
  set({ track, q: null, note: "" });
}

const go = (q, note = "") => (q ? set({ q, track: { ...current(q), turn: (state.track?.turn || 0) + 1 }, note }) : set({ playing: false, note }));

/** Play a list from track `at` (null: from the top, or anywhere when shuffled). Pressing the one that is on pauses it. */
export function playQueue(tracks, at = null, shuffle = undefined) {
  if (at != null && state.q && keyOf(state.track) === keyOf(tracks[at])) return toggle();
  const k = kept();
  const q = makeQueue(tracks, at, { shuffle: shuffle ?? !!k.shuffle, repeat: k.repeat || "off" });
  if (!q) return undefined;
  keep(q);
  return go(q);
}
export const nextTrack = (auto = false) => go(forward(state.q, auto), "");
export const prevTrack = () => go(back(state.q));
export const jumpTo = (pos) => go({ ...state.q, pos });
/** It wouldn't play: say so and go on. With nothing left that plays, the queue stops. */
export function skipBroken() {
  const name = state.track?.title || "That track";
  if (!state.q) return set({ playing: false, note: `“${name}” didn't load.` });
  const on = forward({ ...markBad(state.q), repeat: state.q.repeat === "one" ? "all" : state.q.repeat });
  return go(on && { ...on, repeat: state.q.repeat }, `“${name}” didn't load, so it was skipped.`);
}
export const toggleShuffle = () => { const q = setShuffle(state.q, !state.q.shuffle); keep(q); set({ q }); };
export const cycleRepeat = () => { const q = { ...state.q, repeat: nextRepeat(state.q.repeat) }; keep(q); set({ q }); };
export const notePlaying = (playing) => { if (state.playing !== playing) set({ playing }); };
export const stopTrack = () => set({ track: null, q: null, note: "", playing: false });

/** Called by the bar with the server's answer to each listening heartbeat. */
export function noteHeard(item, r) {
  // Heartbeats can answer out of order (a track ending fires "pause" and
  // "ended" back to back), so progress only moves forward: a late reply from
  // the earlier beat must never take back the "finished" the later one gave.
  const prev = state.heard[item] || {};
  const merged = {
    ...r,
    listened_sec: Math.max(prev.listened_sec || 0, r?.listened_sec || 0),
    finished: !!(prev.finished || r?.finished),
  };
  set({ heard: { ...state.heard, [item]: merged } });
}

export function useNowPlaying() {
  const [s, setS] = useState(state);
  useEffect(() => { setS(state); subs.add(setS); return () => subs.delete(setS); }, []);
  return s;
}
