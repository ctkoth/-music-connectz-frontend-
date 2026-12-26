import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw } from "lucide-react";
import { onHandoff } from "../handoff.js";
import { listen, tell } from "../desk.js";
import { getProjectBpm, onProjectBpm } from "../dawTempo.js";
import {
  MIN_BPM, MAX_BPM, clampBpm, SUBS, subOf, SIGNATURES, SWING_MIN, SWING_MAX, tickOffset, cleanSwing, cleanAccents, cycleLevel,
  tapTempo, trainerBpm,
} from "../metronome.js";

function MetZ() {
  // A tempo handed over from another app — read as a HANDOFF, not off the
  // URL. Tabs here switch without navigating, so window.location.search never
  // changes after load and a param-only read could only ever fire for a
  // pasted link. The URL is still the seed so such a link keeps working.
  const [urlBpm, setUrlBpm] = useState(() => {
    const p = new URLSearchParams(window.location.search);
    return p.get("bpm") ? parseInt(p.get("bpm"), 10) : null;
  });

  const [bpm, setBpm] = useState(urlBpm || (getProjectBpm() ? clampBpm(getProjectBpm()) : 120));
  // Beside an open DAW, the click is the PROJECT's tempo and follows it when it changes.
  const [followed, setFollowed] = useState(!urlBpm && !!getProjectBpm());
  useEffect(() => onProjectBpm((v) => {
    if (!v) { setFollowed(false); return; }
    setFollowed(true); setBpm(clampBpm(v));
  }), []);

  useEffect(() => onHandoff("metz", (d) => {
    const next = d?.bpm != null ? Number(d.bpm) : null;
    if (!next || !Number.isFinite(next)) return;
    setUrlBpm(next);
    setBpm(clampBpm(next));
  }), []);
  const [isPlaying, setIsPlaying] = useState(false);
  const [timeSignature, setTimeSignature] = useState(4);
  const [sub, setSub] = useState("quarter");
  const [swing, setSwing] = useState(SWING_MIN);
  const [accents, setAccents] = useState(null);
  const [sound, setSound] = useState("click");
  const [volume, setVolume] = useState(0.7);
  const [countIn, setCountIn] = useState(0);
  const [trainer, setTrainer] = useState({ on: false, target: 140, step: 5, everyBars: 4 });
  const [active, setActive] = useState(null);       // { beat, tick, counting } for the flash
  const [tapNote, setTapNote] = useState("");
  const tapsRef = useRef([]);
  const accentLevels = cleanAccents(accents, timeSignature);

  // The scheduler reads everything from here, so a change while playing lands on the next beat without stopping the click.
  const cfg = useRef({});
  cfg.current = { bpm, beats: timeSignature, sub, swing, accents: accentLevels, sound, volume, countIn, trainer };
  const ctxRef = useRef(null);
  const noiseRef = useRef(null);
  const timerRef = useRef(null);
  const runRef = useRef(null);                        // the running scheduler's own position
  const shownRef = useRef([]);                        // flash timeouts, cleared on stop

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
    shownRef.current.forEach(clearTimeout);
    if (ctxRef.current) ctxRef.current.close();
  }, []);

  function noiseBuffer(ctx) {
    if (!noiseRef.current) {
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.1), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noiseRef.current = buf;
    }
    return noiseRef.current;
  }

  // One short voice per tick, on the audio clock. level: 2 accent, 1 normal; sub ticks are quieter and lower.
  function voice(time, level, isSub) {
    const ctx = ctxRef.current;
    const c = cfg.current;
    const loud = c.volume * (isSub ? 0.45 : level === 2 ? 1 : 0.7);
    const out = ctx.createGain();
    out.connect(ctx.destination);
    if (c.sound === "hat") {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass"; hp.frequency.value = level === 2 && !isSub ? 6000 : 8500;
      src.connect(hp); hp.connect(out);
      const dur = level === 2 && !isSub ? 0.09 : 0.045;
      out.gain.setValueAtTime(loud * 0.9, time);
      out.gain.exponentialRampToValueAtTime(0.001, time + dur);
      src.start(time); src.stop(time + dur + 0.01);
      return;
    }
    const osc = ctx.createOscillator();
    const hi = level === 2 && !isSub;
    if (c.sound === "wood") { osc.type = "triangle"; osc.frequency.value = isSub ? 900 : hi ? 1500 : 1100; }
    else if (c.sound === "beep") { osc.type = "square"; osc.frequency.value = isSub ? 440 : hi ? 880 : 660; }
    else { osc.type = "sine"; osc.frequency.value = isSub ? 600 : hi ? 1000 : 800; }
    const dur = c.sound === "wood" ? 0.045 : hi ? 0.12 : 0.08;
    osc.connect(out);
    out.gain.setValueAtTime(loud * (c.sound === "beep" ? 0.25 : 0.6), time);
    out.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.start(time); osc.stop(time + dur + 0.01);
  }

  // Schedule every tick that falls inside the look-ahead window. The tempo is read at the START of each beat, so a change
  // takes effect on the next one; a trainer step takes effect on the next bar.
  function pump() {
    const ctx = ctxRef.current, r = runRef.current;
    if (!ctx || !r) return;
    while (true) {
      const c = cfg.current;
      if (r.beat >= c.beats) { r.beat = 0; r.tick = 0; }
      const spb = r.spb;
      const t = r.beatStart + tickOffset(c.sub, r.tick, c.swing) * spb;
      if (t > ctx.currentTime + 0.12) break;
      const level = c.accents[r.beat];
      const isSub = r.tick > 0;
      if (t >= ctx.currentTime - 0.02) {
        const play = isSub ? true : level > 0;
        if (play) voice(Math.max(t, ctx.currentTime), isSub ? 1 : level, isSub);
        const show = { beat: r.beat, tick: r.tick, counting: r.countLeft > 0 };
        shownRef.current.push(setTimeout(() => { if (runRef.current === r) setActive(show); }, Math.max(0, (t - ctx.currentTime) * 1000)));
        if (shownRef.current.length > 64) shownRef.current.splice(0, 32);
      }
      r.tick += 1;
      if (r.tick >= subOf(c.sub).n) {
        r.tick = 0; r.beat += 1; r.beatStart += spb;
        if (r.beat >= c.beats) {
          r.beat = 0;
          if (r.countLeft > 0) r.countLeft -= 1; else r.barsDone += 1;
          if (c.trainer.on && r.countLeft === 0) {
            const nb = trainerBpm({ start: r.trainStart, target: c.trainer.target, step: c.trainer.step, everyBars: c.trainer.everyBars }, r.barsDone);
            if (nb !== cfg.current.bpm) { cfg.current.bpm = nb; setBpm(nb); }
          }
        }
        r.spb = 60 / cfg.current.bpm;
      }
    }
  }

  const handlePlay = () => {
    if (isPlaying) return;
    if (!ctxRef.current) ctxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    const ctx = ctxRef.current;
    ctx.resume();
    runRef.current = {
      beat: 0, tick: 0, beatStart: ctx.currentTime + 0.06, spb: 60 / cfg.current.bpm,
      countLeft: cfg.current.countIn, barsDone: 0, trainStart: cfg.current.bpm,
    };
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(pump, 25);
    pump();
    setIsPlaying(true);
  };

  const handleStop = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    shownRef.current.forEach(clearTimeout); shownRef.current = [];
    runRef.current = null;
    setActive(null);
    setIsPlaying(false);
  };

  // The recording desk: say what is clicking, and stop when a song's own click takes over.
  useEffect(() => { tell("metz", { on: isPlaying, bpm }); }, [isPlaying, bpm]);
  useEffect(() => { const off = listen("quiet", (who) => { if (who === "metz") handleStop(); }); return () => { off(); tell("metz", null); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleReset = () => {
    handleStop();
    setBpm(urlBpm || 120);   // back to the coach's tempo when there is one, never past it
    setTimeSignature(4); setSub("quarter"); setSwing(SWING_MIN); setAccents(null);
    setSound("click"); setCountIn(0); setTrainer((t) => ({ ...t, on: false }));
  };

  const handleTap = () => {
    const r = tapTempo(tapsRef.current, performance.now());
    tapsRef.current = r.taps;
    if (r.bpm) { setBpm(r.bpm); setTapNote(`${r.taps.length} taps → ${r.bpm} BPM`); }
    else setTapNote("Keep tapping…");
  };

  const nudge = (d) => setBpm((b) => clampBpm(b + d));
  const box = "rounded-xl bg-slate-800/50 p-6 backdrop-blur";
  const lab = "block text-sm font-semibold text-slate-300";
  const field = "mt-2 w-full rounded bg-slate-700 px-3 py-2 text-white";
  const pill = (on) => `rounded px-3 py-1.5 text-sm font-semibold ${on ? "bg-cyan-500 text-slate-900" : "bg-slate-700 text-slate-200 hover:bg-slate-600"}`;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 p-8">
      <div className="mx-auto max-w-2xl">
        <div data-tool-title className="mb-12 text-center">
          <h1 className="mb-2 text-5xl font-bold text-white">MetZ</h1>
          <p className="text-lg text-slate-400">
            {urlBpm ? "Practice tempo from coach feedback" : followed ? `Following your project's tempo (${bpm} BPM)` : "(metronome)"}
          </p>
        </div>

        {urlBpm && (
          <div className="mb-8 rounded-xl bg-gradient-to-r from-cyan-500/20 to-emerald-500/20 border border-cyan-500/50 p-6">
            <div className="text-center">
              <div className="text-sm text-slate-400 mb-2">Coach recommended practicing at:</div>
              <div className="text-2xl font-bold text-cyan-400">{urlBpm} BPM</div>
              <div className="text-xs text-slate-300 mt-2">Lock in the tempo, then focus on precision.</div>
              {bpm !== urlBpm && (
                <button onClick={() => setBpm(urlBpm)}
                        className="mt-3 rounded bg-cyan-500/20 px-3 py-1 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/30">
                  Back to {urlBpm} BPM (you're at {bpm})
                </button>
              )}
            </div>
          </div>
        )}

        {/* The beats of the bar: they flash with the click, and pressing one steps it accent → normal → silent. */}
        <div className={`mb-8 ${box}`} data-tour="metz-beats">
          <div className="flex flex-wrap items-end justify-center gap-3" role="group" aria-label="Beats in the bar">
            {accentLevels.map((lv, i) => {
              const lit = active && active.beat === i && active.tick === 0;
              const size = lv === 2 ? "h-12 w-12" : lv === 1 ? "h-9 w-9" : "h-9 w-9";
              return (
                <button key={i} type="button" onClick={() => setAccents(accentLevels.map((v, k) => (k === i ? cycleLevel(v) : v)))}
                        aria-label={`Beat ${i + 1}: ${lv === 2 ? "accent" : lv === 1 ? "normal" : "silent"}. Press to change.`}
                        className={`${size} rounded-full border-2 text-xs font-bold transition ${
                          lv === 0 ? "border-dashed border-slate-500 text-slate-500" : "border-cyan-400"
                        } ${lit ? (active.counting ? "bg-amber-300 text-slate-900" : "bg-cyan-400 text-slate-900") : lv === 2 ? "bg-cyan-500/25 text-cyan-200" : "text-cyan-200"}`}>
                  {i + 1}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-center text-xs text-slate-400">
            Press a beat to change it: big is the accent, small is normal, dashed is silent.
          </p>
        </div>

        <div data-tour="metz-bpm" className={`mb-8 ${box} p-8`}>
          <div className="mb-6 text-center">
            <div className="text-6xl font-bold text-cyan-400">{bpm}</div>
            <div className="mt-2 text-sm text-slate-400">BPM</div>
          </div>
          <input type="range" min={MIN_BPM} max={MAX_BPM} value={bpm} onChange={(e) => setBpm(clampBpm(e.target.value))}
                 aria-label="Tempo" className="w-full cursor-pointer accent-cyan-500" />
          <div className="mt-4 flex justify-between text-xs text-slate-400"><span>{MIN_BPM}</span><span>{MAX_BPM}</span></div>

          {/* Fine steps: the slider is hard to land on one beat, and the presets jump 20 at a time. */}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {[-5, -1, 1, 5].map((d) => (
              <button key={d} onClick={() => nudge(d)} disabled={d < 0 ? bpm <= MIN_BPM : bpm >= MAX_BPM}
                      aria-label={`${d > 0 ? "Up" : "Down"} ${Math.abs(d)} BPM`}
                      className="rounded bg-slate-700 px-3 py-1.5 text-sm font-semibold text-slate-200 hover:bg-slate-600 disabled:opacity-50">
                {d > 0 ? `+${d}` : d}
              </button>
            ))}
            <button onClick={handleTap} className="rounded bg-cyan-500/20 px-4 py-1.5 text-sm font-bold text-cyan-300 hover:bg-cyan-500/30">
              Tap tempo
            </button>
          </div>
          <p className="mt-2 text-center text-xs text-slate-400" role="status">{tapNote || "Tap along to a song to find its tempo."}</p>
        </div>

        <div className="mb-8 grid grid-cols-4 gap-2">
          {[60, 90, 120, 140, 160, 180, 200, 220].map((tempo) => (
            <button key={tempo} onClick={() => setBpm(tempo)} className={pill(bpm === tempo)}>{tempo}</button>
          ))}
        </div>

        <div className={`mb-8 grid gap-4 sm:grid-cols-2 ${box}`}>
          <div>
            <label htmlFor="metz-timesig" className={lab}>Time signature</label>
            <select id="metz-timesig" value={timeSignature} onChange={(e) => setTimeSignature(parseInt(e.target.value))} className={field}>
              {SIGNATURES.map((s) => <option key={s.beats} value={s.beats}>{s.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="metz-sub" className={lab}>Subdivision</label>
            <select id="metz-sub" value={sub} onChange={(e) => setSub(e.target.value)} className={field}>
              {SUBS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </div>
          {sub === "eighth" && (
            <div className="sm:col-span-2">
              <label htmlFor="metz-swing" className={lab}>Swing: {swing === SWING_MIN ? "straight" : `${swing}%`}</label>
              <input id="metz-swing" type="range" min={SWING_MIN} max={SWING_MAX} value={swing}
                     onChange={(e) => setSwing(cleanSwing(e.target.value))} className="mt-2 w-full cursor-pointer accent-cyan-500" />
            </div>
          )}
          <div>
            <label htmlFor="metz-sound" className={lab}>Click sound</label>
            <select id="metz-sound" value={sound} onChange={(e) => setSound(e.target.value)} className={field}>
              <option value="click">Click</option><option value="wood">Woodblock</option>
              <option value="beep">Beep</option><option value="hat">Hi-hat</option>
            </select>
          </div>
          <div>
            <label htmlFor="metz-count" className={lab}>Count-in</label>
            <select id="metz-count" value={countIn} onChange={(e) => setCountIn(parseInt(e.target.value))} className={field}>
              <option value={0}>None</option><option value={1}>1 bar</option><option value={2}>2 bars</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="metz-vol" className={lab}>Volume</label>
            <input id="metz-vol" type="range" min="0.1" max="1" step="0.05" value={volume}
                   onChange={(e) => setVolume(parseFloat(e.target.value))} className="mt-2 w-full cursor-pointer accent-cyan-500" />
          </div>
        </div>

        {/* Tempo trainer: a practice tool, so it says what it will do before Play is pressed. */}
        <div className={`mb-8 ${box}`} data-tour="metz-trainer">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-300">
            <input type="checkbox" checked={trainer.on} onChange={(e) => setTrainer((t) => ({ ...t, on: e.target.checked }))} />
            Tempo trainer: speed up as you play
          </label>
          {trainer.on && (
            <>
              <div className="mt-3 grid grid-cols-3 gap-3 text-xs text-slate-400">
                <label>Up to (BPM)
                  <input type="number" min={MIN_BPM} max={MAX_BPM} value={trainer.target} className={field}
                         onChange={(e) => setTrainer((t) => ({ ...t, target: clampBpm(e.target.value) }))} />
                </label>
                <label>Add (BPM)
                  <input type="number" min="1" max="40" value={trainer.step} className={field}
                         onChange={(e) => setTrainer((t) => ({ ...t, step: Math.max(1, Math.min(40, parseInt(e.target.value) || 1)) }))} />
                </label>
                <label>Every (bars)
                  <input type="number" min="1" max="32" value={trainer.everyBars} className={field}
                         onChange={(e) => setTrainer((t) => ({ ...t, everyBars: Math.max(1, Math.min(32, parseInt(e.target.value) || 1)) }))} />
                </label>
              </div>
              <p className="mt-3 text-xs text-slate-300">
                Starts at {isPlaying ? runRef.current?.trainStart ?? bpm : bpm} BPM and adds {trainer.step} every {trainer.everyBars} bar{trainer.everyBars === 1 ? "" : "s"}, until it reaches {trainer.target} BPM.
              </p>
            </>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-4">
          <button onClick={handlePlay} disabled={isPlaying}
            className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 font-bold text-white transition-all hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed">
            <Play size={20} /> Play
          </button>
          <button onClick={handleStop} disabled={!isPlaying}
            className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-mcz-ember px-6 py-3 font-bold text-white transition-all hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed">
            <Pause size={20} /> Stop
          </button>
          <button aria-label="Reset" onClick={handleReset}
            className="flex items-center justify-center gap-2 rounded-lg bg-slate-700 px-6 py-3 font-bold text-white transition-all hover:bg-slate-600">
            <RotateCcw size={20} />
          </button>
        </div>

        <div className="mt-8 text-center">
          <div className="inline-block rounded-full bg-slate-700/50 px-4 py-2" role="status">
            <span className="text-sm text-slate-300">
              {isPlaying ? (
                <>
                  <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-500"></span>
                  {active?.counting ? "Count-in" : "Playing"}
                </>
              ) : (
                <>
                  <span className="mr-2 inline-block h-2 w-2 rounded-full bg-slate-500"></span>
                  Stopped
                </>
              )}
            </span>
          </div>
        </div>

        <div className="mt-12 rounded-lg bg-slate-800/30 p-6 text-center text-sm text-slate-400">
          <p>Use MetZ as a practice aid to keep your tempo steady while playing.</p>
          <p className="mt-2">Everything here is free and runs on your device. Tempo, sound and beats can change while it plays.</p>
        </div>
      </div>
    </div>
  );
}

export default MetZ;
