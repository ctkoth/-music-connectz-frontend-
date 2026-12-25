// Talk over the video: it plays while the microphone listens, and what was said lands on an audio track where it was said. The microphone is read
// on the audio clock (micCapture.js), so the first word is where the playhead was and not wherever a recorder happened to start.
import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square } from "lucide-react";
import { captureMic, deviceDelay } from "../micCapture.js";
import { holdScreen, mediaError, micWords, openPlainMic } from "../recorder.js";
import { encodeWav } from "../mastering/wav.js";
import { MAX_SECONDS, clock } from "./project.js";

export default function VoiceOver({ engine, from, length, disabled, onTick, onTake, onBusy }) {
  const [phase, setPhase] = useState("idle");            // idle | opening | 3 | 2 | 1 | on
  const [phones, setPhones] = useState(false);
  const [secs, setSecs] = useState(0);
  const [level, setLevel] = useState(0);
  const [msg, setMsg] = useState("");
  const run = useRef(null);
  const off = () => { const r = run.current; run.current = null; if (!r) return null; clearInterval(r.timer); r.screen?.(); engine.current?.stop(); engine.current?.setMonitor(true); const pcm = r.mic?.stop(); r.stream?.getTracks().forEach((t) => t.stop()); return { ...r, pcm }; };
  useEffect(() => () => { off(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const start = async () => {
    setMsg(""); setPhase("opening"); onBusy(true);
    const r = run.current = { from }, here = () => run.current === r, ctx = engine.current.context();
    try {
      engine.current.stop();
      r.stream = await openPlainMic();
      if (!here()) { r.stream.getTracks().forEach((t) => t.stop()); return; }
      await ctx.resume(); r.mic = await captureMic(ctx, r.stream); r.rate = ctx.sampleRate; r.screen = holdScreen();
      for (const n of [3, 2, 1]) { if (!here()) return; setPhase(String(n)); await new Promise((ok) => setTimeout(ok, 700)); }
      if (!here()) return;
      r.began = ctx.currentTime; r.zero = r.began - from; r.mic.begin(r.began);
      engine.current.setMonitor(phones);
      let first = true;
      if (from < length - 0.05) engine.current.play({ from, onTick: (t) => { if (first && t < length) { first = false; r.zero = ctx.currentTime - t; } onTick(t); } }).catch(() => {});
      setPhase("on"); setSecs(0);
      r.timer = setInterval(() => { const s = ctx.currentTime - r.began; setSecs(s); setLevel(r.mic.level()); if (from + s >= MAX_SECONDS) stop(); }, 100);
    } catch (e) { off(); onBusy(false); setPhase("idle"); setMsg(micWords(mediaError(e).why)); }
  };
  const stop = async () => {
    const late = run.current?.mic ? deviceDelay(engine.current.context(), run.current.mic) : { secs: 0 }, r = off();
    setPhase("idle"); setLevel(0); onBusy(false);
    if (!r?.pcm) return;
    // What was said is heard a little after it was said; with nothing in the ears only the microphone's own part of that counts.
    const skip = Math.max(0, Math.round((r.zero + r.from - r.began + (phones ? late.secs : Math.min(late.secs, r.mic.latency || 0))) * r.rate)), pcm = r.pcm.subarray(Math.min(skip, r.pcm.length));
    let loud = 0; for (let i = 0; i < pcm.length; i += 7) loud = Math.max(loud, Math.abs(pcm[i]));
    if (pcm.length < r.rate * 0.3) { setMsg("That was too short to keep."); return; }
    if (loud < 0.004) { setMsg("The microphone heard nothing, so nothing was added. Check that it isn't muted, and that the right one is chosen in your browser."); return; }
    await onTake(new Blob([encodeWav([pcm], r.rate, { bitDepth: 16 })], { type: "audio/wav" }), r.from);
  };

  const on = phase === "on", busy = phase !== "idle";
  return (
    <details className="neon-frame p-3 text-xs" data-tour="videoz-voiceover" open={busy || undefined}>
      <summary className="cursor-pointer font-semibold">🎙 Record a voice-over <span className="font-normal text-white/60">· free · stays on your device</span></summary>
      <div className="mt-2 space-y-2">
        <p className="text-white/60">The video plays from the playhead while you talk, and what you say goes onto an audio track right there. You can keep talking after it ends.</p>
        <label className="flex items-center gap-2 text-white/80"><input type="checkbox" checked={phones} disabled={busy} onChange={(e) => setPhones(e.target.checked)} /> I&apos;m wearing headphones, let me hear the video <span className="text-white/50">(without them the microphone would record it too)</span></label>
        <div className="flex flex-wrap items-center gap-3">
          {!busy && <button className="neon-btn-primary !w-auto px-4" disabled={disabled} onClick={start}><Mic size={14} /> Start at {clock(from, true)}</button>}
          {busy && !on && <span className="flex items-center gap-2 text-lg font-bold" role="status">{phase === "opening" ? <><Loader2 size={14} className="animate-spin" /> <span className="text-xs font-normal">Waiting for the microphone…</span></> : phase}</span>}
          {on && <button className="re-btn !w-auto !border-red-500 px-4 text-red-300" onClick={stop}><Square size={12} /> Stop and keep it</button>}
          {on && <span className="tabular-nums" role="status">● {clock(secs, true)}</span>}
          {on && <span className="h-2 w-24 overflow-hidden rounded bg-white/10" aria-hidden="true"><span className="block h-full bg-emerald-400" style={{ width: `${Math.min(100, level * 140)}%` }} /></span>}
        </div>
        {msg && <p role="alert" className="text-mcz-ember">{msg}</p>}
      </div>
    </details>
  );
}
