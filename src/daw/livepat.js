// Live patterns on the Playlist (FL Studio's idea): a clip that is a rack pattern, not a recording of one. Edit the pattern in the Channel
// Rack and every clip of it changes; change the tempo and they follow. The engine still plays regions over audio, so a live clip is a region
// whose audio is a render of its pattern, with a link (`region.pat`) saying which pattern and what it was rendered at. This file decides WHEN
// a render is stale and how a fresh one replaces the old; the render itself (rack.js renderPattern) and the screen are elsewhere. Pure, tested.
import { addSource, addRegion, addTrack, pruneSources, MIN_LEN, regionsOf } from "./session.js";
import { patHash, snapshotOf, MAX_SNAPSHOTS } from "./patlink.js";
import { tempoAt } from "./tempoMap.js";

const eachRegion = (s, fn) => s.tracks.forEach((t) => t.playlists.forEach((p) => p.regions.forEach((r) => fn(r, t, p))));

/** Put (or update) a pattern's snapshot on the session. Refused (same session) when it would be a seventeenth. */
export function setSnapshot(s, pattern, swing = 0) {
  const snap = snapshotOf(pattern, swing);
  const have = s.patterns || {};
  if (!have[snap.id] && Object.keys(have).length >= MAX_SNAPSHOTS) return s;
  return { ...s, patterns: { ...have, [snap.id]: snap } };
}

/** Bring every snapshot that the rack has a newer version of up to date. Returns the same session when nothing differs. */
export function refreshSnapshots(s, rackPatterns, swing = 0) {
  let out = s;
  for (const p of rackPatterns || []) {
    const cur = out.patterns?.[p.id];
    if (cur && patHash(cur, cur.swing) !== patHash(p, swing)) out = setSnapshot(out, p, swing);
    else if (cur && cur.name !== p.name) out = setSnapshot(out, p, swing);
  }
  return out;
}

/** The renders a session needs: one entry per (pattern, bars, tempo) among its live clips whose audio is out of date. */
export function stalePatterns(s) {
  const need = new Map();
  eachRegion(s, (r) => {
    if (!r.pat) return;
    const snap = s.patterns?.[r.pat.id];
    if (!snap) return;
    const hash = patHash(snap, snap.swing);
    const bpm = Math.round(tempoAt(s, r.at) * 1000) / 1000;
    if (r.pat.hash === hash && Math.abs(r.pat.bpm - bpm) < 0.0005) return;
    const key = `${r.pat.id}|${r.pat.bars}|${bpm}|${hash}`;
    if (!need.has(key)) need.set(key, { key, id: r.pat.id, bars: r.pat.bars, bpm, hash, swing: snap.swing, pattern: snap, regions: [] });
    need.get(key).regions.push(r.id);
  });
  return [...need.values()];
}

/** Swap the audio of every clip a render was made for. A clip keeps its place and its trim (clamped to the new length). Old audio nobody uses is dropped. */
export function applyRender(s, need, meta) {
  const ids = new Set(need.regions);
  const withSrc = addSource(s, { id: meta.id, name: meta.name, duration: meta.duration, channels: meta.channels, rate: meta.rate });
  const tracks = withSrc.tracks.map((t) => ({
    ...t,
    playlists: t.playlists.map((p) => ({
      ...p,
      regions: p.regions.map((r) => {
        if (!ids.has(r.id)) return r;
        const out = Math.min(r.out, meta.duration), inn = Math.min(r.in, Math.max(0, out - MIN_LEN));
        return { ...r, src: meta.id, in: inn, out, pat: { ...r.pat, bpm: need.bpm, hash: need.hash } };
      }),
    })),
  }));
  return pruneSources({ ...withSrc, tracks });
}

/** Place a live clip: add the render and a clip over it linked to the pattern, on its own track (or `trackId`). Returns the session, unchanged when nothing could be added. */
export function placeLive(s, { pattern, swing = 0, bars, bpm, meta, at = 0, trackId = null, name, tierCap = null }) {
  let next = setSnapshot(s, pattern, swing);
  if (!next.patterns?.[pattern.id]) return s;
  next = addSource(next, { id: meta.id, name: meta.name, duration: meta.duration, channels: meta.channels, rate: meta.rate });
  let track = trackId && next.tracks.some((t) => t.id === trackId) ? trackId : null;
  if (!track) {
    const more = addTrack(next, String(name || pattern.name).slice(0, 40), tierCap);
    if (more !== next) { next = more; track = next.tracks.at(-1).id; }
    else track = (next.tracks.find((t) => !regionsOf(t).length) || next.tracks.at(-1)).id;
  }
  const added = addRegion(next, track, { src: meta.id, at, name: `${name || pattern.name} ×${bars}` });
  if (added === next) return s;
  const hash = patHash(next.patterns[pattern.id], next.patterns[pattern.id].swing);
  return { ...added, tracks: added.tracks.map((t) => ({ ...t, playlists: t.playlists.map((p) => ({ ...p, regions: p.regions.map((r) => (r.src === meta.id && !r.pat ? { ...r, pat: { id: pattern.id, bars, bpm: Math.round(bpm * 1000) / 1000, hash } } : r)) })) })) };
}

/** Turn a live clip into plain audio (the render stays, the link goes). */
export function unlinkRegion(s, id) {
  return { ...s, tracks: s.tracks.map((t) => ({ ...t, playlists: t.playlists.map((p) => ({ ...p, regions: p.regions.map((r) => { if (r.id !== id || !r.pat) return r; const { pat, ...rest } = r; void pat; return rest; }) })) })) };
}

/** How many live clips use each pattern, for the rack's "used 3× on the Playlist". */
export function liveCounts(s) {
  const n = {};
  eachRegion(s, (r) => { if (r.pat) n[r.pat.id] = (n[r.pat.id] || 0) + 1; });
  return n;
}
