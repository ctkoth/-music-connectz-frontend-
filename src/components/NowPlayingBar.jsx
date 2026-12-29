// The bar above the dock that keeps a track playing across tabs. Renders
// nothing until something is played. See nowPlaying.js.
import { useEffect, useRef, useState } from "react";
import { ListMusic, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, X } from "lucide-react";
import { tokenStore } from "../api.js";
import { trackListening } from "../listen.js";
import { handOff } from "../handoff.js";
import {
  cycleRepeat, jumpTo, keyOf, nextTrack, noteHeard, notePlaying, prevTrack, skipBroken, stopTrack, toggleShuffle, useNowPlaying,
} from "../nowPlaying.js";
import { REPEAT_WORDS, upNext } from "../playQueue.js";
import PlayerFrame from "./PlayerFrame.jsx";

// Compact: while somebody is DESIGNING (ImageZ, VideoZ, a DAW) the full bar is a slab over the work. Compact is a
// small round play/pause and a title, bottom-left, and the choice is kept on this device. The track keeps playing
// either way — this only changes how much room the controls take. Another site's player has to stay in view while it
// plays, so a track like that is never compact.
const NP_KEY = "mcz_np_compact";
const readCompact = () => { try { return localStorage.getItem(NP_KEY) === "1"; } catch { return false; } };
export function useNpCompact() {
  const [c, setC] = useState(readCompact);
  useEffect(() => {
    const h = () => setC(readCompact());
    window.addEventListener("mcz-np-compact", h);
    return () => window.removeEventListener("mcz-np-compact", h);
  }, []);
  return c;
}
const setCompact = (on) => {
  try { localStorage.setItem(NP_KEY, on ? "1" : "0"); } catch { /* per-session then */ }
  window.dispatchEvent(new Event("mcz-np-compact"));
};

const BOTTOM = { true: "bottom-[132px] sm:bottom-[76px]", false: "bottom-14" };         // signed out, the language button is in the corner under it
const SMALL = "flex h-9 w-9 shrink-0 items-center justify-center rounded-full disabled:opacity-30";
const RESTART = 3;          // seconds in: Back starts the song again before it goes to the one before

export default function NowPlayingBar({ dock = true }) {
  const small = useNpCompact();
  const { track, q, note, playing } = useNowPlaying();
  const sound = useRef(null), picture = useRef(null);
  const [t, setT] = useState({ cur: 0, dur: 0 });
  const [list, setList] = useState(false);
  const frame = track?.kind === "frame", video = track?.kind === "video";
  const compact = small && !frame && !video;
  const el = () => (video ? picture.current : sound.current);
  const turn = () => window.dispatchEvent(new Event("mcz-player-toggle"));

  useEffect(() => {
    const m = el();
    if (!m || !track || frame) return undefined;
    setT({ cur: 0, dur: 0 });
    m.src = track.src;
    m.play().catch(() => {});     // a blocked autoplay just waits for ▶
    // Signed out (a shared playlist) there is nobody to credit a listen to.
    const off = track.item && tokenStore.get() ? trackListening(m, track.item, (r) => noteHeard(track.item, r)) : () => {};
    const toggle = () => (m.paused ? m.play().catch(() => {}) : m.pause());
    window.addEventListener("mcz-player-toggle", toggle);
    return () => { off(); window.removeEventListener("mcz-player-toggle", toggle); m.pause(); };
  }, [keyOf(track), track?.turn]); // eslint-disable-line react-hooks/exhaustive-deps

  const again = () => { const m = el(); if (!frame && m && m.currentTime > RESTART) m.currentTime = 0; else prevTrack(); };
  // The lock screen and a headset's buttons.
  useEffect(() => {
    const ms = navigator.mediaSession;
    if (!ms || !track || frame || typeof MediaMetadata === "undefined") return undefined;
    ms.metadata = new MediaMetadata({ title: track.title || "Untitled", artist: track.artist || track.author || "", album: track.from?.title || "Music ConnectZ",
      ...(track.image ? { artwork: [{ src: track.image }] } : {}) });
    const keys = { play: () => el()?.play().catch(() => {}), pause: () => el()?.pause(), ...(q ? { previoustrack: again, nexttrack: () => nextTrack() } : {}) };
    const put = (k, f) => { try { ms.setActionHandler(k, f); } catch { /* a button this browser doesn't have */ } };
    Object.entries(keys).forEach(([k, f]) => put(k, f));
    return () => { Object.keys(keys).forEach((k) => put(k, null)); ms.metadata = null; };
  }, [keyOf(track), !!q]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!q) setList(false); }, [q]);

  const fmt = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");
  // The element left behind pauses after the next one starts, so each only speaks while it is the one playing.
  const on = (mine) => ({
    onPlay: () => mine && notePlaying(true), onPause: () => mine && notePlaying(false),
    onEnded: () => { if (!mine) return; notePlaying(false); if (q) nextTrack(true); },
    onError: (e) => { if (mine && e.currentTarget.getAttribute("src")) skipBroken(); },
    onTimeUpdate: (e) => mine && setT({ cur: e.currentTarget.currentTime, dur: e.currentTarget.duration }),
  });
  const next = q ? upNext(q) : [];
  const playBtn = (
    <button type="button" aria-label={playing ? "Pause" : "Play"} onClick={turn}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mcz-ember text-black">
      {playing ? <Pause size={16} /> : <Play size={16} />}
    </button>
  );
  const close = <button type="button" aria-label="Close player" onClick={stopTrack} className="shrink-0 p-1 text-white/50 hover:text-white"><X size={16} /></button>;

  return (
    <>
      <audio ref={sound} preload="none" className="hidden" {...on(!!track && !frame && !video)} />
      {track && compact && (
        <div className={`fixed ${BOTTOM[dock]} left-2 z-40 flex max-w-[80vw] items-center gap-2 rounded-full border border-mcz-ember/40 bg-[#14121c]/95 py-1 pl-1 pr-3 shadow-neon backdrop-blur`}
             data-tour="now-playing">
          {playBtn}
          <span className="min-w-0 truncate text-[12px] font-semibold text-white/90">{track.title || "Untitled"}</span>
          {q && <button type="button" aria-label="Next song" onClick={() => nextTrack()} className="shrink-0 text-white/70 hover:text-white"><SkipForward size={15} /></button>}
          <button type="button" aria-label="Show the full player" onClick={() => setCompact(false)} className="shrink-0 text-white/50 hover:text-white">⤢</button>
          {close}
        </div>
      )}
      {track && !compact && (
        <div className={`fixed inset-x-2 ${BOTTOM[dock]} z-40 mx-auto max-w-3xl space-y-2 rounded-2xl border border-mcz-ember/40 bg-[#14121c]/95 px-3 py-2 shadow-neon backdrop-blur`}
             data-tour="now-playing">
          {list && q && (
            <div className={`overflow-y-auto ${frame || video ? "max-h-24" : "max-h-48"}`} data-tour="player-queue">
              <p className="px-1 pb-1 text-[11px] uppercase tracking-widest text-white/55">Up next</p>
              {next.length === 0 && <p className="px-1 text-xs text-white/60">{q.repeat === "off" ? "This is the last one." : "Then it starts again."}</p>}
              {next.slice(0, 60).map(({ track: n, pos }) => (
                <button key={`${n.key}:${pos}`} type="button" onClick={() => jumpTo(pos)}
                        className="block w-full truncate rounded-lg px-2 py-1.5 text-left text-[13px] text-white/80 hover:bg-white/10">
                  {n.title}{n.artist && <span className="text-white/50"> · {n.artist}</span>}
                </button>
              ))}
            </div>
          )}
          {frame && <PlayerFrame track={track} />}
          {video && <video ref={picture} playsInline preload="metadata" onClick={turn} className="mx-auto max-h-48 w-full rounded-xl bg-black" {...on(true)} />}
          {note && <p role="status" className="text-[11px] text-mcz-gold">{note}</p>}
          <div className="flex items-center gap-2">
            {(!frame || track.says_when_done) && playBtn}
            <div className="min-w-0 flex-1">
              {track.from
                ? <button type="button" onClick={() => dock && handOff("playlistz", "playlistz-open", { playlist: track.from.id })}
                          className="block w-full truncate text-left text-sm font-semibold text-white hover:underline">
                    {track.title}<span className="font-normal text-white/50"> · {track.artist || track.from.title}</span></button>
                : <a href={track.url} className="block truncate text-sm font-semibold text-white hover:underline">
                    {track.title || "Untitled"}{track.author ? <span className="font-normal text-white/50"> · @{track.author}</span> : null}
                  </a>}
              {frame
                ? !track.says_when_done && <span className="block text-[11px] text-white/60">{track.label} doesn't say when a song ends. Press next when you're ready.</span>
                : <input type="range" min={0} max={Number.isFinite(t.dur) ? t.dur : 0} step="0.1" value={t.cur} aria-label="Seek"
                         onChange={(e) => { const m = el(); if (m) m.currentTime = Number(e.target.value); }}
                         className="h-1 w-full accent-[#ff5500]" />}
            </div>
            {!frame && <span className={`shrink-0 text-[11px] tabular-nums text-white/60 ${q ? "hidden sm:inline" : ""}`}>{fmt(t.cur)} / {fmt(t.dur)}</span>}
            {!frame && !video && <button type="button" aria-label="Make the player small" title="Small player — out of the way while you design"
                  onClick={() => setCompact(true)} className="shrink-0 p-1 text-white/50 hover:text-white">⤡</button>}
            {close}
          </div>
          {q && (
            <div className="flex items-center justify-between gap-1">
              <button type="button" className={`${SMALL} ${q.shuffle ? "text-mcz-ember" : "text-white/60"}`} aria-pressed={q.shuffle}
                      aria-label="Shuffle" title={q.shuffle ? "Shuffle is on" : "Shuffle is off"} onClick={toggleShuffle}><Shuffle size={16} /></button>
              <button type="button" className={`${SMALL} text-white/85`} aria-label="Previous song" title="Start again, or the song before" onClick={again}><SkipBack size={18} /></button>
              <button type="button" className={`${SMALL} text-white/85`} aria-label="Next song" title="Next song"
                      disabled={!next.length && q.repeat === "off"} onClick={() => nextTrack()}><SkipForward size={18} /></button>
              <button type="button" className={`${SMALL} ${q.repeat === "off" ? "text-white/60" : "text-mcz-ember"}`}
                      aria-label={REPEAT_WORDS[q.repeat]} title={REPEAT_WORDS[q.repeat]} onClick={cycleRepeat}>
                {q.repeat === "one" ? <Repeat1 size={16} /> : <Repeat size={16} />}</button>
              <button type="button" className={`${SMALL} ${list ? "text-mcz-ember" : "text-white/60"}`} aria-expanded={list} aria-label="Up next" title="Up next"
                      onClick={() => setList(!list)}><ListMusic size={17} /></button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
