// Sing along: a melody scrolls past, you sing it, and the line you draw is the pitch the microphone heard. Everything is on the
// device; singAlong.js does the reading and the counting, and this only plays, draws and says it.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Mic, Square, Upload } from "lucide-react";
import { autoCorrelate } from "../pitch.js";
import { bestMime, mediaError, releaseRecorder } from "../recorder.js";
import { handOff } from "../handoff.js";
import { IN_SHELL } from "../standalone.js";
import { nameOfMidi } from "../scaleTrainer.js";
import {
  FILE_SECONDS, LEAD_IN, MIC_DELAY, SPEEDS, TUNES, againstLast, drawnMidi, hardest, heardTheGuide, judgeRun, leanLine, melodyOf, melodyProblem, micWords, missLabel, noteAt,
  runLength, runOf, sumLine, sumUp, targetHz, trackInPieces, tuneNotes,
} from "../singAlong.js";

const FILE_MAX = 100 * 1024 * 1024;
const HOLD = { on: "#6ee7b7", off: "#ff7a3d", next: "#22e6ff" };
const KEY = "mcz_singalong";
const readLast = (k) => { try { return (JSON.parse(localStorage.getItem(KEY)) || {})[k] || null; } catch { return null; } };
const keepLast = (k, v) => {
  try {
    const all = Object.entries({ ...(JSON.parse(localStorage.getItem(KEY)) || {}), [k]: v }).sort((a, b) => b[1].at - a[1].at).slice(0, 30);
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(all)));
  } catch { /* storage is blocked: there is simply no last time */ }
};

/** The scrolling picture: notes come from the right, the line is now, and the trail is what was sung. */
function paint(cv, { run, t, trail, marks }) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
  if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  if (!run.length) return;
  const lo = Math.min(...run.map((n) => n.midi)) - 2.5, hi = Math.max(...run.map((n) => n.midi)) + 2.5;
  const row = H / (hi - lo), y = (m) => (hi - m) * row;
  const px = Math.max(70, Math.min(130, W / 4.5)), nowX = W * 0.28, x = (s) => nowX + (s - t) * px;
  g.font = "11px Poppins, system-ui, sans-serif";
  g.textBaseline = "middle";
  // A faint line for every pitch the tune uses, named at the left.
  for (const m of new Set(run.map((n) => n.midi))) {
    g.fillStyle = "rgba(255,255,255,0.07)";
    g.fillRect(0, y(m) - 0.5, W, 1);
  }
  run.forEach((n, i) => {
    const a = x(n.at), b = x(n.at + n.len);
    if (b < -20 || a > W + 20) return;
    const mark = marks[i], h = Math.max(6, Math.min(18, row * 0.86));
    const c = mark === true ? HOLD.on : mark === false ? HOLD.off : HOLD.next;
    g.globalAlpha = n.judged ? 1 : 0.35;
    g.fillStyle = `${c}${t >= n.at && t < n.at + n.len ? "88" : "33"}`;
    g.strokeStyle = c;
    g.lineWidth = 1.5;
    g.beginPath();
    g.roundRect ? g.roundRect(a, y(n.midi) - h / 2, Math.max(4, b - a), h, h / 2) : g.rect(a, y(n.midi) - h / 2, Math.max(4, b - a), h);
    g.fill(); g.stroke();
    if (b - a > 24) {
      g.fillStyle = "#fff";
      // Never by colour alone: a sung note says ✓ or ✗ as well.
      g.fillText(`${nameOfMidi(n.midi)}${mark === true ? " ✓" : mark === false ? " ✗" : ""}`, Math.max(a + 7, 4), y(n.midi) - h / 2 - 7);
    }
    g.globalAlpha = 1;
  });
  g.fillStyle = "rgba(255,255,255,0.55)";
  g.fillRect(nowX - 1, 0, 2, H);
  g.lineWidth = 3;
  g.lineCap = "round";
  let prev = null;
  for (let i = trail.length - 1; i >= 0; i--) {
    const p = trail[i], X = x(p.t);
    if (X < -10) break;
    const Y = Math.max(3, Math.min(H - 3, y(p.m)));
    if (prev && prev.t - p.t < 0.12 && Math.abs(prev.m - p.m) < 3) {
      g.strokeStyle = p.ok ? HOLD.on : "#ffffff";
      g.beginPath(); g.moveTo(x(prev.t), prev.Y); g.lineTo(X, Y); g.stroke();
    }
    prev = { ...p, Y };
  }
  if (trail.length && t - trail.at(-1).t < 0.2) {
    const p = trail.at(-1);
    g.fillStyle = p.ok ? HOLD.on : "#fff";
    g.beginPath(); g.arc(x(p.t), Math.max(6, Math.min(H - 6, y(p.m))), 6, 0, Math.PI * 2); g.fill();
  }
}

/** The whole run after it ends: every note and the line that was sung over it. */
function Chart({ results, trail }) {
  const box = useRef(null);
  const [w, setW] = useState(300);
  useEffect(() => { if (box.current) setW(box.current.clientWidth || 300); }, []);
  const len = runLength(results), px = Math.max(48, (w - 12) / Math.max(1, len)), H = 170;
  const lo = Math.min(...results.map((n) => n.midi)) - 2, hi = Math.max(...results.map((n) => n.midi)) + 2.6;
  const y = (m) => ((hi - m) * H) / (hi - lo), x = (s) => 6 + s * px, h = Math.max(5, Math.min(14, (H / (hi - lo)) * 0.8));
  let d = "", prev = null;
  for (const p of trail) {
    if (p.t < 0 || p.t > len) { prev = null; continue; }
    const join = prev && p.t - prev.t < 0.12 && Math.abs(p.m - prev.m) < 3;
    d += `${join ? "L" : "M"}${x(p.t).toFixed(1)} ${Math.max(2, Math.min(H - 2, y(p.m))).toFixed(1)}`;
    prev = p;
  }
  return (
    <div ref={box} className="overflow-x-auto rounded-xl border border-white/10 bg-black/30">
      <svg width={Math.max(w - 2, len * px + 12)} height={H} role="img" aria-label="Every note of the run, with the line you sang over it" className="block">
        {results.map((n) => (
          <g key={n.i}>
            <title>{!n.judged ? `${nameOfMidi(n.midi)}: not measured` : n.on ? `${nameOfMidi(n.midi)}: on pitch, ${n.cents > 0 ? "+" : ""}${n.cents}¢` : missLabel(n)}</title>
            <rect x={x(n.at)} y={y(n.midi) - h / 2} width={Math.max(3, n.len * px)} height={h} rx={h / 2}
              fill={!n.judged ? "#ffffff22" : n.on ? `${HOLD.on}44` : `${HOLD.off}44`} stroke={!n.judged ? "#ffffff55" : n.on ? HOLD.on : HOLD.off} />
            {n.len * px > 14 && <text x={x(n.at) + 2} y={y(n.midi) - h / 2 - 3} fontSize="9" fill="#ffffffaa">{!n.judged ? "" : n.on ? "✓" : "✗"}</text>}
          </g>
        ))}
        <path d={d} fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
      </svg>
    </div>
  );
}

export default function SingAlong({ appKey = "singz" }) {
  const [tune, setTune] = useState("twinkle");
  const [file, setFile] = useState(null);            // { name, notes, offset, mono, rate, cut }
  const [reading, setReading] = useState(null);      // how much of a file has been read, 0..1
  const [shift, setShift] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [guide, setGuide] = useState("start");       // start | tones | file
  const [part, setPart] = useState(null);            // { from, to } of the tune, or null for all of it
  const [phase, setPhase] = useState("idle");        // idle | asking | running | done
  const [now, setNow] = useState(null);
  const [out, setOut] = useState(null);
  const [take, setTake] = useState(null);            // the recording of the last run: { url, name, secs }
  const [err, setErr] = useState("");
  const cv = useRef(null);
  const live = useRef(null);                         // the run in progress: { finish }
  const readId = useRef(0);

  const mine = tune === "file" && !!file;
  const notes = useMemo(() => (mine ? file.notes : tuneNotes(tune)), [mine, file, tune]);
  const offset = mine ? file.offset : 0;
  const run = useMemo(() => runOf(notes, { ...(part || {}), shift, speed }), [notes, part, shift, speed]);
  // Your own file only plays as it was recorded, so moving the key or the speed switches the guide to tones.
  const fileGuide = mine && shift === 0 && speed === 1;
  const plays = guide === "file" && !fileGuide ? "tones" : guide;
  const busy = phase === "running" || phase === "asking";

  const show = useCallback(() => { if (cv.current) paint(cv.current, { run, t: -0.4, trail: [], marks: [] }); }, [run]);
  useEffect(() => { if (phase !== "running") show(); }, [show, phase]);
  useEffect(() => {
    const again = () => { if (!live.current) show(); };
    window.addEventListener("resize", again);
    return () => window.removeEventListener("resize", again);
  }, [show]);
  useEffect(() => () => { readId.current++; live.current?.drop(); }, []);
  useEffect(() => () => { if (take?.url) URL.revokeObjectURL(take.url); }, [take]);

  const reset = () => { setOut(null); setErr(""); setPhase("idle"); };
  const choose = (id) => { setTune(id); setPart(null); setShift(0); if (id !== "file" && guide === "file") setGuide("tones"); reset(); };

  const onFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setErr("");
    if (f.size > FILE_MAX) { setErr("That file is over 100 MB. Trim it to the part you want to sing."); return; }
    const id = ++readId.current;
    setReading(0);
    let ctx = null;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const buf = await ctx.decodeAudioData(await f.arrayBuffer());
      const n = Math.min(buf.length, Math.round(FILE_SECONDS * buf.sampleRate)), mono = new Float32Array(n);
      for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) mono[i] += d[i] / buf.numberOfChannels; }
      const track = await trackInPieces([mono], buf.sampleRate, { tick: (x) => { if (id !== readId.current) return false; setReading(x); return true; } });
      if (!track) return;
      const m = melodyOf(track), why = melodyProblem(m);
      if (why) { setErr(why); return; }
      setFile({ name: f.name, notes: m.notes, offset: m.offset, mono, rate: buf.sampleRate, cut: buf.duration > FILE_SECONDS });
      choose("file");
    } catch { if (id === readId.current) setErr("This browser couldn't open that file. WAV, MP3 and M4A work best."); } finally {
      ctx?.close().catch(() => {});
      if (id === readId.current) setReading(null);
    }
  };

  const start = async (which = part) => {
    if (live.current) return;
    setPart(which); setErr(""); setOut(null); setTake(null); setPhase("asking");
    const theRun = runOf(notes, { ...(which || {}), shift, speed }), length = runLength(theRun);
    const plain = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
    let stream = null, ctx = null, mr = null, raf = 0, tick = 0, done = false;
    const drop = () => {
      done = true; live.current = null;
      cancelAnimationFrame(raf); clearInterval(tick);
      document.removeEventListener("visibilitychange", hidden);
      releaseRecorder(mr);
      stream?.getTracks().forEach((x) => x.stop());
      ctx?.close().catch(() => {});
    };
    function hidden() { if (document.hidden) finish("Stopped, because the screen was hidden and a browser slows a hidden page down."); }
    let finish = () => {};
    live.current = { drop, finish: () => finish() };
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: "NotFoundError" });
      stream = await navigator.mediaDevices.getUserMedia({ audio: plain }).catch((x) => {
        if (mediaError(x).retry) return navigator.mediaDevices.getUserMedia({ audio: true });
        throw x;
      });
      if (done) { stream.getTracks().forEach((x) => x.stop()); return; }
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      await ctx.resume();
    } catch (x) {
      drop();
      setErr(micWords(mediaError(x).why));
      setPhase("idle");
      return;
    }
    if (done) { drop(); return; }

    const an = ctx.createAnalyser();
    an.fftSize = 4096;
    ctx.createMediaStreamSource(stream).connect(an);
    const wave = new Float32Array(an.fftSize);
    // The picture and the counting both run on what the singer HEARS, so a guide that reaches the ear late does not make them late.
    const late = plays === "start" ? 0 : Math.min(0.5, ctx.outputLatency || ctx.baseLatency || 0);
    const t0 = ctx.currentTime + LEAD_IN, clock = () => ctx.currentTime - t0 - late;

    const playNote = (midi, at, len, level) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "triangle"; o.frequency.value = targetHz(midi, offset);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level, at + 0.03);
      g.gain.setValueAtTime(level, Math.max(at + 0.03, at + len - 0.06)); g.gain.linearRampToValueAtTime(0, at + len);
      o.connect(g); g.connect(ctx.destination); o.start(at); o.stop(at + len + 0.02);
    };
    playNote(theRun[0].midi, t0 - LEAD_IN + 0.15, 1.2, 0.25);
    if (plays === "tones") theRun.forEach((n) => playNote(n.midi, t0 + n.at, n.len, 0.2));
    if (plays === "file") {
      const b = ctx.createBuffer(1, file.mono.length, file.rate), src = ctx.createBufferSource();
      b.copyToChannel(file.mono, 0);
      src.buffer = b; src.connect(ctx.destination);
      src.start(t0, notes[theRun[0].i].at, length + 0.2);
    }

    // The take, so it can be heard back or sent to the coach. It starts after the starting note, so only the singing is in it.
    const chunks = [];
    try {
      const type = bestMime(false);
      mr = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 96_000 });
      mr.ondataavailable = (x) => { if (x.data?.size) chunks.push(x.data); };
    } catch { mr = null; }

    const heard = [], trail = [], marks = [];
    let judgedTo = 0, ticks = 0;
    finish = async (note = "") => {
      if (done) return;
      const at = clock(), whole = at >= length;
      done = true;
      if (mr?.state === "recording") {
        await new Promise((ok) => { mr.onstop = ok; setTimeout(ok, 1500); try { mr.stop(); } catch { ok(); } });
        const blob = new Blob(chunks, { type: (mr.mimeType || chunks[0]?.type || "audio/webm").split(";")[0] });
        if (blob.size && at > 1) setTake({ secs: Math.round(Math.min(at, length) + 0.3), url: URL.createObjectURL(blob), name: `sing-along.${/mp4/.test(blob.type) ? "m4a" : /ogg/.test(blob.type) ? "ogg" : "webm"}` });
      }
      drop();
      const results = judgeRun(theRun, heard, { offset, until: whole ? Infinity : at }), s = sumUp(results);
      const fake = heardTheGuide(s, plays !== "start");
      let versus = "";
      // Only a whole tune, sung to its end, is comparable with the last one.
      if (whole && !which && !fake) {
        const k = `${mine ? `file:${file.name}:${notes.length}` : tune}|${speed}`;
        versus = againstLast(readLast(k), s);
        keepLast(k, { on: s.on, total: s.total, at: Date.now() });
      }
      setNow(null);
      setOut({ results, s, trail, versus, fake, note, hard: fake ? null : hardest(results) });
      setPhase("done");
    };

    setPhase("running");
    document.addEventListener("visibilitychange", hidden);
    tick = setInterval(() => {
      if (done) return;
      const t = clock();
      if (mr?.state === "inactive" && t >= -0.3 && !chunks.length) { try { mr.start(1000); } catch { mr = null; } }
      an.getFloatTimeDomainData(wave);
      const hz = Math.max(0, autoCorrelate(wave, ctx.sampleRate));
      // A reading is of a moment ago, so it is drawn against the note that was due then.
      const then = t - MIC_DELAY, near = noteAt(theRun, then);
      if (t > -0.5) {
        heard.push({ t, hz });
        if (hz && near) { const m = drawnMidi(hz, near.midi, offset); trail.push({ t: then, m, ok: Math.abs(m - near.midi) <= 0.5 }); }
      }
      // A finished note gets its mark as soon as its last reading is in.
      while (judgedTo < theRun.length && t > theRun[judgedTo].at + theRun[judgedTo].len + 0.1) {
        const [r] = judgeRun([theRun[judgedTo]], heard.slice(-Math.ceil(theRun[judgedTo].len / 0.02) - 40), { offset });
        marks[judgedTo++] = r.judged ? r.on : undefined;
      }
      if (ticks++ % 4 === 0) setNow({ in: t < 0 ? Math.ceil(-t) : 0, i: near ? theRun.indexOf(near) : theRun.length - 1, name: near ? nameOfMidi(near.midi) : "", cents: hz && near && then >= near.at ? Math.round((drawnMidi(hz, near.midi, offset) - near.midi) * 100) : null });
      if (t > length + 0.35) finish();
    }, 30);
    const frame = () => {
      if (done) return;
      if (cv.current) paint(cv.current, { run: theRun, t: clock(), trail, marks });
      raf = requestAnimationFrame(frame);
    };
    frame();
  };

  const first = notes[part?.from ?? 0];
  const partLine = part ? `notes ${part.from + 1} to ${part.to + 1}` : "";
  const guides = [["start", "Starting note only"], ["tones", "Every note · needs headphones"], ...(mine ? [["file", `Your file · needs headphones${fileGuide ? "" : " (original key and speed only)"}`]] : [])];
  return (
    <div className="space-y-3 text-sm">
      <p className="text-xs text-white/65">Sing the notes as they reach the line. The line you draw is the pitch your microphone hears, and any octave counts.
        Free, on this device, nothing is uploaded, and it never rates you: it counts the notes you were on.</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="What to sing">
        {TUNES.map((x) => (
          <button key={x.id} type="button" disabled={busy} aria-pressed={tune === x.id} title={x.from} onClick={() => choose(x.id)}
            className={`pill ${tune === x.id ? "ring-1 ring-mcz-cyan !text-mcz-cyan" : ""}`}>{x.name}</button>
        ))}
        {file && <button type="button" disabled={busy} aria-pressed={mine} onClick={() => choose("file")} className={`pill max-w-full truncate ${mine ? "ring-1 ring-mcz-cyan !text-mcz-cyan" : ""}`}>🎵 {file.name}</button>}
        <label className={`pill cursor-pointer ${busy || reading !== null ? "pointer-events-none opacity-50" : ""}`}>
          <Upload size={12} className="mr-1 inline" />{file ? "Another melody" : "Your own melody"}
          <input type="file" accept="audio/*,video/mp4,video/webm" className="hidden" disabled={busy || reading !== null} onChange={onFile} />
        </label>
      </div>
      {reading !== null && <p role="status" className="text-xs text-white/70"><Loader2 size={12} className="mr-1 inline animate-spin" />Reading the notes… {Math.round(reading * 100)}%
        <button type="button" className="re-link ml-2" onClick={() => { readId.current++; setReading(null); }}>Cancel</button></p>}
      <p className="text-[11px] text-white/55">{mine
        ? `${file.notes.length} notes read from your file${file.cut ? `, its first ${FILE_SECONDS / 60} minutes` : ""}${Math.abs(file.offset) >= 8 ? `. It is tuned ${Math.abs(file.offset)}¢ ${file.offset > 0 ? "above" : "below"} a piano, and you are measured against it, not the piano` : ""}.`
        : "Your own melody has to be one voice or one instrument on its own (a vocal track, a hummed idea). A full song has too much in it to read."}</p>

      <div className="flex flex-wrap items-end gap-2 text-[11px] text-white/60">
        <label className="flex flex-col gap-1">Starts on
          <select data-nomemo="true" className="neon-input !w-auto !py-1.5 text-xs" value={shift} disabled={busy} onChange={(e) => { setShift(Number(e.target.value)); reset(); }}>
            {Array.from({ length: 13 }, (_, k) => 6 - k).map((k) => <option key={k} value={k}>{first ? nameOfMidi(first.midi + k) : k}{k === 0 ? " (as written)" : ` (${k > 0 ? "+" : ""}${k})`}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">Speed
          <select data-nomemo="true" className="neon-input !w-auto !py-1.5 text-xs" value={speed} disabled={busy} onChange={(e) => { setSpeed(Number(e.target.value)); reset(); }}>
            {SPEEDS.map((x) => <option key={x} value={x}>{x * 100}%</option>)}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1">You hear
          <select data-nomemo="true" className="neon-input !w-auto !py-1.5 text-xs" value={plays} disabled={busy} onChange={(e) => { setGuide(e.target.value); reset(); }}>
            {guides.map(([k, l]) => <option key={k} value={k} disabled={k === "file" && !fileGuide}>{l}</option>)}
          </select>
        </label>
      </div>
      {plays !== "start" && <p className="text-xs text-mcz-gold">🎧 Put headphones on. Through a speaker the microphone hears the guide and counts that instead of you.</p>}

      <div className="flex min-h-[1.75rem] flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">{phase === "running" && now ? (now.in ? `Starts in ${now.in}` : `${now.name} · note ${now.i + 1} of ${run.length}`) : `${run.length} notes · ${Math.round(runLength(run))} seconds${part ? ` · ${partLine}` : ""}`}</span>
        {phase === "running" && now && !now.in && <span className={`tabular-nums ${now.cents !== null && Math.abs(now.cents) <= 50 ? "text-emerald-300" : "text-white/70"}`}>{now.cents === null ? "listening…" : `${now.cents > 0 ? "+" : ""}${now.cents}¢`}</span>}
      </div>
      <canvas ref={cv} className="block h-52 w-full rounded-xl border border-white/10 bg-black/40" role="img" aria-label="The melody, scrolling towards the line where you sing it" />
      <div className="flex flex-wrap items-center gap-2">
        {busy
          ? <button type="button" className="re-btn !w-auto px-4" onClick={() => live.current?.finish()} disabled={phase === "asking"}>{phase === "asking" ? <><Loader2 size={14} className="animate-spin" /> Waiting for the microphone…</> : <><Square size={14} /> Stop</>}</button>
          : <button type="button" className="neon-btn-primary !w-auto px-5" onClick={() => start()} disabled={!run.length || reading !== null}><Mic size={15} /> {out ? "Sing it again" : "Start singing"} · free</button>}
        {part && !busy && <button type="button" className="re-link" onClick={() => { setPart(null); reset(); }}>Back to the whole tune</button>}
      </div>
      {err && <p role="alert" className="text-sm text-mcz-gold">{err}</p>}

      {phase === "done" && out && (
        <div className="space-y-2" role="status">
          {out.note && <p className="text-xs text-mcz-gold">{out.note}</p>}
          {out.fake
            ? <p className="font-semibold text-mcz-gold">That was exact to within {out.s.avgOff}¢ on every note, which is what the guide sounds like through a speaker. Put headphones on and sing it again.</p>
            : <p className="font-semibold">{sumLine(out.s)} {out.versus && <span className="font-normal text-white/70">{out.versus}</span>}</p>}
          {!out.fake && leanLine(out.s) && <p className="text-xs text-white/75">{leanLine(out.s)}</p>}
          {out.s.total > 0 && <Chart results={out.results} trail={out.trail} />}
          {!out.fake && out.s.on < out.s.total && (
            <details className="text-xs text-white/70">
              <summary className="cursor-pointer">The {out.s.total - out.s.on} you missed</summary>
              <ul className="mt-1 columns-2 gap-4 sm:columns-3">{out.results.filter((r) => r.judged && !r.on).slice(0, 60).map((r) => <li key={r.i}>{r.i + 1}. {missLabel(r)}</li>)}</ul>
            </details>
          )}
          {out.hard && (out.hard.from !== (part?.from ?? 0) || out.hard.to !== (part?.to ?? notes.length - 1)) && (
            <button type="button" className="re-btn !w-auto px-4" onClick={() => start({ from: out.hard.from, to: out.hard.to })}>
              Sing just the hard part · notes {out.hard.from + 1} to {out.hard.to + 1} · free
            </button>
          )}
          {take && (
            <div className="space-y-1.5 rounded-xl border border-white/10 p-2.5">
              <p className="text-xs text-white/65">What the microphone recorded, {take.secs} seconds. It stays on this device unless you send it.</p>
              <audio controls src={take.url} className="w-full" />
              <button type="button" className="re-link text-xs" onClick={() => handOff(appKey, `${appKey}-take`, { kind: "clip", url: take.url, name: take.name })}>Put this take in the coach's recorder →</button>
              <p className="text-[11px] text-white/50">{IN_SHELL ? "Nothing is sent or charged until you press the coach's own Send button."
                : "The recorder there sends a short clip to Google's AI to find the genre: free, not kept, and you can switch it off there. The take itself is sent, and charged, only when you press Send."}</p>
            </div>
          )}
          <p className="text-[11px] text-white/45">This measures one run. It is not a rating, and pitch is one part of singing: the coach is what listens to the rest.</p>
        </div>
      )}
    </div>
  );
}
