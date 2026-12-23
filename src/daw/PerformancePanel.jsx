// The Performance window — Witchcraft's live loop launcher (Mixcraft's Performance Panel). A grid of pads, each holding a loop in the
// session's key and tempo. A press books the loop for the NEXT bar (or beat) so it lands in time; press again to stop it the same way.
// Record the pads and the performance is put on the timeline as clips, one track a pad. Every loop is made on the device by the
// engine's own generators, nothing is uploaded, and it is free. launch.js is the booking logic (tested); this is the clock and the sound.
import { useEffect, useMemo, useRef, useState } from "react";
import { Circle, Octagon, Send } from "lucide-react";
import { allowedLoops, loopCatalogue } from "./loops.js";
import { keyOf, renderLoop } from "./loopRender.js";
import { OWN_FAMILY, fitFrames } from "./ownClips.js";
import { KEYS, MODES } from "./chords.js";
import { FOLLOW_ACTIONS, FOLLOW_BARS, QUANTS, barBeat, clipsBetween, followUp, followValue, launchScene, parseFollow, nextBoundary, padState, press, quantBeats, stopAll, tileChannels } from "./launch.js";
import { loadLimits, TIER_LABEL } from "../limits.js";
import { goToSpot } from "../goto.js";

const LOOPS = loopCatalogue();
const SLOTS = 12;
const LOOP_BARS = 4;
const COLS = 4;
// Performance: a loop replaces the other loop of its family. Launcher (Bitwig): each COLUMN is a track that plays one clip at a time, so a pad
// replaces whatever else is playing in its column, whatever the loop is.
const family = (loopOf, launcher) => (pad) => (launcher ? pad % COLS : loopOf(pad)?.family ?? null);
const STATE_STYLE = {
  stopped: "border-white/15 bg-white/5 text-white/80",
  queued: "border-amber-300 bg-amber-300/15 text-amber-200 animate-pulse",
  playing: "border-emerald-300 bg-emerald-300/20 text-emerald-100",
  stopping: "border-mcz-ember bg-mcz-ember/15 text-mcz-ember animate-pulse",
};
const STATE_WORD = { stopped: "", queued: "starts next bar", playing: "playing", stopping: "stops next bar" };

/** The default pad per slot: a mix of families so the first press already sounds like a band. */
function starters(ok) {
  const by = {};
  for (const l of LOOPS) if (ok.has(l.id)) (by[l.family] ||= []).push(l.id);
  const order = ["Drums", "Bass", "Chords", "Keys", "Arps"];
  const out = [];
  for (let i = 0; out.length < SLOTS && i < 6; i++) for (const f of order) if (by[f]?.[i] && out.length < SLOTS) out.push(by[f][i]);
  while (out.length < SLOTS) out.push(null);
  return out;
}

export default function PerformancePanel({ launcher = false, daw, bpm, sessionKey, playhead, busy: working, onPlace, ownClips = [] }) {
  const [lim, setLim] = useState(null);
  useEffect(() => { loadLimits().then(setLim).catch(() => {}); }, []);
  const cap = lim && "imagez_layers" in lim ? lim.imagez_layers : null;
  const usable = cap == null ? SLOTS : Math.min(SLOTS, cap);
  const ok = useMemo(() => allowedLoops(cap), [cap]);
  const { key, mode } = keyOf(sessionKey);

  const [assign, setAssign] = useState(() => starters(allowedLoops(null)));
  const [quant, setQuant] = useState("bar");
  const [events, setEvents] = useState([]);
  const [beat, setBeat] = useState(0);
  const [running, setRunning] = useState(false);
  const [made, setMade] = useState({});            // pad -> true once its buffer is ready
  const [rec, setRec] = useState(null);            // { from, to|null }
  const [take, setTake] = useState(null);          // the finished performance { from, to, events }
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [placing, setPlacing] = useState(false);

  const live = useRef({ ctx: null, t0: 0, spb: 60 / bpm, bpm, sources: {}, bufs: {}, running: false, timer: 0 });
  const evRef = useRef(events); evRef.current = events;
  // Follow actions (launch.js): per pad, "after N bars stop / play the next / a random one in this column". Read by the clock's timer, so they live in refs.
  const [follow, setFollow] = useState({});
  const followRef = useRef(follow); followRef.current = follow;
  const hasRef = useRef(() => false);
  const loopOf = (p) => LOOPS.find((l) => l.id === assign[p]) || ownClips.find((c) => c.id === assign[p]) || null;
  // A member's own clip is theirs, so the plan's loop count never locks it; only the pad count does.
  const usableLoop = (l) => !!l && (l.own || ok.has(l.id));
  const renderBpm = running ? live.current.bpm : bpm;   // while the clock runs, pads are made at ITS tempo so what is heard and what is placed agree
  const sig = `${renderBpm}|${key}|${mode}`;

  // Keep every assigned pad rendered for this tempo and key. A change of either re-makes them (and only while nothing is running).
  useEffect(() => {
    let gone = false;
    const L = live.current;
    if (!daw) return undefined;
    (async () => {
      for (let p = 0; p < SLOTS; p++) {
        const loop = loopOf(p);
        if (!usableLoop(loop) || p >= usable) continue;
        const k = loop.own ? `${loop.id}|${loop.from}|${loop.to}|${renderBpm}` : `${loop.id}|${sig}`;
        if (L.bufs[p]?.k === k) continue;
        setMade((m) => ({ ...m, [p]: false }));
        try {
          const buf = loop.own ? ownBuffer(loop, renderBpm) : await renderLoop(loop, { bpm: renderBpm, sessionKey, bars: LOOP_BARS, rate: L.ctx?.sampleRate || daw.sampleRate() });
          if (gone) return;
          L.bufs[p] = { k, buf };
          setMade((m) => ({ ...m, [p]: true }));
        } catch (e) { if (!gone) setErr(e.message || "Couldn't make that loop."); }
      }
    })();
    return () => { gone = true; };
  }, [assign, sig, usable, ok]); // eslint-disable-line react-hooks/exhaustive-deps

  // A clip of the member\'s own, cut or padded to whole bars at the running tempo (ownClips.js): never stretched.
  const ownBuffer = (clip, tempo) => {
    const src = daw.buffer(clip.src);
    if (!src) throw new Error(`${clip.label} is not loaded yet. Play the session once, then try again.`);
    const { start, frames, total } = fitFrames(src.sampleRate, clip.from, clip.to, tempo);
    const out = new AudioBuffer({ length: Math.max(1, total), sampleRate: src.sampleRate, numberOfChannels: src.numberOfChannels });
    for (let c = 0; c < src.numberOfChannels; c++) out.copyToChannel(src.getChannelData(c).subarray(start, start + frames), c);
    return out;
  };
  hasRef.current = (p) => !!loopOf(p) && !!made[p] && p < usable;
  const nowBeat = () => { const L = live.current; return L.ctx && L.running ? Math.max(0, (L.ctx.currentTime - L.t0) / L.spb) : 0; };

  // Play whatever is booked. Each booked event is handed to the audio clock once, at its own time.
  const applyEvents = () => {
    const L = live.current; if (!L.ctx) return;
    const list = evRef.current;
    // A cancelled booking removes an event, so each pad's sources are reconciled against its events every time.
    for (let p = 0; p < SLOTS; p++) {
      const mine = list.filter((e) => e.pad === p).sort((a, b) => a.at - b.at);
      const have = L.sources[p] || (L.sources[p] = []);
      // drop booked-but-future sources that are no longer wanted
      for (const s of have.slice()) {
        const want = mine.some((e) => e.on && Math.abs(e.at - s.at) < 1e-6);
        if (!want && s.at > (L.ctx.currentTime - L.t0) / L.spb + 0.001) { try { s.src.stop(); s.src.disconnect(); } catch { /* not started */ } have.splice(have.indexOf(s), 1); }
      }
      for (let i = 0; i < mine.length; i++) {
        const e = mine[i];
        if (!e.on) {
          const s = have.find((x) => x.endAt == null && x.at < e.at);
          if (s && s.endAt !== e.at) { s.endAt = e.at; try { s.src.stop(L.t0 + e.at * L.spb); } catch { /* ended */ } }
          continue;
        }
        if (have.some((s) => Math.abs(s.at - e.at) < 1e-6)) continue;
        const b = L.bufs[p]?.buf; if (!b) continue;
        const src = L.ctx.createBufferSource(); src.buffer = b; src.loop = true;
        const g = L.ctx.createGain(); g.gain.value = 0.9; src.connect(g); g.connect(L.ctx.destination);
        const when = Math.max(L.ctx.currentTime, L.t0 + e.at * L.spb);
        src.start(when);
        // a start that is already late joins at the right point in the loop rather than from its top
        have.push({ src, at: e.at, endAt: null });
        const next = mine.slice(i + 1).find((x) => !x.on);
        if (next) { have.at(-1).endAt = next.at; try { src.stop(L.t0 + next.at * L.spb); } catch { /* ended */ } }
      }
    }
  };

  const ensureClock = async () => {
    const L = live.current;
    if (!L.ctx) L.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (L.ctx.state !== "running") await L.ctx.resume();
    if (!L.running) {
      L.running = true;
      L.t0 = L.ctx.currentTime + 0.08; L.spb = 60 / bpm; L.bpm = bpm; setRunning(true);
      L.timer = window.setInterval(() => {
        const nb = Math.max(0, (L.ctx.currentTime - L.t0) / L.spb);
        setBeat(nb);
        const next = followUp(evRef.current, nb, followRef.current, { cols: COLS, count: SLOTS, has: hasRef.current });
        if (next !== evRef.current) { evRef.current = next; setEvents(next); applyEvents(); }
      }, 100);
    }
    return L;
  };

  const tap = async (p) => {
    setErr(""); setMsg("");
    const loop = loopOf(p);
    if (!loop || !made[p] || p >= usable) return;
    try {
      const L = await ensureClock();
      const b = Math.max(0, (L.ctx.currentTime - L.t0) / L.spb);
      const q = quantBeats(quant);
      setEvents((ev) => {
        const next = press(ev, p, b, q, family(loopOf, launcher));
        evRef.current = next; queueMicrotask(applyEvents);
        return next;
      });
    } catch (e) { setErr(e.message || "This browser couldn't start the sound."); }
  };

  const tapScene = async (row) => {
    setErr(""); setMsg("");
    const pads = Array.from({ length: COLS }, (_, c) => row * COLS + c).filter((p) => loopOf(p) && made[p] && p < usable);
    if (!pads.length) { setMsg("That scene has no ready pads yet."); return; }
    try {
      const L = await ensureClock();
      const b = Math.max(0, (L.ctx.currentTime - L.t0) / L.spb);
      setEvents((ev) => { const next = launchScene(ev, pads, b, quantBeats(quant), family(loopOf, true)); evRef.current = next; queueMicrotask(applyEvents); return next; });
    } catch (e) { setErr(e.message || "This browser couldn't start the sound."); }
  };

  const stopEverything = () => {
    const L = live.current;
    const b = nowBeat();
    setEvents((ev) => { const next = stopAll(ev, b, quantBeats(quant)); evRef.current = next; queueMicrotask(applyEvents); return next; });
    if (rec && rec.to == null) endRecording(b);
  };
  const reset = () => {
    const L = live.current;
    window.clearInterval(L.timer);
    for (const list of Object.values(L.sources)) for (const s of list) { try { s.src.stop(); s.src.disconnect(); } catch { /* ended */ } }
    L.sources = {}; L.running = false; setRunning(false); setBeat(0); setEvents([]); evRef.current = []; setRec(null);
  };
  useEffect(() => () => { const L = live.current; window.clearInterval(L.timer); for (const list of Object.values(L.sources)) for (const s of list) { try { s.src.stop(); } catch { /* ended */ } } L.ctx?.close().catch(() => {}); }, []);


  const startRecording = () => {
    setTake(null); setMsg(""); setErr("");
    const from = live.current.running ? nextBoundary(nowBeat(), 4) : 0;
    setRec({ from, to: null });
  };
  const endRecording = (b = nowBeat()) => {
    setRec((r) => {
      if (!r || r.to != null) return r;
      const to = Math.max(r.from + 4, nextBoundary(b, 4));
      setTake({ from: r.from, to, events: evRef.current });
      return { ...r, to };
    });
  };
  const clips = take ? clipsBetween(take.events, take.from, take.to) : [];
  const bars = take ? Math.round((take.to - take.from) / 4) : 0;

  const place = async () => {
    if (!take || !clips.length || !daw) return;
    setPlacing(true); setErr(""); setMsg("");
    const L = live.current, spb = 60 / L.bpm;
    try {
      const trackOf = {};
      for (const c of clips) {
        const loop = loopOf(c.pad); const b = L.bufs[c.pad]?.buf; if (!loop || !b) continue;
        const frames = Math.max(1, Math.round((c.end - c.start) * spb * b.sampleRate));
        const chans = tileChannels(Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i)), frames);
        const out = new AudioBuffer({ length: frames, sampleRate: b.sampleRate, numberOfChannels: chans.length });
        chans.forEach((d, i) => out.copyToChannel(d, i));
        const from = Math.floor(c.start / 4) + 1, to = Math.ceil(c.end / 4);
        const name = `${loop.label} — bars ${from}${to > from ? `–${to}` : ""}.wav`;
        const id = await onPlace(daw.toWav(out, 24), name, (playhead || 0) + c.start * spb, trackOf[c.pad] || null);
        if (id) trackOf[c.pad] = id;
      }
      setMsg(`${clips.length} clip${clips.length === 1 ? "" : "s"} from your performance ${clips.length === 1 ? "is" : "are"} on the timeline from the playhead, one track a pad. Undo takes them off, one clip at a time.`);
      setTake(null); setRec(null);
    } catch (e) { setErr(e.message || "Couldn't put the performance on the timeline."); } finally { setPlacing(false); }
  };

  const pick = (p, id) => {
    if (running && padState(events, p, nowBeat()) !== "stopped") { setMsg("Stop that pad first, then change its loop."); return; }
    setAssign((a) => a.map((x, i) => (i === p ? id || null : x)));
  };
  const grouped = useMemo(() => {
    const m = new Map();
    for (const l of LOOPS) { if (!m.has(l.family)) m.set(l.family, []); m.get(l.family).push(l); }
    return [...m.entries()];
  }, []);
  const tempoLocked = running && Math.abs(bpm - live.current.bpm) > 0.01;

  return (
    <div className="neon-frame space-y-3 p-4" data-tour="daw-perform">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold">{launcher ? "Clip launcher" : "Performance"}</span>
        <label className="flex items-center gap-1">Launch on
          <select className="neon-input !w-auto !py-1 text-xs" data-nomemo="true" value={quant} onChange={(e) => setQuant(e.target.value)}>
            {QUANTS.map((q) => <option key={q.key} value={q.key}>{q.label}</option>)}</select></label>
        <span className="text-white/60">{KEYS[key]} {MODES[mode]?.label?.toLowerCase()}{sessionKey ? "" : " (key not set — set it above or use Detect key)"} · {bpm} BPM · {running ? barBeat(beat) : "stopped"}</span>
        <span className="text-white/50">· free · made on this device</span>
      </div>
      <p className="text-[11px] text-white/60">Press a pad and it starts on the {QUANTS.find((q) => q.key === quant).label.toLowerCase().replace("next ", "next ")} so it lands in time; press it again to stop it the same way. {launcher ? "Each column is a track and plays one clip at a time; a scene button launches its whole row together." : "A loop replaces the other loop of its family."} Key and tempo follow the session.</p>

      <div className={launcher ? "grid grid-cols-[auto_repeat(4,minmax(0,1fr))] gap-2" : "grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4"}>
        {Array.from({ length: SLOTS }, (_, p) => (launcher && p % COLS === 0 ? [<button key={`s${p}`} type="button" className="re-btn !w-auto self-stretch px-2 text-xs" disabled={!!working} onClick={() => tapScene(p / COLS)}
              aria-label={`Launch scene ${p / COLS + 1}`} title="Launch every pad in this row together, on the line chosen above. A pad already playing keeps playing.">▶ Scene {p / COLS + 1}</button>, p] : [null, p])).flatMap(([scene, p]) => [scene, (() => {
          const loop = loopOf(p);
          const locked = p >= usable;
          const st = loop ? padState(events, p, beat) : "stopped";
          const ready = !!loop && made[p] && usableLoop(loop) && !locked;
          return (
            <div key={p} className={`space-y-1 rounded-xl border p-2 ${locked ? "border-white/10 opacity-45" : STATE_STYLE[st]}`}>
              <button type="button" disabled={!ready || !!working} onClick={() => tap(p)}
                      aria-label={locked ? `Locked pad ${p + 1}` : loop ? `${st === "playing" || st === "queued" ? "Stop" : "Launch"} ${loop.label}` : `Empty pad ${p + 1}`}
                      className="block h-14 w-full rounded-lg bg-black/25 px-2 text-left text-xs font-semibold leading-tight disabled:opacity-60">
                <span className="line-clamp-2">{locked ? "More pads on a higher plan" : loop ? loop.label : "Empty"}</span>
                <span className="mt-0.5 block text-[10px] font-normal opacity-80">{locked ? "" : !loop ? "Pick a loop below" : !ready && !made[p] ? "making…" : STATE_WORD[st] || "tap to launch"}</span>
              </button>
              <select className="neon-input !w-full !py-1 text-[11px]" data-nomemo="true" disabled={locked} aria-label={`Loop for pad ${p + 1}`}
                      value={assign[p] || ""} onChange={(e) => pick(p, e.target.value)}>
                <option value="">— empty —</option>
                {ownClips.length > 0 && (
                  <optgroup label={`${OWN_FAMILY} (cut or padded to whole bars, never stretched)`}>
                    {ownClips.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </optgroup>
                )}
                {grouped.map(([f, ls]) => (
                  <optgroup key={f} label={f}>
                    {ls.map((l) => <option key={l.id} value={l.id} disabled={!ok.has(l.id)}>{l.label}{ok.has(l.id) ? "" : " — upgrade"}</option>)}
                  </optgroup>
                ))}
              </select>
              {launcher && loop && !locked && (
                <select className="neon-input !w-full !py-1 text-[11px]" data-nomemo="true" aria-label={`Follow action for pad ${p + 1}`} title="What this pad does by itself after it has played for a while. Pressing it while one is booked cancels it."
                        value={followValue(follow[p])} onChange={(e) => setFollow((f) => { const r = parseFollow(e.target.value); const n = { ...f }; if (r) n[p] = r; else delete n[p]; return n; })}>
                  <option value="">No follow action</option>
                  {FOLLOW_ACTIONS.map(([k, label]) => (
                    <optgroup key={k} label={label}>
                      {FOLLOW_BARS.map((b) => <option key={b} value={`${k}:${b}`}>{label} after {b} bar{b === 1 ? "" : "s"}</option>)}
                    </optgroup>
                  ))}
                </select>
              )}
            </div>
          );
        })()])}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button type="button" className="re-btn !w-auto px-3" onClick={stopEverything} disabled={!running}><Octagon size={12} /> Stop all</button>
        <button type="button" className="re-btn !w-auto px-3" onClick={reset} disabled={!running && !events.length}>Reset clock</button>
        {!rec
          ? <button type="button" className="re-btn !w-auto px-3" onClick={startRecording}><Circle size={12} className="text-mcz-ember" /> Record performance</button>
          : rec.to == null
            ? <button type="button" className="re-btn !w-auto px-3" onClick={() => endRecording()}><Circle size={12} className="fill-mcz-ember text-mcz-ember" /> Stop recording{running ? ` (from bar ${Math.round(rec.from / 4) + 1})` : " — starts with your first pad"}</button>
            : null}
        {take && (
          clips.length
            ? <button type="button" className="re-btn !w-auto px-3" disabled={placing || !!working} onClick={place}><Send size={12} /> {placing ? "Placing…" : `Put ${clips.length} clip${clips.length === 1 ? "" : "s"} on the timeline`}</button>
            : <span className="text-white/60">Nothing played in that stretch, so there is nothing to place.</span>
        )}
        {take && <span className="text-white/60">{bars} bar{bars === 1 ? "" : "s"} recorded · placed at the playhead, one track a pad, free</span>}
      </div>
      {!take && !rec && <p className="text-[11px] text-white/55">Recording keeps what you launch; nothing reaches the timeline until you press the place button, and each placed clip can be undone.</p>}
      {rec && rec.to == null && <p className="text-[11px] text-white/70">Recording from the next bar line. Pads already playing are in; press Stop recording when you are done and the performance is ready to place.</p>}
      {tempoLocked && <p className="text-[11px] text-amber-200">The session tempo changed to {bpm} BPM. The clock keeps {live.current.bpm} until you press Reset clock, then the pads are made again at the new tempo.</p>}
      {cap != null && (
        <p className="text-[11px] text-white/60">{usable} of {SLOTS} pads and the first {cap} loops of each family on {TIER_LABEL[lim?.tier] || "your tier"}.{" "}
          <button className="re-link" onClick={() => goToSpot("membershipz", "")}>Premium has 6; StatZ has all of them</button></p>
      )}
      {msg && <p role="status" className="text-xs text-emerald-300">{msg}</p>}
      {err && <p className="text-xs text-mcz-ember">{err}</p>}
    </div>
  );
}
