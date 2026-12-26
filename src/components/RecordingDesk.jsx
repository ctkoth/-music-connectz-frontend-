// The recording desk: tune, set the tempo, find the chords, read the words and record, in one panel with the recorder's own button always
// at the foot. Each station hands on what it knows: the song's tempo sets MetZ, its key opens ChordZ, and either can be handed back to the
// song. A station stays open once visited, so a click keeps going while you read. The tools are the real MetZ, TunerZ and ChordZ. Free.
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { lazyRoute } from "../chunkError.js";
import { heard, listen, tell, toQuiet } from "../desk.js";
import { handInPlace } from "../handoff.js";
import { cleanLyrics } from "../lyricsReader.js";
import LyricsReader from "./LyricsReader.jsx";

const TunerZ = lazy(lazyRoute(() => import("../apps/TunerZ.jsx")));
const MetZ = lazy(lazyRoute(() => import("../apps/MetZ.jsx")));
const ChordZ = lazy(lazyRoute(() => import("../apps/ChordZ.jsx")));
const STATIONS = [["tune", "🎯", "Tune"], ["tempo", "🥁", "Tempo"], ["chords", "🎼", "Chords"], ["words", "📖", "Words"]];
const AT = "mcz_desk_at";

/** `song`: { bpm, key, keyLabel, setBpm, setKey, click, setClick } in a DAW, null in a recorder with no song. The rest is the words station's
 *  (LyricsReader.jsx). `children`: the recorder's buttons. */
export default function RecordingDesk({ song = null, kept, onKeep, now = null, running = false, recording = false, onClose, children }) {
  const [at, setAt] = useState(() => { try { const v = localStorage.getItem(AT); return STATIONS.some(([k]) => k === v) ? v : "words"; } catch { return "words"; } });
  const [seen, setSeen] = useState(() => new Set([at]));
  const [met, setMet] = useState(() => heard("metz") || null), [tuner, setTuner] = useState(false), [chord, setChord] = useState(() => heard("chordz") || null);
  const go = (k) => { setAt(k); setSeen((s) => new Set(s).add(k)); try { localStorage.setItem(AT, k); } catch { /* this visit only */ } };
  useEffect(() => { const off = [listen("metz", setMet), listen("tunerz", (v) => setTuner(!!v?.on)), listen("chordz", setChord)]; return () => off.forEach((f) => f()); }, []);

  // A take or playback is starting: whoever holds the microphone, or a second clock, lets go first.
  useEffect(() => { if (running || recording) toQuiet({ song: !!song }).forEach((k) => tell("quiet", k)); }, [running, recording]); // eslint-disable-line react-hooks/exhaustive-deps
  // MetZ clicking beside a song switches the song's own click on, so Play and Record carry it on in time. Stopping MetZ by hand switches it off.
  const was = useRef(false);
  useEffect(() => {
    const on = !!met?.on;
    if (song && on && !was.current) song.setClick(true);
    if (song && !on && was.current && !running && !recording) song.setClick(false);
    was.current = on;
  }, [met?.on]); // eslint-disable-line react-hooks/exhaustive-deps
  // ChordZ opens in the song's key, and follows it when it changes.
  useEffect(() => { if (song?.key && seen.has("chords")) handInPlace("chordz", { ...song.key, from: "project", label: song.keyLabel }); }, [song?.keyLabel, seen]); // eslint-disable-line react-hooks/exhaustive-deps

  const words = cleanLyrics(kept);
  const state = {
    tune: tuner ? "listening" : "mic", tempo: `${met?.on || song?.click ? "● " : ""}${song ? song.bpm : met?.bpm || 120}`,
    chords: song?.keyLabel || (chord ? `${chord.root}${chord.mode === "minor" ? "m" : ""}` : "key"), words: words ? words.name || "words" : "lyrics",
  };
  const otherBpm = song && met && met.bpm !== song.bpm, otherKey = song && chord && !(song.key?.root === chord.root && song.key?.mode === chord.mode);
  const tool = (k, App, top) => seen.has(k) && (
    <div key={k} hidden={at !== k} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-3 py-2">
      {top}
      <div className="desk-tool" style={{ zoom: 0.85 }}><Suspense fallback={<p className="p-4 text-sm text-white/60">Opening…</p>}><App /></Suspense></div>
    </div>
  );
  const give = "re-btn !w-auto px-2.5 !py-1";
  return createPortal(
    <section role="region" aria-label="Recording desk" data-tour="recording-desk"
             className="fixed inset-x-0 top-[var(--mcz-addr,0px)] z-[75] flex h-[60dvh] flex-col overflow-hidden border-b-2 border-mcz-cyan/50 bg-[#07060d] text-white shadow-2xl sm:inset-x-auto sm:right-3 sm:top-24 sm:h-[64dvh] sm:w-[27rem] sm:rounded-2xl sm:border-2">
      <div className="flex items-stretch gap-1 border-b border-white/10 p-1.5" role="tablist" aria-label="Recording desk">
        {STATIONS.map(([k, mark, name]) => (
          <button key={k} type="button" role="tab" aria-selected={at === k} onClick={() => go(k)}
                  className={`min-w-0 flex-1 rounded-lg px-1 py-1 text-center text-[11px] font-bold leading-tight ${at === k ? "bg-mcz-cyan/20 text-white ring-1 ring-mcz-cyan" : "text-white/70 hover:bg-white/5"}`}>
            {mark} {name}<span className="block truncate text-[10px] font-normal text-white/60" data-ugc={k === "words" ? "true" : undefined}>{state[k]}</span>
          </button>
        ))}
        <button type="button" className="w-8 shrink-0 rounded-lg text-white/80 hover:bg-white/10" aria-label="Close the desk" onClick={onClose}><X size={15} className="mx-auto" /></button>
      </div>
      {tool("tune", TunerZ, <p className="mb-1 text-xs text-white/60">Tune first. The tuner lets go of the microphone when you record.</p>)}
      {tool("tempo", MetZ, song ? (
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-white/75">
          <span>The song is {song.bpm} BPM.</span>
          {otherBpm && <button type="button" className={give} disabled={running || recording} onClick={() => song.setBpm(met.bpm)}>Make the song {met.bpm} BPM</button>}
          <label className="flex items-center gap-1"><input type="checkbox" checked={song.click} disabled={running || recording} onChange={(e) => song.setClick(e.target.checked)} /> Click while I play and record</label>
        </div>
      ) : <p className="mb-1 text-xs text-white/60">It keeps clicking while you record. Wear headphones, or the click is in your take.</p>)}
      {tool("chords", ChordZ, song && (
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-white/75">
          <span>{song.keyLabel ? `The song is in ${song.keyLabel}.` : "The song has no key yet."}</span>
          {otherKey && <button type="button" className={give} disabled={running || recording} onClick={() => song.setKey(chord)}>Make it {chord.root} {chord.mode}</button>}
        </div>
      ))}
      <div hidden={at !== "words"} className={at === "words" ? "flex min-h-0 flex-1 flex-col" : ""}>
        <LyricsReader kept={kept} onKeep={onKeep} now={now} running={running} />
      </div>
      <div className="flex flex-wrap items-center gap-1.5 border-t border-white/10 px-2 py-1.5">{children}</div>
    </section>, document.body);
}
