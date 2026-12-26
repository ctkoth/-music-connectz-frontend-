import { useEffect, useRef, useState } from "react";
import { Mic, Play, Square } from "lucide-react";
import { SCALES, NOTE_NAMES } from "../scales.js";
import { autoCorrelate } from "../pitch.js";
import { openInput } from "../inputChoice.js";
import { buildRun, judgeNote, summarise, summaryLine, missWord, LISTEN_MS, HOLD_MS, TOLERANCE_CENTS, expanderRun, expanderResult, expanderLine, againstBest, midiOf } from "../scaleTrainer.js";

// Sing the scale: the app plays each note, you sing it, the device measures it. Free, on this device, nothing is uploaded and
// nothing is scored as a skill: it says how many notes you held and how far off, for this one run. All of that is scaleTrainer.js.
const SCALE_KEYS = ["major", "minor", "majorPent", "minorPent"];
// The best this device has seen in each direction, kept here only (a note number, no audio, nothing sent). Storage can be blocked.
const bestKey = (dir) => `mcz_range_best_${dir}`;
const readBest = (dir) => { try { const v = localStorage.getItem(bestKey(dir)); return v === null ? null : Number(v); } catch { return null; } };
const keepBest = (dir, midi) => { try { localStorage.setItem(bestKey(dir), String(midi)); } catch { /* a blocked store just means no history */ } };

export default function SingScale() {
  const [root, setRoot] = useState("C");
  const [scale, setScale] = useState("major");
  const [mode, setMode] = useState("scale");     // scale | range
  const [octave, setOctave] = useState(3);
  const [dir, setDir] = useState("up");
  const [bestLine, setBestLine] = useState("");
  const [phase, setPhase] = useState("idle");       // idle | running | done
  const [at, setAt] = useState(0);                  // which note of the run
  const [results, setResults] = useState([]);
  const [live, setLive] = useState(null);           // cents off right now, folded
  const [err, setErr] = useState("");
  const run = useRef({ stop: false });
  const ctxRef = useRef(null);

  useEffect(() => () => { run.current.stop = true; try { ctxRef.current?.close(); } catch { /* already closed */ } }, []);

  const playNotes = () => (mode === "range" ? expanderRun(root, octave, dir) : buildRun(root, scale, 3));
  const playTone = (ctx, freq) => {
    const osc = ctx.createOscillator(); const g = ctx.createGain();
    osc.type = "sine"; osc.frequency.value = freq;
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
    osc.connect(g); g.connect(ctx.destination); osc.start(t); osc.stop(t + 1.05);
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const start = async () => {
    setErr(""); setResults([]); setAt(0); setLive(null); setBestLine("");
    const notes = playNotes();
    let stream;
    try {
      stream = await openInput({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) {
      setErr(e?.name === "NotFoundError" ? "No microphone was found on this device." : e?.name === "NotReadableError" ? "Another app is using the microphone. Close it and try again." : "The microphone is blocked. Allow it for this site and press Start again.");
      return;
    }
    const ctx = new (window.AudioContext || window.webkitAudioContext)(); ctxRef.current = ctx; await ctx.resume();
    const an = ctx.createAnalyser(); an.fftSize = 4096; ctx.createMediaStreamSource(stream).connect(an);
    const buf = new Float32Array(an.fftSize);
    run.current = { stop: false }; const me = run.current;
    setPhase("running");
    const out = [];
    for (let i = 0; i < notes.length && !me.stop; i++) {
      setAt(i); setLive(null);
      playTone(ctx, notes[i].freq);
      await sleep(1200);                                   // let the played note finish so the mic does not hear it
      const fold = mode !== "range";
      const readings = []; const t0 = performance.now(); let verdict = { hit: false, cents: null };
      while (!me.stop && performance.now() - t0 < LISTEN_MS) {
        an.getFloatTimeDomainData(buf);
        const hz = autoCorrelate(buf, ctx.sampleRate);
        const now = performance.now() - t0;
        if (hz > 0) { readings.push({ t: now, hz }); const j = judgeNote(readings, notes[i].freq, fold); setLive(j.cents); verdict = j; if (j.hit) break; }
        await sleep(40);
      }
      out.push({ ...judgeNote(readings, notes[i].freq, fold), name: notes[i].name }); setResults([...out]);
      if (verdict.hit) await sleep(350);
      else if (mode === "range") break;                   // the edge for today: stop here rather than push past it
    }
    stream.getTracks().forEach((t) => t.stop()); try { await ctx.close(); } catch { /* ignore */ }
    if (mode === "range" && !me.stop) {
      const r = expanderResult(notes, out, dir);
      if (r.hits) { setBestLine(againstBest(readBest(dir), r) || ""); const prev = readBest(dir); if (prev == null || (dir === "down" ? r.reachedMidi < prev : r.reachedMidi > prev)) keepBest(dir, r.reachedMidi); }
    }
    setPhase(me.stop ? "idle" : "done");
  };
  const stop = () => { run.current.stop = true; setPhase("idle"); };

  const notes = playNotes();
  const sum = summarise(results);
  const rr = mode === "range" ? expanderResult(notes, results, dir) : null;
  return (
    <div className="neon-frame space-y-3 p-4" data-tour="tunerz-singscale">
      <div>
        <h3 className="font-display text-xl font-extrabold text-mcz-cyan">{mode === "range" ? "Range expander" : "Sing the scale"}</h3>
        <div className="my-1 flex gap-1" role="group" aria-label="Which drill">
          {[["scale", "Sing the scale"], ["range", "Range expander"]].map(([k, l]) => (
            <button key={k} type="button" disabled={phase === "running"} aria-pressed={mode === k} onClick={() => { setMode(k); setResults([]); setPhase("idle"); setErr(""); }}
                    className={`pill ${mode === k ? "ring-1 ring-mcz-cyan text-mcz-cyan" : ""}`}>{l}</button>
          ))}
        </div>
        {mode === "range" ? (
          <p className="text-xs text-white/60">Start on a note that is easy for you. The app plays it, then steps one semitone {dir === "down" ? "down" : "up"} at a time (at most an octave).
            You sing each one; it stops at the first you can't hold within {TOLERANCE_CENTS}¢ for {HOLD_MS / 1000} seconds, and that is your edge for today. The octave has to be right here.
            Free, nothing is uploaded, and it is not a voice type or a rating: range moves with the day and the warm-up. Stop if anything strains or hurts.</p>
        ) : (
          <p className="text-xs text-white/60">The app plays a note; you sing it; the microphone measures how close you got. Free, nothing is uploaded or stored,
            and it never rates you: it counts the notes you held within {TOLERANCE_CENTS}¢ for {HOLD_MS / 1000} seconds. Any octave counts as the note.</p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <select className="neon-input !w-auto" data-nomemo="true" value={root} disabled={phase === "running"} onChange={(e) => setRoot(e.target.value)} aria-label={mode === "range" ? "Starting note" : "Key"}>
          {NOTE_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        {mode === "range" ? (<>
          <select className="neon-input !w-auto" data-nomemo="true" value={octave} disabled={phase === "running"} onChange={(e) => setOctave(Number(e.target.value))} aria-label="Starting octave">
            {[2, 3, 4, 5].map((o) => <option key={o} value={o}>octave {o}</option>)}
          </select>
          <select className="neon-input !w-auto" data-nomemo="true" value={dir} disabled={phase === "running"} onChange={(e) => setDir(e.target.value)} aria-label="Which way">
            <option value="up">Up</option><option value="down">Down</option>
          </select>
        </>) : (
          <select className="neon-input !w-auto" data-nomemo="true" value={scale} disabled={phase === "running"} onChange={(e) => setScale(e.target.value)} aria-label="Scale">
            {SCALE_KEYS.map((k) => <option key={k} value={k}>{SCALES[k].name}</option>)}
          </select>
        )}
        {phase === "running"
          ? <button type="button" className="neon-btn-ghost !w-auto px-3 py-1.5 text-xs" onClick={stop}><Square size={14} className="mr-1 inline" />Stop</button>
          : <button type="button" className="neon-btn !w-auto px-3 py-1.5 text-xs" onClick={start}><Mic size={14} className="mr-1 inline" />{phase === "done" ? "Sing it again" : "Start"} · free</button>}
      </div>
      {err && <p className="text-sm text-mcz-gold" role="status">{err}</p>}
      <ol className="flex flex-wrap gap-1.5" aria-label="The notes of the run">
        {notes.map((n, i) => {
          const r = results[i]; const now = phase === "running" && i === at && !r;
          return (
            <li key={i} className={`min-w-[3.2rem] rounded-lg border px-2 py-1 text-center text-xs ${r ? (r.hit ? "border-emerald-300 text-emerald-300" : "border-mcz-ember text-mcz-ember") : now ? "border-mcz-cyan text-mcz-cyan" : "border-white/10 text-white/60"}`}>
              <span className="block font-bold">{n.name}{n.octave}</span>
              <span className="block text-[10px]">{r ? (r.hit ? `✓ ${r.cents > 0 ? "+" : ""}${r.cents}¢` : "✗") : now ? (live === null ? "listening…" : `${live > 0 ? "+" : ""}${live}¢`) : "—"}</span>
            </li>
          );
        })}
      </ol>
      {phase === "running" && <p className="text-[11px] text-white/50"><Play size={11} className="mr-1 inline" />Note {at + 1} of {notes.length}: wait for the tone to end, then sing it and hold it.</p>}
      {phase === "done" && rr && (
        <div className="space-y-1 text-sm" role="status">
          <p className="font-bold">{expanderLine(rr, `${root}${octave}`)}</p>
          {bestLine && <p className="text-xs text-emerald-300">{bestLine}</p>}
          {rr.hits > 0 && <p className="text-[11px] text-white/45">The best is kept on this device only. Try again after a warm-up, or on another day: it is a measurement of one run.</p>}
        </div>
      )}
      {phase === "done" && !rr && (
        <div className="space-y-1 text-sm" role="status">
          <p className="font-bold">{summaryLine(sum)}</p>
          {sum.missed.map((i) => <p key={i} className="text-xs text-white/60">{results[i].name}: {missWord(results[i])}</p>)}
          <p className="text-[11px] text-white/45">This is one run, a measurement and not a rating. For a score on a whole take, record it in SingZ.</p>
        </div>
      )}
    </div>
  );
}
