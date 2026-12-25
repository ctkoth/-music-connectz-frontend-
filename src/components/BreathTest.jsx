// "How long is your breath?" on BreathZ: one long note or one long hiss, timed by the microphone on this device (breathTest.js). Only the length and
// how level it was are kept; the sound is dropped as soon as it has been read.
import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { captureMic } from "../micCapture.js";
import { holdScreen, mediaError, micWords, openPlainMic } from "../recorder.js";
import { HOP, MAX_BREATH, WHY, breathLine, findBreath, levelsOf, readBreath } from "../breathTest.js";
import { when } from "../breathDays.js";

const KINDS = [["note", "One long note", "Take a full breath and sing “ah” on one note for as long as it stays comfortable."], ["hiss", "One long hiss", "Take a full breath and let it out on a steady “sss”, with no voice in it."]];

function Line({ rows }) {
  const top = Math.max(...rows.map((r) => r.seconds), 1), w = 300, h = 70, x = (i) => (rows.length === 1 ? w / 2 : 8 + (i / (rows.length - 1)) * (w - 16)), y = (s) => h - 8 - (s / top) * (h - 22);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label={`Your last ${rows.length}: ${rows.map((r) => `${r.seconds} seconds`).join(", ")}`}>
      <polyline points={rows.map((r, i) => `${x(i)},${y(r.seconds)}`).join(" ")} fill="none" stroke="#22e6ff" strokeWidth="2" />
      {rows.map((r, i) => <circle key={r.id} cx={x(i)} cy={y(r.seconds)} r="3.5" fill="#22e6ff" stroke="#0e0b1a" strokeWidth="2"><title>{`${r.seconds} s · ${when(r.at)}`}</title></circle>)}
      <text x={x(rows.length - 1)} y={y(rows.at(-1).seconds) - 7} textAnchor={rows.length > 1 ? "end" : "middle"} fontSize="10" fill="#fff">{rows.at(-1).seconds} s</text>
    </svg>
  );
}

export default function BreathTest({ tests, note, onChange }) {
  const [kind, setKind] = useState("note"), [phase, setPhase] = useState("idle"), [secs, setSecs] = useState(0), [out, setOut] = useState(null), [err, setErr] = useState("");
  const run = useRef(null);
  const drop = () => { const r = run.current; run.current = null; if (!r) return null; clearInterval(r.timer); r.screen?.(); const x = r.mic?.stop(); r.stream?.getTracks().forEach((t) => t.stop()); r.ctx?.close().catch(() => {}); return x; };
  useEffect(() => () => { drop(); }, []);
  const finish = async () => {
    const r = run.current; if (!r) return;
    const rate = r.ctx.sampleRate, x = drop(), read = readBreath(x || new Float32Array(0), rate, r.kind);
    if (read.why) { setPhase("idle"); setErr(WHY[read.why]); return; }
    const best = Math.max(0, ...(tests[r.kind] || []).map((t) => t.seconds)); setOut({ ...read, best }); setPhase("saving");
    try { onChange(await api("/api/economy/breathz/tests/", { method: "POST", body: { kind: r.kind, seconds: read.seconds, wobble: read.wobble } })); } catch (e) { setErr(`It was measured, but not kept: ${e.message}`); }
    setPhase("idle");
  };
  const start = async () => {
    setErr(""); setOut(null); setPhase("opening"); const r = run.current = { kind };
    try {
      r.stream = await openPlainMic(); if (run.current !== r) { r.stream.getTracks().forEach((t) => t.stop()); return; }
      r.ctx = new (window.AudioContext || window.webkitAudioContext)(); await r.ctx.resume(); r.mic = await captureMic(r.ctx, r.stream); if (run.current !== r) return;
      r.screen = holdScreen(); r.mic.begin(r.ctx.currentTime); r.at = r.ctx.currentTime; r.levels = []; r.read = 0; setSecs(0); setPhase("quiet");
      r.timer = setInterval(() => {
        const x = r.mic.soFar(), step = Math.round(r.ctx.sampleRate * HOP), n = Math.floor((x.length - r.read) / step) * step;
        r.levels.push(...levelsOf(x.subarray(r.read, r.read + n), r.ctx.sampleRate)); r.read += n;
        const b = findBreath(r.levels), past = r.ctx.currentTime - r.at;
        if (b) { setPhase("on"); setSecs(b.to - b.from); } else if (past > 0.9) setPhase("ready");
        if (b?.over || (b && b.to - b.from > MAX_BREATH) || (!b && past > 15)) finish();
      }, 120);
    } catch (e) { drop(); setPhase("idle"); setErr(micWords(mediaError(e).why)); }
  };
  const rows = tests[kind] || [], best = Math.max(0, ...rows.map((t) => t.seconds)), busy = phase !== "idle", shown = rows.slice(-20);
  return (
    <section className="neon-frame space-y-3 p-4" data-tour="breathz-test">
      <h3 className="font-display text-lg font-bold">How long is your breath? <span className="text-sm font-normal text-emerald-300">· free</span></h3>
      <div className="flex flex-wrap gap-2" role="group" aria-label="What to hold">
        {KINDS.map(([k, label]) => <button key={k} aria-pressed={kind === k} disabled={busy} onClick={() => { setKind(k); setOut(null); setErr(""); }} className={`rounded-full border px-3 py-1.5 text-sm ${kind === k ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/15 text-white/70"}`}>{label}</button>)}
      </div>
      <p className="text-sm text-white/75">{KINDS.find(([k]) => k === kind)[2]} It starts and stops timing by itself.</p>
      <div className="flex flex-wrap items-center gap-3">
        {!busy ? <button className="neon-btn-primary !w-auto px-5" onClick={start}><Mic size={15} /> Start · free</button> : <button className="re-btn !w-auto px-4" disabled={phase === "saving"} onClick={() => (phase === "on" ? finish() : (drop(), setPhase("idle")))}><Square size={13} /> Stop</button>}
        {busy && <span className="font-display text-2xl font-extrabold tabular-nums" role="status" aria-live="polite">{phase === "opening" ? <Loader2 className="animate-spin" size={18} /> : phase === "quiet" ? "Shh… listening to the room" : phase === "ready" ? "Go when you're ready" : `${secs.toFixed(1)} s`}</span>}
      </div>
      {out && <p className="rounded-lg bg-emerald-400/10 px-3 py-2 text-sm text-emerald-200" role="status">{breathLine(out)} {out.best && out.seconds > out.best ? `Your longest yet, ${(out.seconds - out.best).toFixed(1)} s past ${out.best} s.` : out.best ? `Your longest is ${out.best} s.` : "That's your starting mark."}</p>}
      {err && <p className="text-sm text-mcz-ember" role="alert">{err}</p>}
      {rows.length > 0 && (
        <div className="space-y-1">
          <Line rows={shown} />
          <details className="text-xs text-white/70"><summary className="cursor-pointer">Longest {best} s · {rows.length} kept</summary>
            <ul className="mt-1 space-y-1">{[...shown].reverse().map((t) => <li key={t.id} className="flex items-center gap-2"><span className="flex-1">{t.seconds} s · strayed ±{t.wobble} dB · {when(t.at)}</span><button className="text-white/55 hover:text-mcz-ember" aria-label={`Delete ${t.seconds} seconds`} onClick={() => api(`/api/economy/breathz/tests/${t.id}/`, { method: "DELETE" }).then(onChange).catch((e) => setErr(e.message))}><Trash2 size={12} /></button></li>)}</ul>
          </details>
        </div>
      )}
      <p className="text-[11px] text-white/55">{note}</p>
    </section>
  );
}
