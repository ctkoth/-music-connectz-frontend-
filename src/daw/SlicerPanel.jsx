// The Slicer window — Fruity Möbius's sampler (FL's Fruity Slicer). Load a recording (a file, or the clip you selected in the Playlist), cut it into up to
// 16 slices (equal parts, or at its hits), then play the slices back from a 16-step grid in any order, loop it, and send the result to the
// Playlist. Free, made and kept on this device; the recording is never uploaded. slicer.js is the logic (tested); this is the screen and the audio.
import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Scissors, Send, Square, Upload } from "lucide-react";
import { MAX_SECONDS, MAX_SLICES, cleanSeq, emptySeq, equalBounds, hitBounds, originalOrder, renderSequence, reverseOrder, shuffled, sliceFileName, speedFor, toSlices } from "./slicer.js";
import { STEPS } from "./rack.js";

const PEAKS = 600;
function peaksOf(ch) {
  const out = new Float32Array(PEAKS); const per = Math.max(1, Math.floor(ch.length / PEAKS));
  for (let i = 0; i < PEAKS; i++) { let m = 0; for (let k = i * per; k < Math.min(ch.length, (i + 1) * per); k += 4) m = Math.max(m, Math.abs(ch[k])); out[i] = m; }
  return out;
}

export default function SlicerPanel({ daw, bpm, busy: working, selectedClip, onSend }) {
  const [src, setSrc] = useState(null);                 // { name, rate, channels: [Float32Array], duration, peaks }
  const [mode, setMode] = useState("equal");
  const [count, setCount] = useState(8);
  const [sens, setSens] = useState(0.5);
  const [seq, setSeq] = useState(emptySeq);
  const [fit, setFit] = useState(0);
  const [cut, setCut] = useState(true);
  const [swing, setSwing] = useState(0);
  const [bars, setBars] = useState(4);
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(-1);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [sending, setSending] = useState(false);
  const canvas = useRef(null);
  const live = useRef({ ctx: null, src: null, t0: 0, len: 1 });
  const seed = useRef(1);

  const bounds = useMemo(() => {
    if (!src) return [0, 1];
    return mode === "hits" ? hitBounds(src.channels, src.rate, { sensitivity: sens }) : equalBounds(src.duration, count);
  }, [src, mode, count, sens]);
  const slices = useMemo(() => toSlices(bounds), [bounds]);
  const speed = src ? speedFor(src.duration, fit, bpm) : 1;
  const sq = useMemo(() => cleanSeq(seq, slices.length), [seq, slices.length]);

  // New cuts keep the steps that still point at a slice and drop the rest; an empty grid starts as the original order so there is sound at once.
  useEffect(() => { if (src) setSeq((s) => (s.some((v) => v >= 0) ? cleanSeq(s, slices.length) : originalOrder(slices.length))); }, [src, slices.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const c = canvas.current; if (!c || !src) return;
    const g = c.getContext("2d"); const W = c.width, H = c.height;
    g.clearRect(0, 0, W, H);
    g.fillStyle = "rgba(34,211,238,.75)";
    for (let i = 0; i < PEAKS; i++) { const h = Math.max(1, src.peaks[i] * H * 0.95); g.fillRect((i / PEAKS) * W, (H - h) / 2, Math.max(1, W / PEAKS), h); }
    g.strokeStyle = "rgba(244,114,182,.95)"; g.fillStyle = "rgba(255,255,255,.85)"; g.font = "11px sans-serif";
    slices.forEach((s, j) => { const x = (s.start / src.duration) * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.fillText(String(j + 1), x + 3, 12); });
  }, [src, slices]);

  const ctxFor = async () => {
    const l = live.current;
    if (!l.ctx) l.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (l.ctx.state !== "running") await l.ctx.resume();
    return l;
  };
  const toBuffer = (ctx, chans, rate) => { const b = ctx.createBuffer(chans.length, chans[0].length, rate); chans.forEach((d, i) => b.copyToChannel(d, i)); return b; };
  const silence = () => { const l = live.current; try { l.src?.stop(); } catch { /* ended */ } l.src = null; };

  const hear = async (j) => {
    setErr("");
    try {
      const l = await ctxFor(); silence();
      const s = slices[j]; const one = emptySeq(); one[0] = j;
      const out = renderSequence(src.channels, src.rate, [s], [0, ...Array(STEPS - 1).fill(-1)], { bpm, bars: 1, cut: false, speed });
      const n = Math.max(1, Math.floor(((s.end - s.start) / speed) * src.rate));
      const b = toBuffer(l.ctx, out.map((d) => d.subarray(0, Math.min(d.length, n))), src.rate);
      const node = l.ctx.createBufferSource(); node.buffer = b; node.connect(l.ctx.destination); node.start(); l.src = node;
    } catch (e) { setErr(e.message || "This browser couldn't play the slice."); }
  };

  const play = async () => {
    setErr("");
    try {
      const l = await ctxFor(); silence();
      const out = renderSequence(src.channels, src.rate, slices, sq, { bpm, swing, bars: 1, cut, speed });
      const b = toBuffer(l.ctx, out, src.rate);
      const node = l.ctx.createBufferSource(); node.buffer = b; node.loop = true; node.connect(l.ctx.destination);
      l.t0 = l.ctx.currentTime + 0.03; l.len = b.duration; node.start(l.t0); l.src = node; setPlaying(true);
    } catch (e) { setErr(e.message || "This browser couldn't play the pattern."); setPlaying(false); }
  };
  const stop = () => { silence(); setPlaying(false); setStep(-1); };
  // An edit while it loops is heard on the next pass.
  useEffect(() => { if (playing) play(); }, [sq, cut, swing, fit, bpm, slices]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!playing) return undefined;
    let raf = 0;
    const tick = () => { const l = live.current; if (l.src) { const pos = (((l.ctx.currentTime - l.t0) % l.len) + l.len) % l.len; setStep(Math.min(STEPS - 1, Math.floor((pos / l.len) * STEPS))); } raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);
  useEffect(() => () => { silence(); live.current.ctx?.close().catch(() => {}); }, []);

  const load = (name, rate, chans) => {
    stop(); setErr(""); setMsg("");
    const dur = chans[0].length / rate;
    const cap = Math.floor(MAX_SECONDS * rate);
    const trimmed = chans[0].length > cap ? chans.map((c) => c.slice(0, cap)) : chans;
    const duration = trimmed[0].length / rate;
    setSrc({ name, rate, channels: trimmed, duration, peaks: peaksOf(trimmed[0]) });
    setSeq(emptySeq());
    if (dur > MAX_SECONDS) setMsg(`Only the first ${MAX_SECONDS} seconds are sliced; a longer recording is cut where it ends.`);
  };
  const onFile = async (f) => {
    if (!f) return;
    try {
      const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
      const b = await ctx.decodeAudioData(await f.arrayBuffer());
      load(f.name, b.sampleRate, Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, i) => b.getChannelData(i).slice()));
    } catch { setErr(`"${f.name}" couldn't be read as audio. WAV, MP3, M4A, OGG and FLAC work.`); }
  };
  const useClip = () => {
    const c = selectedClip?.();
    if (!c) { setErr("Select a clip in the Playlist first, then come back."); return; }
    const rate = c.buffer.sampleRate; const a = Math.max(0, Math.round(c.from * rate)), z = Math.min(c.buffer.length, Math.round(c.to * rate));
    load(c.name, rate, Array.from({ length: Math.min(2, c.buffer.numberOfChannels) }, (_, i) => c.buffer.getChannelData(i).slice(a, z)));
  };

  const setStepTo = (i, delta) => setSeq((s) => { const n = slices.length; const cur = cleanSeq(s, n)[i]; const next = ((cur + 1 + delta + (n + 1)) % (n + 1)) - 1; const o = cleanSeq(s, n); o[i] = next; return o; });

  const send = async () => {
    setErr(""); setMsg(""); setSending(true);
    try {
      const out = renderSequence(src.channels, src.rate, slices, sq, { bpm, swing, bars, cut, speed });
      const rate = daw.sampleRate();
      const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, src.rate);
      const buf = ctx.createBuffer(out.length, out[0].length, src.rate); out.forEach((d, i) => buf.copyToChannel(d, i));
      await onSend(daw.toWav(buf, 24), sliceFileName(src.name, bars));
      void rate;
    } catch (e) { setErr(e.message || "Couldn't render the slices."); } finally { setSending(false); }
  };

  const empty = !sq.some((v) => v >= 0);
  return (
    <section className="space-y-3 rounded-xl border border-white/10 bg-black/40 p-3" aria-label="Slicer" data-tour="daw-slicer">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold">Slicer</span>
        <label className="re-btn !w-auto cursor-pointer px-2"><Upload size={13} /> Load a recording
          <input type="file" accept="audio/*" className="sr-only" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} /></label>
        <button type="button" className="re-btn !w-auto px-2" onClick={useClip} title="Slice the clip selected in the Playlist; the clip itself is not changed"><Scissors size={13} /> Use the selected clip</button>
        <span className="text-white/55">free · stays on this device · the original is never changed</span>
      </div>

      {!src ? (
        <p className="text-xs text-white/65">Load a drum loop, a phrase or a sample, cut it into up to {MAX_SLICES} slices, then re-play the slices from 16 steps in any order. It is how a break becomes a new beat.</p>
      ) : (
        <>
          <p className="text-xs text-white/70">{src.name} · {src.duration.toFixed(2)} s · {slices.length} slice{slices.length === 1 ? "" : "s"}</p>
          <canvas ref={canvas} width={900} height={90} className="h-[90px] w-full rounded-lg bg-black/40" aria-label="Waveform with the slice cuts" />
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex overflow-hidden rounded-lg border border-white/15" role="radiogroup" aria-label="Cut by">
              {[["equal", "Equal parts"], ["hits", "At the hits"]].map(([k, l]) => (
                <button key={k} type="button" role="radio" aria-checked={mode === k} onClick={() => setMode(k)} className={`px-2.5 py-1.5 ${mode === k ? "bg-white/20 text-white" : "text-white/55"}`}>{l}</button>
              ))}
            </div>
            {mode === "equal"
              ? <label className="flex items-center gap-1">Parts <select className="neon-input !w-auto !py-1 text-xs" data-nomemo="true" value={count} onChange={(e) => setCount(+e.target.value)}>{[2, 3, 4, 6, 8, 12, 16].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
              : <label className="flex items-center gap-1">Sensitivity <input type="range" min={0} max={1} step={0.05} value={sens} onChange={(e) => setSens(+e.target.value)} className="w-24" /></label>}
            <label className="flex items-center gap-1" title="Plays the recording faster or slower so it spans this many bars at the session tempo. Pitch moves with the speed.">Fit to
              <select className="neon-input !w-auto !py-1 text-xs" data-nomemo="true" value={fit} onChange={(e) => setFit(+e.target.value)}>
                <option value={0}>as recorded</option>{[1, 2, 4].map((n) => <option key={n} value={n}>{n} bar{n > 1 ? "s" : ""}</option>)}</select></label>
            {fit > 0 && <span className="text-white/55">{speed.toFixed(2)}× speed; pitch follows</span>}
          </div>

          <div className="flex flex-wrap gap-1.5" aria-label="Slices">
            {slices.map((s, j) => (
              <button key={j} type="button" onClick={() => hear(j)} className="re-btn !w-auto px-2 text-xs" aria-label={`Hear slice ${j + 1}`}>{j + 1}<span className="ml-1 text-white/50">{(s.end - s.start).toFixed(2)}s</span></button>
            ))}
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="grid min-w-[560px] grid-cols-16 gap-1" style={{ gridTemplateColumns: `repeat(${STEPS}, minmax(0, 1fr))` }} role="group" aria-label="Steps">
              {sq.map((v, i) => (
                <button key={i} type="button" onClick={() => setStepTo(i, 0)} onContextMenu={(e) => { e.preventDefault(); setStepTo(i, -2); }}
                        aria-label={`Step ${i + 1}: ${v >= 0 ? `slice ${v + 1}` : "rest"}`} title="Click for the next slice, right-click for the one before"
                        className={`h-10 rounded text-xs font-semibold ${i % 4 === 0 ? "ring-1 ring-white/25" : ""} ${v >= 0 ? "bg-mcz-cyan/30 text-white" : "bg-white/5 text-white/30"} ${step === i ? "outline outline-2 outline-emerald-300" : ""}`}>
                  {v >= 0 ? v + 1 : "·"}</button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {playing
              ? <button type="button" className="neon-btn-primary !w-auto px-3" onClick={stop}><Square size={14} /> Stop</button>
              : <button type="button" className="neon-btn-primary !w-auto px-3" onClick={play} disabled={empty}><Play size={14} /> Play</button>}
            <button type="button" className="re-btn !w-auto px-2" onClick={() => setSeq(originalOrder(slices.length))}>Original order</button>
            <button type="button" className="re-btn !w-auto px-2" onClick={() => setSeq(reverseOrder(slices.length))}>Reverse</button>
            <button type="button" className="re-btn !w-auto px-2" onClick={() => { seed.current += 1; setSeq((s) => shuffled(cleanSeq(s, slices.length), seed.current)); }}>Shuffle</button>
            <button type="button" className="re-btn !w-auto px-2" onClick={() => setSeq(emptySeq())}>Clear</button>
            <label className="flex items-center gap-1"><input type="checkbox" checked={cut} onChange={(e) => setCut(e.target.checked)} /> Cut each slice at the next step</label>
            <label className="flex items-center gap-1 text-white/60">Swing <input type="range" min={0} max={0.6} step={0.05} value={swing} className="w-20" onChange={(e) => setSwing(+e.target.value)} /><span className="w-8 tabular-nums">{Math.round(swing * 100)}%</span></label>
            <span className="text-white/55">{bpm} BPM · the session's, above</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1">Bars <select className="neon-input !w-auto !py-1 text-xs" data-nomemo="true" value={bars} onChange={(e) => setBars(+e.target.value)}>{[1, 2, 4, 8].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
            <button type="button" className="re-btn !w-auto px-3" onClick={send} disabled={empty || sending || !!working}><Send size={12} /> {sending ? "Rendering…" : "Send to the Playlist"}</button>
            <span className="text-white/55">free · lands on its own track at the playhead</span>
          </div>
        </>
      )}
      {msg && <p role="status" className="text-xs text-emerald-300">{msg}</p>}
      {err && <p className="text-xs text-mcz-ember">{err}</p>}
    </section>
  );
}
