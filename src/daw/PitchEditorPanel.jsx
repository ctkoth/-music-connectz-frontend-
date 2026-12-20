// Pitch editor — note-by-note pitch correction for ONE voice or ONE melody line (the Melodyne / Flex Pitch idea, built on Autotune's own pitch reading and
// shifter). Open the clip selected in the Playlist (or a file), the sung notes appear as blobs on a pitch grid, drag one up or down (or use the buttons),
// reduce or exaggerate its vibrato, or snap notes to a key. Looking is free; changing and rendering are StatZ's (or the free sample), the same line as
// Autotune. Nothing leaves the device and nothing is charged; the recording is changed only when you press "Put back in the clip".
// pitchedit.js is the logic (tested). The original clip is never touched: the edit is rendered to a NEW sound.
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play, Scissors, Send, Square, Undo2, Upload } from "lucide-react";
import { StatzSample, useStatzTrial } from "../components/StatzSample.jsx";
import { NOTE_NAMES, SCALES } from "./autotune.js";
import { MAX_SECONDS, analyse, centsFromNote, describeEdits, hasEdit, noteName, renderEdit, setEdit, snapEdits, targetMidi } from "./pitchedit.js";

const HISTORY = 30;
const W = 900, H = 240;

export default function PitchEditorPanel({ daw, busy: working, selectedClip, onSend, onReplace }) {
  const { s } = useStatzTrial();
  const allowed = !!(s?.is_statz || s?.active);
  const [src, setSrc] = useState(null);                  // { name, rate, channels, clipId }
  const [ana, setAna] = useState(null);                  // { track, notes, voicedShare }
  const [edits, setEdits] = useState({});
  const [past, setPast] = useState([]);                  // earlier edit sets, newest last
  const [pick, setPick] = useState(null);                // selected note id
  const [key, setKey] = useState(0); const [scale, setScale] = useState("major"); const [amount, setAmount] = useState(100);
  const [reading, setReading] = useState(false); const [rendering, setRendering] = useState(false); const [playing, setPlaying] = useState(false);
  const [err, setErr] = useState(""); const [msg, setMsg] = useState("");
  const canvas = useRef(null); const drag = useRef(null); const live = useRef({ ctx: null, src: null }); const cache = useRef(null);

  const notes = ana?.notes || [];
  const idx = notes.findIndex((n) => n.id === pick);
  const note = idx >= 0 ? notes[idx] : null;
  const edit = note ? edits[note.id] : null;
  const duration = src ? src.channels[0].length / src.rate : 0;

  // The grid: from the lowest to the highest note, with room either side.
  const range = useMemo(() => {
    if (!notes.length) return { lo: 48, hi: 72 };
    const ms = notes.map((n) => n.centre); let lo = Math.min(...ms) - 3, hi = Math.max(...ms) + 3;
    if (hi - lo < 10) { const c = (hi + lo) / 2; lo = c - 5; hi = c + 5; }
    return { lo: Math.floor(lo), hi: Math.ceil(hi) };
  }, [notes]);
  const yOf = (m) => H - ((m - range.lo) / (range.hi - range.lo)) * H;

  useEffect(() => {
    const c = canvas.current; if (!c || !ana) return;
    const g = c.getContext("2d"); g.clearRect(0, 0, W, H);
    g.font = "10px sans-serif"; g.textBaseline = "middle";
    for (let m = range.lo; m <= range.hi; m++) {
      const pc = ((m % 12) + 12) % 12, black = [1, 3, 6, 8, 10].includes(pc);
      g.fillStyle = black ? "rgba(255,255,255,.03)" : "rgba(255,255,255,.07)";
      g.fillRect(0, yOf(m + 0.5), W, yOf(m - 0.5) - yOf(m + 0.5));
      if (!black) { g.fillStyle = "rgba(255,255,255,.45)"; g.fillText(noteName(m), 3, yOf(m)); }
    }
    // What was sung, as a thin line.
    g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 1; g.beginPath(); let pen = false;
    ana.track.forEach((p) => {
      if (!(p.f > 0)) { pen = false; return; }
      const x = (p.t / duration) * W, y = yOf(69 + 12 * Math.log2(p.f / 440));
      if (pen) g.lineTo(x, y); else { g.moveTo(x, y); pen = true; }
    });
    g.stroke();
    for (const n of notes) {
      const e = edits[n.id], x0 = (n.t0 / duration) * W, x1 = Math.max(x0 + 3, (n.t1 / duration) * W);
      if (hasEdit(e)) { g.strokeStyle = "rgba(255,255,255,.35)"; g.setLineDash([3, 3]); g.strokeRect(x0, yOf(n.centre + 0.4), x1 - x0, yOf(n.centre - 0.4) - yOf(n.centre + 0.4)); g.setLineDash([]); }
      const t = targetMidi(n, e), y = yOf(t + 0.4), h = yOf(t - 0.4) - y;
      g.fillStyle = n.id === pick ? "rgba(244,114,182,.9)" : hasEdit(e) ? "rgba(250,204,21,.8)" : "rgba(34,211,238,.75)";
      g.beginPath(); g.roundRect ? g.roundRect(x0, y, x1 - x0, h, 4) : g.rect(x0, y, x1 - x0, h); g.fill();
    }
  }, [ana, edits, pick, range, duration, notes]);

  const silence = () => { const l = live.current; try { l.src?.stop(); } catch { /* ended */ } l.src = null; setPlaying(false); };
  useEffect(() => () => { try { live.current.src?.stop(); } catch { /* ended */ } live.current.ctx?.close().catch(() => {}); }, []);

  const start = async (name, rate, channels, clipId = null) => {
    silence(); setErr(""); setMsg(""); setEdits({}); setPast([]); setPick(null); setAna(null); cache.current = null;
    const cap = Math.floor(MAX_SECONDS * rate);
    const ch = channels[0].length > cap ? channels.map((c) => c.slice(0, cap)) : channels;
    setSrc({ name, rate, channels: ch, clipId }); setReading(true);
    if (channels[0].length > cap) setMsg(`Only the first ${MAX_SECONDS / 60} minutes are opened; a longer recording is cut where it ends.`);
    await new Promise((r) => setTimeout(r, 30));
    try {
      const a = analyse(ch, rate);
      if (a.voicedShare < 0.05 || !a.notes.length) { setErr(a.voicedShare < 0.05 ? `No pitched sound found in ${name} — this needs a voice or one instrument playing a line.` : `Pitch was heard in ${name}, but no note held long enough. Chords, drums and fast runs can't be read as notes.`); setSrc(null); return; }
      setAna(a); setPick(a.notes[0].id);
    } catch (e) { setErr(e.message || "Couldn't read that recording."); setSrc(null); } finally { setReading(false); }
  };
  const useClip = () => {
    const c = selectedClip?.();
    if (!c) { setErr("Select a clip in the Playlist first, then come back."); return; }
    const rate = c.buffer.sampleRate, a = Math.max(0, Math.round(c.from * rate)), z = Math.min(c.buffer.length, Math.round(c.to * rate));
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

  // Every change goes through here so Undo is exact. `soft` is a drag in progress (history is taken when it ends).
  const change = (next, soft = false) => { cache.current = null; if (!soft) setPast((p) => [...p, edits].slice(-HISTORY)); setEdits(next); setMsg(""); };
  const undo = () => { silence(); setPast((p) => { if (!p.length) return p; setEdits(p[p.length - 1]); cache.current = null; return p.slice(0, -1); }); };
  const step = (d) => { if (!notes.length) return; setPick(notes[(Math.max(0, idx) + d + notes.length) % notes.length].id); };
  const nudge = (semis) => note && change(setEdit(edits, note.id, { shift: (edit?.shift || 0) + semis }));

  // Dragging a note: up and down only, in steps of 5 cents. The note keeps its place in time.
  const point = (e) => { const r = e.currentTarget.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * duration, m: range.hi - ((e.clientY - r.top) / r.height) * (range.hi - range.lo) }; };
  const down = (e) => {
    if (!ana) return; const p = point(e);
    const hit = notes.find((n) => p.x >= n.t0 - 0.02 && p.x <= n.t1 + 0.02 && Math.abs(p.m - targetMidi(n, edits[n.id])) <= 0.9);
    setPick(hit ? hit.id : null);
    if (hit && allowed) { e.currentTarget.setPointerCapture?.(e.pointerId); drag.current = { id: hit.id, m0: p.m, shift0: edits[hit.id]?.shift || 0, before: edits, moved: false }; }
  };
  const move = (e) => {
    const d = drag.current; if (!d) return;
    const shift = Math.round((d.shift0 + (point(e).m - d.m0)) * 20) / 20;
    if (Math.abs(shift - (edits[d.id]?.shift || 0)) < 1e-9) return;
    d.moved = true; change(setEdit(edits, d.id, { shift }), true);
  };
  const up = () => { const d = drag.current; drag.current = null; if (d?.moved) setPast((p) => [...p, d.before].slice(-HISTORY)); };

  const render = async () => {
    if (cache.current?.edits === edits) return cache.current.channels;
    setRendering(true); await new Promise((r) => setTimeout(r, 20));
    try { const channels = renderEdit(src.channels, src.rate, ana.track, notes, edits); cache.current = { edits, channels }; return channels; } finally { setRendering(false); }
  };
  const toBuffer = (ctx, channels) => { const b = ctx.createBuffer(channels.length, channels[0].length, src.rate); channels.forEach((d, i) => b.copyToChannel(d, i)); return b; };
  const hear = async (whole) => {
    setErr("");
    try {
      if (playing) { silence(); return; }
      const channels = await render();
      const l = live.current; if (!l.ctx) l.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (l.ctx.state !== "running") await l.ctx.resume();
      const node = l.ctx.createBufferSource(); node.buffer = toBuffer(l.ctx, channels); node.connect(l.ctx.destination);
      node.onended = () => { if (l.src === node) { l.src = null; setPlaying(false); } };
      const a = whole || !note ? 0 : Math.max(0, note.t0 - 0.3), z = whole || !note ? duration : Math.min(duration, note.t1 + 0.3);
      node.start(0, a, z - a); l.src = node; setPlaying(true);
    } catch (e) { setErr(e.message || "This browser couldn't play it."); }
  };
  const wavOf = async () => { const channels = await render(); const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, src.rate); return daw.toWav(toBuffer(ctx, channels), 24); };
  const nameOf = () => `${src.name.replace(/\.[a-z0-9]{2,4}$/i, "")} (pitch edited)`.slice(0, 80);
  const [sending, setSending] = useState(false);
  const finish = async (fn, done) => { setErr(""); setSending(true); try { await fn(); setMsg(done); } catch (e) { setErr(e.message || "Couldn't make the edited sound."); } finally { setSending(false); } };
  const replace = () => finish(async () => onReplace(src.clipId, await wavOf(), nameOf()), "The clip now plays the pitch-edited sound. Undo in the Playlist puts the original back.");
  const send = () => finish(async () => onSend(await wavOf(), `${nameOf()}.wav`), "It is on its own track at the playhead.");

  const changed = Object.keys(edits).length;
  const lock = !allowed;
  return (
    <section className="space-y-3 rounded-xl border border-white/10 bg-black/40 p-3" aria-label="Pitch editor" data-tour="daw-pitch-editor">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold">🎚️ Pitch editor</span>
        <label className="re-btn !w-auto cursor-pointer px-2"><Upload size={13} /> Open a recording
          <input type="file" accept="audio/*" className="sr-only" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} /></label>
        <button type="button" className="re-btn !w-auto px-2" onClick={useClip} disabled={reading} title="Open the clip selected in the Playlist; nothing changes until you put it back"><Scissors size={13} /> Open the selected clip</button>
        <span className="text-white/55">looking is free · changing is StatZ's · on this device, no credits</span>
      </div>

      {!src ? (
        <p className="text-xs text-white/65">Open one voice or one melody line. Each sung note appears on a pitch grid; drag a note up or down, calm or exaggerate its vibrato, or snap notes to a key. It moves <b>pitch only</b>: timing never changes. Works on one line at a time — chords, duets and drums can't be read as notes.</p>
      ) : reading ? (
        <p className="text-xs text-white/70" role="status">Listening to {src.name}…</p>
      ) : ana && (
        <>
          <p className="text-xs text-white/70">{src.name} · {duration.toFixed(1)} s · {notes.length} note{notes.length === 1 ? "" : "s"} found{changed ? ` · ${describeEdits(notes, edits)}` : ""}</p>
          <canvas ref={canvas} width={W} height={H} className="h-[240px] w-full touch-none rounded-lg bg-black/40" style={{ cursor: lock ? "default" : "ns-resize" }}
                  aria-label="Pitch grid. Each blob is a sung note: drag one up or down to change its pitch, or use the buttons below."
                  onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
          <p className="text-[11px] text-white/50">White line: what was sung. Blue blobs: the notes. Gold: a note you changed (dashed outline: where it was). Pink: the note you are on.</p>

          {note && (
            <div className="space-y-2 rounded-lg bg-white/[0.04] p-2 text-xs" aria-live="polite">
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className="re-btn !w-auto px-2" onClick={() => step(-1)} aria-label="Previous note"><ChevronLeft size={13} /></button>
                <b>Note {idx + 1} of {notes.length}</b>
                <button type="button" className="re-btn !w-auto px-2" onClick={() => step(1)} aria-label="Next note"><ChevronRight size={13} /></button>
                <span className="text-white/70">
                  Sung {noteName(note.centre)}{centsFromNote(note.centre) ? ` (${Math.abs(centsFromNote(note.centre))} cents ${centsFromNote(note.centre) > 0 ? "sharp" : "flat"})` : ""}
                  {hasEdit(edit) && edit.shift ? <> → <b className="text-amber-300">{noteName(targetMidi(note, edit))}{centsFromNote(targetMidi(note, edit)) ? ` ${centsFromNote(targetMidi(note, edit)) > 0 ? "+" : ""}${centsFromNote(targetMidi(note, edit))}¢` : ""}</b></> : ""}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button type="button" className="re-btn !w-auto px-2" disabled={lock} onClick={() => nudge(-1)}>−1 semitone</button>
                <button type="button" className="re-btn !w-auto px-2" disabled={lock} onClick={() => nudge(-0.1)}>−10 ¢</button>
                <button type="button" className="re-btn !w-auto px-2" disabled={lock} onClick={() => nudge(0.1)}>+10 ¢</button>
                <button type="button" className="re-btn !w-auto px-2" disabled={lock} onClick={() => nudge(1)}>+1 semitone</button>
                <button type="button" className="re-btn !w-auto px-2" disabled={lock || !hasEdit(edit)} onClick={() => change(setEdit(edits, note.id, { shift: 0, vibrato: 1 }))}>Put this note back</button>
              </div>
              <label className="flex flex-wrap items-center gap-2 text-white/70">Vibrato &amp; drift {Math.round((edit?.vibrato ?? 1) * 100)}%
                <input type="range" min={0} max={200} step={10} disabled={lock} value={Math.round((edit?.vibrato ?? 1) * 100)} aria-label="Vibrato and drift for this note"
                       onChange={(e) => change(setEdit(edits, note.id, { vibrato: Number(e.target.value) / 100 }), true)} onPointerUp={() => setPast((p) => [...p, edits].slice(-HISTORY))} />
                <span className="text-white/50">0% = dead straight · 100% = as sung · 200% = twice as wobbly</span></label>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1 text-white/70">Key
              <select className="neon-input !w-auto !py-1" data-nomemo="true" value={key} onChange={(e) => setKey(Number(e.target.value))}>{NOTE_NAMES.map((n, i) => <option key={n} value={i}>{n}</option>)}</select></label>
            <label className="flex items-center gap-1 text-white/70">Scale
              <select className="neon-input !w-auto !py-1" data-nomemo="true" value={scale} onChange={(e) => setScale(e.target.value)}>{Object.entries(SCALES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
            <label className="flex items-center gap-1 text-white/70">Amount {amount}%
              <input type="range" min={0} max={100} step={5} value={amount} onChange={(e) => setAmount(Number(e.target.value))} aria-label="How far to snap" /></label>
            <button type="button" className="re-btn !w-auto px-2" disabled={lock} onClick={() => change(snapEdits(notes, edits, { key, scale, amount }))}>Snap every note to the key</button>
            <button type="button" className="re-btn !w-auto px-2" disabled={lock || !note} onClick={() => change(snapEdits(notes, edits, { key, scale, amount, ids: [note.id] }))}>Snap this note</button>
            <button type="button" className="re-btn !w-auto px-2" disabled={lock || !changed} onClick={() => change({})}>Put all back</button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button type="button" className="re-btn !w-auto px-2" onClick={() => hear(false)} disabled={rendering}>{playing ? <><Square size={13} /> Stop</> : <><Play size={13} /> {rendering ? "Rendering…" : note ? "Hear this note" : "Hear it"}</>}</button>
            <button type="button" className="re-btn !w-auto px-2" onClick={() => hear(true)} disabled={rendering || playing}>Hear the whole thing</button>
            <button type="button" className="re-btn !w-auto px-2" onClick={undo} disabled={!past.length}><Undo2 size={13} /> Undo</button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {src.clipId && <button type="button" className="neon-btn !w-auto px-3" onClick={replace} disabled={lock || sending || !!working || rendering || !changed}>Put back in the clip · free</button>}
            <button type="button" className="re-btn !w-auto px-2" onClick={send} disabled={lock || sending || !!working || rendering || !changed}><Send size={13} /> Send to its own track · free</button>
            <span className="text-white/55">Rendered on this device, kept in 24-bit. The recording itself is never changed in place.</span>
          </div>
          <p className="text-[11px] text-white/50">Honest limit: it shifts each note's pitch and keeps its timing, but it does not keep the voice's "body" (formants), so big moves — more than about three semitones — start to sound less natural.</p>
        </>
      )}
      {lock && ana && <div className="space-y-1"><p className="text-xs text-white/60">You can look at the notes for free. Moving them and rendering the result is StatZ's — or try it in the free sample.</p><StatzSample what="The pitch editor" /></div>}
      {msg && <p className="text-xs text-emerald-300" role="status">{msg}</p>}
      {err && <p className="text-xs text-mcz-ember" role="alert">{err}</p>}
    </section>
  );
}
