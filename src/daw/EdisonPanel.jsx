// The Edison window — Fruity Möbius's wave editor (FL's Edison). Load the clip selected in the Playlist (or a file), drag across the wave to select a
// stretch, then reverse / fade / normalize / silence / cut / crop / gain / flip it. Every edit makes a new copy in a history, so Undo is exact; the
// recording is changed only when you press "Put back in the clip", and that is one Undo step in the session. wave.js is the logic (tested).
import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Scissors, Send, Square, Undo2, Upload } from "lucide-react";
import { EDITS, GAIN_DB, applyEdit, describe, frames, range } from "./wave.js";

const MAX_SECONDS = 600;       // the engine's bound for one edit session, not a plan's number
const HISTORY = 20;
function peaksOf(ch, n) {
  const out = new Float32Array(n); const per = Math.max(1, Math.floor(ch.length / n));
  for (let i = 0; i < n; i++) { let m = 0; for (let k = i * per; k < Math.min(ch.length, (i + 1) * per); k += 4) m = Math.max(m, Math.abs(ch[k])); out[i] = m; }
  return out;
}

export default function EdisonPanel({ daw, busy: working, selectedClip, onSend, onReplace }) {
  const [hist, setHist] = useState([]);                  // [{ name, rate, channels, clipId? }] newest last
  const [sel, setSel] = useState(null);                  // [secondsA, secondsB] or null
  const [db, setDb] = useState(3);
  const [playing, setPlaying] = useState(false);
  const [err, setErr] = useState(""); const [msg, setMsg] = useState(""); const [sending, setSending] = useState(false);
  const canvas = useRef(null); const drag = useRef(null); const live = useRef({ ctx: null, src: null });
  const cur = hist[hist.length - 1] || null;
  const duration = cur ? frames(cur.channels) / cur.rate : 0;
  const peaks = useMemo(() => (cur ? peaksOf(cur.channels[0], 900) : null), [cur]);
  const clipId = hist[0]?.clipId || null;

  useEffect(() => {
    const c = canvas.current; if (!c || !cur) return;
    const g = c.getContext("2d"); const W = c.width, H = c.height;
    g.clearRect(0, 0, W, H);
    if (sel) { const a = (Math.min(...sel) / duration) * W, b = (Math.max(...sel) / duration) * W; g.fillStyle = "rgba(244,114,182,.25)"; g.fillRect(a, 0, Math.max(1, b - a), H); }
    g.fillStyle = "rgba(34,211,238,.8)";
    for (let i = 0; i < peaks.length; i++) { const h = Math.max(1, peaks[i] * H * 0.95); g.fillRect((i / peaks.length) * W, (H - h) / 2, Math.max(1, W / peaks.length), h); }
  }, [cur, peaks, sel, duration]);

  const silence = () => { const l = live.current; try { l.src?.stop(); } catch { /* ended */ } l.src = null; setPlaying(false); };
  useEffect(() => () => { try { live.current.src?.stop(); } catch { /* ended */ } live.current.ctx?.close().catch(() => {}); }, []);

  const start = (name, rate, channels, id = null) => {
    silence(); setErr(""); setMsg(""); setSel(null);
    const cap = Math.floor(MAX_SECONDS * rate);
    const trimmed = channels[0].length > cap ? channels.map((c) => c.slice(0, cap)) : channels;
    setHist([{ name, rate, channels: trimmed, clipId: id }]);
    if (channels[0].length > cap) setMsg(`Only the first ${MAX_SECONDS / 60} minutes are opened; a longer recording is cut where it ends.`);
  };
  const useClip = () => {
    const c = selectedClip?.();
    if (!c) { setErr("Select a clip in the Playlist first, then come back."); return; }
    const rate = c.buffer.sampleRate; const a = Math.max(0, Math.round(c.from * rate)), z = Math.min(c.buffer.length, Math.round(c.to * rate));
    start(c.name, rate, Array.from({ length: Math.min(2, c.buffer.numberOfChannels) }, (_, i) => c.buffer.getChannelData(i).slice(a, z)), c.id);
  };
  const onFile = async (f) => {
    if (!f) return;
    try {
      const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
      const b = await ctx.decodeAudioData(await f.arrayBuffer());
      start(f.name, b.sampleRate, Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, i) => b.getChannelData(i).slice()));
    } catch { setErr(`"${f.name}" couldn't be read as audio. WAV, MP3, M4A, OGG and FLAC work.`); }
  };

  const edit = (kind, opts) => {
    if (!cur) return; setErr(""); silence();
    const r = range(cur.channels, cur.rate, sel);
    const channels = applyEdit(cur.channels, cur.rate, kind, sel, opts);
    setHist((h) => [...h, { ...cur, channels }].slice(-HISTORY));
    setMsg(`${describe(kind, cur.channels, cur.rate, sel, opts)} Undo takes it back.`);
    if (kind === "cut" || kind === "crop") setSel(null);
    else if (r.whole) setSel(null);
  };
  const undo = () => { silence(); setHist((h) => (h.length > 1 ? h.slice(0, -1) : h)); setMsg(""); };

  const at = (e) => { const r = e.currentTarget.getBoundingClientRect(); return Math.max(0, Math.min(duration, ((e.clientX - r.left) / r.width) * duration)); };
  const down = (e) => { if (!cur) return; e.currentTarget.setPointerCapture?.(e.pointerId); const t = at(e); drag.current = t; setSel([t, t]); };
  const move = (e) => { if (drag.current == null) return; setSel([drag.current, at(e)]); };
  const up = () => { drag.current = null; setSel((s) => (s && Math.abs(s[1] - s[0]) < 0.005 ? null : s)); };

  const toBuffer = (ctx) => { const b = ctx.createBuffer(cur.channels.length, frames(cur.channels), cur.rate); cur.channels.forEach((d, i) => b.copyToChannel(d, i)); return b; };
  const hear = async () => {
    setErr("");
    try {
      if (playing) { silence(); return; }
      const l = live.current;
      if (!l.ctx) l.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (l.ctx.state !== "running") await l.ctx.resume();
      const r = range(cur.channels, cur.rate, sel);
      const node = l.ctx.createBufferSource(); node.buffer = toBuffer(l.ctx);
      node.connect(l.ctx.destination); node.onended = () => { if (l.src === node) { l.src = null; setPlaying(false); } };
      node.start(0, r.from / cur.rate, (r.to - r.from) / cur.rate); l.src = node; setPlaying(true);
    } catch (e) { setErr(e.message || "This browser couldn't play it."); }
  };

  const wavOf = () => { const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, cur.rate); return daw.toWav(toBuffer(ctx), 24); };
  const nameOf = () => `${cur.name.replace(/\.[a-z0-9]{2,4}$/i, "")} (edited)`.slice(0, 80);
  const finish = async (fn, done) => { setErr(""); setSending(true); try { await fn(); setMsg(done); } catch (e) { setErr(e.message || "Couldn't make the edited sound."); } finally { setSending(false); } };
  const replace = () => finish(() => onReplace(clipId, wavOf(), nameOf()), "The clip now plays the edited sound. Undo in the Playlist puts the original back.");
  const send = () => finish(() => onSend(wavOf(), `${nameOf()}.wav`), "It is on its own track at the playhead.");

  const r = cur ? range(cur.channels, cur.rate, sel) : null;
  const edits = hist.length - 1;
  return (
    <section className="space-y-3 rounded-xl border border-white/10 bg-black/40 p-3" aria-label="Edison" data-tour="daw-edison">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold">Edison</span>
        <label className="re-btn !w-auto cursor-pointer px-2"><Upload size={13} /> Open a recording
          <input type="file" accept="audio/*" className="sr-only" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} /></label>
        <button type="button" className="re-btn !w-auto px-2" onClick={useClip} title="Open the clip selected in the Playlist; nothing changes until you put it back"><Scissors size={13} /> Open the selected clip</button>
        <span className="text-white/55">free · on this device · nothing is changed until you put it back</span>
      </div>

      {!cur ? (
        <p className="text-xs text-white/65">Open a clip or a file, drag across the wave to pick a stretch, then reverse it, fade it, normalize it, silence it or cut it out. It is the quick fix you reach for before the clip goes back on the Playlist.</p>
      ) : (
        <>
          <p className="text-xs text-white/70">{cur.name} · {duration.toFixed(2)} s{edits ? ` · ${edits} edit${edits === 1 ? "" : "s"} so far` : ""}</p>
          <canvas ref={canvas} width={900} height={110} className="h-[110px] w-full touch-none cursor-crosshair rounded-lg bg-black/40" aria-label="Waveform. Drag to select a stretch."
                  onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
          <p className="text-xs text-white/60" aria-live="polite">
            {r.whole ? "Nothing selected, so an edit applies to the whole recording." : `Selected ${(r.from / cur.rate).toFixed(2)}–${(r.to / cur.rate).toFixed(2)} s (${((r.to - r.from) / cur.rate).toFixed(2)} s).`}
            {!r.whole && <button type="button" className="ml-2 underline" onClick={() => setSel(null)}>Clear</button>}
          </p>
          <div className="flex flex-wrap gap-1.5" aria-label="Edits">
            {EDITS.map((e) => <button key={e.key} type="button" className="re-btn !w-auto px-2 text-xs" title={e.what} onClick={() => edit(e.key)}>{e.label}</button>)}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1">Gain <input type="number" min={-GAIN_DB} max={GAIN_DB} step={0.5} value={db} data-nomemo="true" onChange={(e) => setDb(+e.target.value)} className="neon-input !w-20 !py-1 text-xs" /> dB</label>
            <button type="button" className="re-btn !w-auto px-2" onClick={() => edit("gain", { db })}>Apply gain</button>
            <button type="button" className="re-btn !w-auto px-2" onClick={hear}>{playing ? <><Square size={13} /> Stop</> : <><Play size={13} /> Hear {r.whole ? "it" : "the selection"}</>}</button>
            <button type="button" className="re-btn !w-auto px-2" onClick={undo} disabled={!edits}><Undo2 size={13} /> Undo</button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {clipId && <button type="button" className="neon-btn !w-auto px-3" onClick={replace} disabled={sending || !!working || !edits}>Put back in the clip · free</button>}
            <button type="button" className="re-btn !w-auto px-2" onClick={send} disabled={sending || !!working}><Send size={13} /> Send to its own track · free</button>
            <span className="text-white/55">Gain and normalize stop at full scale; a recording is kept in 24-bit.</span>
          </div>
        </>
      )}
      {msg && <p className="text-xs text-emerald-300" role="status">{msg}</p>}
      {err && <p className="text-xs text-mcz-ember" role="alert">{err}</p>}
    </section>
  );
}
