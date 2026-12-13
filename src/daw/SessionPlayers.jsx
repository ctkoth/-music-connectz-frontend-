// The Session Players window — Intuition's bass and keys players (Logic's Session Players). They play the chord track the Songwriter holds:
// pick a player and a style, move Busy and Hard, hear it, send it to its own track. players.js is the part (pure, tested); the sound is the
// Songwriter's own synth. Free, made on this device, nothing is uploaded.
import { useEffect, useRef, useState } from "react";
import { Play, Send, Square } from "lucide-react";
import { KEYS, MODES, PROGRESSIONS, cleanSong, progressionChords } from "./chords.js";
import { BUSY, HARD, PLAYERS, cleanPlayer, renderPlayer } from "./players.js";

const SONG = (app) => `mcz_song_${app}`;
const MINE = (app, p) => `mcz_player_${app}_${p}`;
const readSong = (app) => { try { return cleanSong(JSON.parse(localStorage.getItem(SONG(app)) || "null")); } catch { return cleanSong(null); } };
const readMine = (app, p) => { try { return cleanPlayer(JSON.parse(localStorage.getItem(MINE(app, p)) || "null"), p); } catch { return cleanPlayer(null, p); } };

export default function SessionPlayers({ app, daw, bpm, busy, onSend }) {
  const [player, setPlayer] = useState("bass");
  const [mine, setMine] = useState(() => ({ bass: readMine(app, "bass"), keys: readMine(app, "keys") }));
  const song = readSong(app);                      // read each render: the Songwriter may have changed it since this window was last open
  const [times, setTimes] = useState(2);
  const [playing, setPlaying] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const live = useRef(null);
  const set = mine[player];
  const def = PLAYERS[player];
  const chords = progressionChords(song.key, song.mode, song.prog);
  const opts = { bpm, beatsPerChord: song.beats, style: set.style, busy: set.busy, hard: set.hard };

  useEffect(() => { try { localStorage.setItem(MINE(app, player), JSON.stringify(set)); } catch { /* this session only */ } }, [app, player, set]);
  const change = (patch) => setMine((m) => ({ ...m, [player]: { ...m[player], ...patch } }));

  const silence = () => { const l = live.current; if (l?.src) { try { l.src.stop(); } catch { /* ended */ } l.src = null; } };
  const start = async () => {
    setErr("");
    try {
      const l = live.current || (live.current = { ctx: new (window.AudioContext || window.webkitAudioContext)(), src: null });
      if (l.ctx.state !== "running") await l.ctx.resume();
      const buf = await renderPlayer(player, chords, { ...opts, times: 1, rate: l.ctx.sampleRate });
      silence();
      const src = l.ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(l.ctx.destination); src.start(l.ctx.currentTime + 0.03); l.src = src;
      setPlaying(true);
    } catch (e) { setErr(e.message || "This browser couldn't play that."); setPlaying(false); }
  };
  const stop = () => { silence(); setPlaying(false); };
  // a change while it plays is heard, not queued
  useEffect(() => { if (playing) start(); }, [player, set, bpm]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { silence(); live.current?.ctx.close().catch(() => {}); live.current = null; }, []);

  const send = async () => {
    setErr(""); setSending(true);
    try {
      const buf = await renderPlayer(player, chords, { ...opts, times, rate: daw.sampleRate() });
      await onSend(daw.toWav(buf, 24), `${def.label} — ${def.styles[set.style].label} · ${KEYS[song.key]} ${MODES[song.mode].label.toLowerCase()} ×${times}.wav`);
    } catch (e) { setErr(e.message || "Couldn't render that part."); } finally { setSending(false); }
  };

  return (
    <section className="space-y-3 rounded-xl border border-white/10 bg-black/40 p-3" aria-label="Session Players" data-tour="daw-players">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <div className="flex overflow-hidden rounded-lg border border-white/15" role="radiogroup" aria-label="Which player">
          {Object.entries(PLAYERS).map(([k, p]) => (
            <button key={k} type="button" role="radio" aria-checked={player === k} onClick={() => setPlayer(k)}
                    className={`px-3 py-1.5 ${player === k ? "bg-mcz-cyan/25 text-white" : "text-white/60"}`}>{p.label}</button>
          ))}
        </div>
        <label className="flex items-center gap-1 text-white/70">Style
          <select className="neon-input !w-auto !py-1.5" data-nomemo="true" value={set.style} onChange={(e) => change({ style: e.target.value })}>
            {Object.entries(def.styles).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-1 text-white/70">Busy
          <select className="neon-input !w-auto !py-1.5" data-nomemo="true" value={set.busy} onChange={(e) => change({ busy: Number(e.target.value) })}>
            {BUSY.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-1 text-white/70">Hard
          <select className="neon-input !w-auto !py-1.5" data-nomemo="true" value={set.hard} onChange={(e) => change({ hard: Number(e.target.value) })}>
            {HARD.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}
          </select>
        </label>
      </div>
      <p className="text-[11px] text-white/60">{def.styles[set.style].what}.</p>

      <div className="flex flex-wrap items-center gap-2 text-xs text-white/70">
        <span>Playing over</span>
        <span className="font-semibold text-white">{KEYS[song.key]} {MODES[song.mode].label.toLowerCase()} · {PROGRESSIONS[song.prog].label}</span>
        <span>({chords.map((c) => c.name).join(" ")}) · {song.beats} beats a chord · {bpm} BPM</span>
      </div>
      <p className="text-[11px] text-white/55">The chords are the Songwriter's: change the key, progression or beats there and this player follows. Every note it plays is one of the chord's own notes (the walking bass steps a semitone into the next chord).</p>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        {playing
          ? <button type="button" className="neon-btn-primary !w-auto px-3" onClick={stop}><Square size={14} /> Stop</button>
          : <button type="button" className="neon-btn-primary !w-auto px-3" onClick={start}><Play size={14} /> Hear the {def.label.toLowerCase()}</button>}
        <span className="ml-auto flex items-center gap-2">
          <label className="flex items-center gap-1 text-white/60">Times through
            <select className="neon-input !w-auto !py-1.5" data-nomemo="true" value={times} onChange={(e) => setTimes(Number(e.target.value))}>
              {[1, 2, 4, 8].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <button type="button" className="neon-btn-primary !w-auto px-3" onClick={send} disabled={sending || !!busy}><Send size={13} /> {sending ? "Rendering…" : "Send to Tracks"}</button>
        </span>
      </div>
      <p className="text-[11px] text-white/60"><span className="text-emerald-300">Free.</span> Send to Tracks puts the part on its own track at the playhead, then record over it. Made on your device; nothing is uploaded or charged. Strings, guitar and the other players are not here yet.</p>
      {err && <p className="text-xs text-mcz-ember">{err}</p>}
    </section>
  );
}
