import { useCallback, useEffect, useRef, useState } from "react";
import { clampLine, lineAt } from "./bookPlayer.js";
import { stopTrack } from "./nowPlaying.js";

/** Plays a summary read out in a person's own voice (`rec`: the server's { url, starts, seconds, by }), in the same shape as
 *  BookZ's device reader, so the player never asks which one it has. A line of the summary is a place in the file.
 *
 *  It is an ordinary <audio>, so unlike the device's voice a phone can keep it going behind other apps and show it on the
 *  lock screen; `about` is what it shows there. */
export function useRecording({ lines, start, rate, rec, about, onDone, onStop }) {
  const [at, setAt] = useState({ line: 0, part: 0 });
  const [sec, setSec] = useState(0);
  const [on, setOn] = useState(false);
  const [err, setErr] = useState("");
  const el = useRef(null);
  const live = useRef({});
  useEffect(() => { live.current = { lines, rate, onDone, onStop, at, rec }; });

  const url = rec?.url || "";
  useEffect(() => {
    if (!url) return undefined;
    const a = new Audio();
    a.preload = "metadata";
    a.src = url;
    el.current = a;
    const follow = () => {
      const line = lineAt(live.current.rec?.starts, a.currentTime);
      setSec(a.currentTime);
      setAt((p) => (p.line === line ? p : { line, part: 0 }));
    };
    const played = () => { setErr(""); setOn(true); };
    const paused = () => { setOn(false); if (!a.ended) live.current.onStop(live.current.at.line); };
    const ended = () => { setOn(false); setAt({ line: 0, part: 0 }); setSec(0); a.currentTime = 0; live.current.onDone(); };
    const failed = () => { setOn(false); setErr("That recording didn't load. Press play to try again, or pick this device's voice under Sound."); };
    const all = { timeupdate: follow, seeked: follow, play: played, pause: paused, ended, error: failed };
    Object.entries(all).forEach(([k, f]) => a.addEventListener(k, f));
    return () => {
      Object.entries(all).forEach(([k, f]) => a.removeEventListener(k, f));
      a.pause();
      a.removeAttribute("src");
      a.load();
      el.current = null;
      setOn(false);
    };
  }, [url]);

  useEffect(() => { if (el.current) { el.current.defaultPlaybackRate = rate; el.current.playbackRate = rate; } }, [rate, url]);

  const seek = useCallback((place) => {
    const a = el.current;
    if (!a) return;
    a.currentTime = live.current.rec?.starts?.[place.line] ?? 0;
    setAt({ line: place.line, part: 0 });
    setSec(a.currentTime);
  }, []);
  const go = useCallback(() => {
    const a = el.current;
    if (!a) return;
    if (a.error) { const t = a.currentTime; a.load(); a.currentTime = t; }
    stopTrack();                                     // a song in the bar at the bottom would talk over the reader
    a.playbackRate = live.current.rate;
    a.play().catch((e) => { if (e?.name !== "AbortError") { setOn(false); setErr("Press play once more to start it."); } });
  }, []);
  const speak = useCallback((place) => { seek(place); go(); }, [seek, go]);
  const stop = useCallback(() => el.current?.pause(), []);

  // A new summary, or this voice being chosen, starts where the member left it, silent.
  useEffect(() => { if (url) { setErr(""); seek(clampLine(lines, start)); } }, [lines, start, url, seek]);

  const jump = (n) => { const p = clampLine(lines, n); seek(p); if (!on) live.current.onStop(p.line); };

  // The lock screen and a headset's buttons.
  useEffect(() => {
    const m = typeof navigator !== "undefined" ? navigator.mediaSession : null;
    if (!m || !on || typeof MediaMetadata === "undefined") return undefined;
    m.metadata = new MediaMetadata(about);
    const next = (n) => () => seek(clampLine(live.current.lines, live.current.at.line + n));
    const keys = { play: go, pause: stop, previoustrack: next(-1), nexttrack: next(1) };
    const set = (k, f) => { try { m.setActionHandler(k, f); } catch { /* a button this browser doesn't have */ } };
    Object.entries(keys).forEach(([k, f]) => set(k, f));
    return () => { Object.keys(keys).forEach((k) => set(k, null)); m.metadata = null; };
  }, [on, about, go, stop, seek]);

  return { at, on, err, sec, play: go, pause: stop, jump, speak, stop };
}
