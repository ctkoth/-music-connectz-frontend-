// The clip launcher: Trump Toupee's Launcher (Bitwig), FormulaWon's Live Loops (GarageBand) and Witchcraft's Performance panel (Mixcraft).
// Twelve pads in three scenes, each holding a loop. A press books the loop for the NEXT bar (or beat) so it lands in time; press again to
// stop it the same way. With the song playing, the pads land on the song's bars.
//
// launcher.js is what a pad is (saved with the session), launch.js is what plays when, both pure and tested; this is the clock, the sound and
// the screen. The sound goes through the mixer of the track a column is put on (engine.js `openStrips`), so a pad sounds as it will once it
// is on the timeline. Nothing is uploaded and it is free.
import { useEffect, useMemo, useRef, useState } from "react";
import { Circle, Keyboard, Mic, Octagon, Piano, Send, SlidersHorizontal, Square } from "lucide-react";
import { allowedLoops, loopCatalogue } from "./loops.js";
import { keyOf, renderLoop } from "./loopRender.js";
import { KEYS, MODES } from "./chords.js";
import { BEATS_PER_BAR, FOLLOW_ACTIONS, FOLLOW_BARS, QUANTS, barBeat, clipsBetween, followUp, launchScene, nextBoundary, padState, parseFollow, playingAt, press, quantBeats, stopAll, tileChannels } from "./launch.js";
import { COLS, LOOP_BARS, NUDGE_MAX, PAD_KEYS, RECORD_BARS, ROWS, SCENE_KEYS, SLOTS, cutBars, fitOf, framesOf, fromKey, fromNote, isOwnSlot, keyName, loopOf as barsOf, recordPlan, roundAt, setSlot, slotFromRegion } from "./launcher.js";
import { sameWiring } from "./plugins.js";
import { stretchChannels } from "./tempoMatch.js";
import { beatAt, timeAtBeat } from "./tempoMap.js";
import { captureMic, deviceDelay } from "../micCapture.js";
import { mediaError, micWords, openPlainMic } from "../recorder.js";
import { loadLimits, TIER_LABEL } from "../limits.js";
import { planWords } from "../tierCount.js";
import { goToSpot } from "../goto.js";

const LOOPS = loopCatalogue();
const BY_ID = Object.fromEntries(LOOPS.map((l) => [l.id, l]));
const FAMILIES = [...LOOPS.reduce((m, l) => m.set(l.family, [...(m.get(l.family) || []), l]), new Map()).entries()];
const STATE_STYLE = {
  stopped: "border-white/15 bg-white/5 text-white/85",
  queued: "border-amber-300 bg-amber-300/15 text-amber-100",
  playing: "border-emerald-300 bg-emerald-300/20 text-emerald-50",
  stopping: "border-mcz-ember bg-mcz-ember/15 text-white",
  taking: "border-red-400 bg-red-500/20 text-white",
};
const LEVEL = 0.4;                                // the engine's loops are made near full scale, and four of them play at once
const HEAD = 1;                                   // seconds of a take played from what is already heard, while its last moments are still arriving
const small = "neon-input !w-auto !py-1 text-xs";
const plural = (n, what) => `${n} ${what}${n === 1 ? "" : "s"}`;

/** What the pads hold before anybody has changed one: a mix of families, so the first press already sounds like a band. */
function starters(ok) {
  const by = {};
  for (const l of LOOPS) if (ok.has(l.id)) (by[l.family] ||= []).push(l.id);
  const order = ["Drums", "Bass", "Chords", "Keys"], out = [];
  for (let row = 0; row < ROWS; row++) for (const f of order) out.push(by[f]?.[row] ? { loop: by[f][row], from: 0, bars: 0 } : null);
  return out;
}

const labelOf = (slot) => (isOwnSlot(slot) ? slot.name : BY_ID[slot?.loop]?.label) || "";

/** Everything about one pad: its sound, which bars go round, what it does next, and recording into it. */
function PadSetup({ index, slot, bpm, ok, clips, busy, launcher, takeBars, onTakeBars, onChange, onRecord, onClose }) {
  const fit = slot && fitOf(slot, bpm), loop = slot && barsOf(slot, bpm), own = isOwnSlot(slot);
  const set = (more) => onChange({ ...slot, ...more });
  const nudge = (by) => set({ nudge: Math.max(-NUDGE_MAX, Math.min(NUDGE_MAX, Math.round(((slot.nudge || 0) + by) * 1000) / 1000)) });
  const pick = (v) => {
    if (v === "own") return;
    if (!v) onChange(null);
    else if (v.startsWith("clip:")) onChange(clips.find((c) => `clip:${c.id}` === v)?.slot || slot);
    else onChange({ loop: v, from: 0, bars: 0, ...(slot?.follow ? { follow: slot.follow } : {}) });
  };
  return (
    <div className="space-y-2 rounded-xl border border-mcz-cyan/40 bg-black/30 p-3 text-xs" data-tour="daw-pad-setup">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-white">Pad {index + 1}{slot ? `: ${labelOf(slot)}` : ", empty"}</span>
        <button type="button" className="re-link ml-auto" onClick={onClose}>Done</button>
      </div>
      <label className="flex flex-wrap items-center gap-1">Plays
        <select className="neon-input !w-auto min-w-0 max-w-full flex-1 !py-1 text-xs" data-nomemo="true" disabled={busy} value={own ? "own" : slot?.loop || ""} onChange={(e) => pick(e.target.value)}>
          <option value="">nothing yet</option>
          {own && <option value="own">{slot.name}</option>}
          {clips.length > 0 && <optgroup label="From your tracks">{clips.map((c) => <option key={c.id} value={`clip:${c.id}`}>{c.slot.name}</option>)}</optgroup>}
          {FAMILIES.map(([f, ls]) => (
            <optgroup key={f} label={f}>{ls.map((l) => <option key={l.id} value={l.id} disabled={!ok.has(l.id)}>{l.label}{ok.has(l.id) ? "" : " (higher plan)"}</option>)}</optgroup>
          ))}
        </select></label>
      {slot && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="flex flex-wrap items-center gap-1">Goes round
            <select className={small} data-nomemo="true" aria-label="How many bars go round" disabled={busy} value={loop.bars} onChange={(e) => set({ bars: Number(e.target.value) })}>
              {Array.from({ length: fit.bars - loop.from }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{plural(n, "bar")}</option>)}</select>
            from
            <select className={small} data-nomemo="true" aria-label="The bar it goes round from" disabled={busy} value={loop.from} onChange={(e) => set({ from: Number(e.target.value), bars: 0 })}>
              {Array.from({ length: fit.bars }, (_, i) => <option key={i} value={i}>bar {i + 1}</option>)}</select></span>
          <label className="flex min-w-0 max-w-full items-center gap-1">Then
            <select className="neon-input !w-auto min-w-0 max-w-[14rem] !py-1 text-xs" data-nomemo="true" value={slot.follow || ""} onChange={(e) => { const { follow: _was, ...rest } = slot; onChange(e.target.value ? { ...rest, follow: e.target.value } : rest); }}>
              <option value="">keep going round</option>
              {FOLLOW_ACTIONS.map(([k, label]) => <optgroup key={k} label={label}>{FOLLOW_BARS.map((b) => <option key={b} value={`${k}:${b}`}>{label} after {plural(b, "bar")}</option>)}</optgroup>)}</select></label>
        </div>
      )}
      {own && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <label className="flex items-center gap-1"><input type="checkbox" disabled={busy} checked={slot.fit === "stretch"} onChange={(e) => { const { fit: _was, ...rest } = slot; onChange(e.target.checked ? { ...rest, fit: "stretch" } : rest); }} />
            Stretch it to the beat</label>
          <span className="flex items-center gap-1">Start
            <button type="button" className="re-btn !w-auto px-2" disabled={busy || (slot.nudge || 0) <= -NUDGE_MAX} aria-label="Start 10 milliseconds earlier" onClick={() => nudge(-0.01)}>◀</button>
            <span className="min-w-[4.5rem] text-center tabular-nums">{slot.nudge ? `${slot.nudge > 0 ? "+" : ""}${Math.round(slot.nudge * 1000)} ms` : "as it is"}</span>
            <button type="button" className="re-btn !w-auto px-2" disabled={busy || (slot.nudge || 0) >= NUDGE_MAX} aria-label="Start 10 milliseconds later" onClick={() => nudge(0.01)}>▶</button></span>
          <span className="w-full text-white/60">{slot.fit === "stretch"
            ? Math.abs(fit.ratio - 1) < 0.002 ? `It already fills ${plural(fit.bars, "bar")}, so nothing is stretched.` : fit.ratio === 1 ? "That is too far to stretch without it sounding like something else, so it is left as recorded." : `Played ${fit.ratio > 1 ? "slower" : "faster"} to fill ${plural(fit.bars, "bar")} exactly, at the pitch you recorded.`
            : `As recorded: cut to ${plural(fit.bars, "bar")}, or followed by silence where it is shorter.`}</span>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-2">
        <button type="button" className="re-btn !w-auto px-3" disabled={busy} onClick={onRecord}><Mic size={13} className="text-red-400" /> Record {slot ? "over it" : "into this pad"} · free</button>
        <label className="flex items-center gap-1">for
          <select className={small} data-nomemo="true" value={takeBars} onChange={(e) => onTakeBars(Number(e.target.value))}>{RECORD_BARS.map((b) => <option key={b} value={b}>{plural(b, "bar")}</option>)}</select></label>
        {slot && <button type="button" className="re-link ml-auto" disabled={busy} onClick={() => onChange(null)}>Empty this pad</button>}
        <p className="w-full text-white/60">It waits for the bar line, records, and goes straight round. Wear headphones, or it records the other pads too.{launcher ? " Whatever else is playing in this column stops where your take starts." : ""}</p>
      </div>
    </div>
  );
}

export default function PerformancePanel({ launcher = false, daw, session, bpm, playhead, busy: working, clips: regions = [], onLauncher, onTake, onPlace, onRunning, stopRef }) {
  const [lim, setLim] = useState(null);
  useEffect(() => { loadLimits().then(setLim).catch(() => {}); }, []);
  const cap = lim && "imagez_layers" in lim ? lim.imagez_layers : null, usable = cap == null ? SLOTS : Math.min(SLOTS, cap);
  const ok = useMemo(() => allowedLoops(cap), [cap]);
  const { key, mode } = keyOf(session.key);
  const clips = useMemo(() => regions.map(({ region, track }) => ({ id: region.id, slot: slotFromRegion(region, track.name) })), [regions]);

  const first = useMemo(() => ({ quant: "bar", cols: Array(COLS).fill(null), slots: starters(ok) }), [ok]);
  const board = session.launcher || first, boardRef = useRef(board);
  boardRef.current = board;
  /** Change the pads, as one Undo step. `sound` is a recording that comes with the change. */
  const change = (fn, sound) => onLauncher((cur) => fn(cur || first), sound);

  const [events, setEvents] = useState([]);
  const [beat, setBeat] = useState(0);
  const [running, setRunning] = useState(false);
  const [made, setMade] = useState({});            // pad -> true once its sound is ready
  const [setup, setSetup] = useState(null);        // the pad being set up
  const [takeBars, setTakeBars] = useState(4);
  const [taking, setTaking] = useState(null);      // the take going into a pad: { pad, start, end, saving }
  const [rec, setRec] = useState(null);            // the performance being recorded: { from, to|null }
  const [done, setDone] = useState(null);          // the finished performance { from, to, events, withSong }
  const [click, setClick] = useState(false);
  const [keysOn, setKeysOn] = useState(false);
  const [midi, setMidi] = useState(null);          // { names } once a controller is being listened to
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [placing, setPlacing] = useState(false);

  const live = useRef({ ctx: null, running: false, t0: 0, spb: 60 / bpm, bpm, sounds: {}, bufs: {}, raw: new Map(), cols: null, into: null, wired: null, timer: 0, clicked: 0, take: null, joins: {} });
  const evRef = useRef(events), sessionRef = useRef(session), clickRef = useRef(click), stateRef = useRef({});
  sessionRef.current = session; clickRef.current = click;

  // While the clock runs, pads are made at ITS tempo, so what is heard and what is put on the timeline agree.
  const tempo = running ? live.current.bpm : bpm;
  const playable = (slot, p) => !!slot && p < usable && (isOwnSlot(slot) || ok.has(slot.loop));
  /** A pad gives way to the others in its group: its column in the launcher, its kind of loop in the Performance panel (your own clips play together there). */
  const group = (p) => (launcher ? p % COLS : isOwnSlot(boardRef.current.slots[p]) ? null : BY_ID[boardRef.current.slots[p]?.loop]?.family ?? null);

  // ---- Making each pad's sound ---------------------------------------------------------------------------------------
  const soundKey = (slot) => JSON.stringify([slot.loop || slot.src, slot.in, slot.out, slot.nudge, slot.fit, slot.bpm, slot.from, slot.bars, tempo, isOwnSlot(slot) ? "" : `${key}${mode}`]);
  const makeSound = async (slot) => {
    const region = barsOf(slot, tempo);
    if (!isOwnSlot(slot)) {
      const raw = live.current.raw, id = `${slot.loop}|${tempo}|${key}|${mode}`;
      if (!raw.has(id)) { if (raw.size > 23) raw.delete(raw.keys().next().value); raw.set(id, await renderLoop(BY_ID[slot.loop], { bpm: tempo, sessionKey: session.key, bars: LOOP_BARS, rate: daw.context().sampleRate })); }
      return pack(raw.get(id), tempo, region, LEVEL);
    }
    const src = daw.buffer(slot.src);
    if (!src) throw new Error(`"${slot.name}" isn't loaded. Open the session again, or record it again.`);
    const rate = src.sampleRate, f = framesOf(slot, rate, tempo, src.length), whole = Array.from({ length: src.numberOfChannels }, (_, c) => src.getChannelData(c));
    const cut = f.ratio === 1 ? whole.map((c) => c.subarray(f.start, f.start + f.take)) : stretchChannels(whole, rate, f.start / rate, (f.start + f.take) / rate, f.ratio);
    const lead = Math.round(f.lead * f.ratio);
    return pack({ sampleRate: rate, channels: cut.map((c) => { const out = new Float32Array(f.total); out.set(c.subarray(0, Math.max(0, f.total - lead)), lead); return out; }) }, tempo, region);
  };
  useEffect(() => {
    let gone = false;
    (async () => {
      for (let p = 0; p < SLOTS; p++) {
        const slot = board.slots[p], L = live.current;
        if (!playable(slot, p)) continue;
        const k = soundKey(slot);
        if (L.bufs[p]?.k === k) continue;
        setMade((m) => ({ ...m, [p]: false }));
        try {
          const buf = await makeSound(slot);
          if (gone) return;
          L.bufs[p] = { k, buf };
          setMade((m) => ({ ...m, [p]: true }));
        } catch (e) { if (!gone) setErr(e.message || "Couldn't make that loop."); }
      }
    })();
    return () => { gone = true; };
  }, [board.slots, tempo, key, mode, usable, ok]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- The clock and the sound ---------------------------------------------------------------------------------------
  const beatNow = () => { const L = live.current; return L.running ? Math.max(0, (L.ctx.currentTime - L.t0) / L.spb) : 0; };
  const book = (fn) => { const next = fn(evRef.current); if (next !== evRef.current) { evRef.current = next; setEvents(next); } playBooked(); };

  /** Hand the audio clock whatever is booked: each start once, at its own moment, and each stop. A booking that is taken back is taken back there too. */
  const playBooked = () => {
    const L = live.current;
    if (!L.running) return;
    const now = L.ctx.currentTime;
    for (let p = 0; p < SLOTS; p++) {
      const mine = evRef.current.filter((e) => e.pad === p).sort((a, b) => a.at - b.at), have = (L.sounds[p] ||= []);
      for (const s of have.slice()) if (!mine.some((e) => e.on && Math.abs(e.at - s.at) < 1e-6) && L.t0 + s.at * L.spb > now) { quiet(s); have.splice(have.indexOf(s), 1); }
      mine.forEach((e, i) => {
        if (!e.on || have.some((s) => Math.abs(s.at - e.at) < 1e-6)) return;
        const off = mine.slice(i + 1).find((x) => !x.on);
        if (off && L.t0 + off.at * L.spb <= now) return;                                   // over before it could be heard
        const buf = L.bufs[p]?.buf;
        if (!buf) return;
        const src = L.ctx.createBufferSource(), g = L.ctx.createGain(), due = L.t0 + e.at * L.spb;
        src.buffer = buf; src.loop = true;
        src.connect(g); g.connect(L.cols[p % COLS]);
        // Late, or taking over from the head of a take: it joins where the loop has got to, not at its top.
        const join = L.joins[p]?.at === e.at ? L.joins[p] : null, when = join ? join.when : Math.max(now, due);
        src.start(when, join ? join.offset : (when - due) % buf.duration);
        have.push({ src, g, at: e.at, off: null });
      });
      for (const s of have) {
        const off = mine.find((e) => !e.on && e.at > s.at)?.at ?? null;
        if (off === s.off) continue;
        s.off = off;
        s.g.gain.cancelScheduledValues(now);
        if (off === null) { s.g.gain.setValueAtTime(1, now); s.src.stop(now + 1e6); continue; }
        const end = Math.max(now + 0.006, L.t0 + off * L.spb);
        s.g.gain.setValueAtTime(1, Math.max(now, end - 0.005)); s.g.gain.linearRampToValueAtTime(0, end);
        s.src.stop(end + 0.01);
      }
    }
  };
  const quiet = (s) => { try { s.src.stop(); } catch { /* never started */ } s.src.disconnect(); s.g?.disconnect(); };

  /** Each column into the mixer of the track it is put on. */
  const patch = () => { const L = live.current; L.cols?.forEach((g, c) => { g.disconnect(); g.connect(L.into(boardRef.current.cols[c])); }); };
  const wire = async () => {
    const L = live.current, s = sessionRef.current;
    L.wired = s;
    const into = await daw.openStrips(s);
    L.ctx = daw.context(); L.into = into;
    L.cols ||= Array.from({ length: COLS }, () => L.ctx.createGain());
    patch();
  };
  const cols = board.cols.join("|");
  useEffect(() => {
    const L = live.current;
    if (!L.running || !L.into) return;
    if (!sameWiring(L.wired, session)) wire().catch((e) => setErr(e.message)); else patch();
  }, [session, cols]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = async () => {
    const L = live.current;
    if (L.running) return L;
    await wire();
    if (L.running) return L;
    const at = daw.isPlaying() ? daw.position() : null, now = L.ctx.currentTime;
    L.spb = 60 / bpm; L.bpm = bpm; L.withSong = at !== null;
    // With the song playing, bar one of the pads is bar one of the song.
    L.t0 = at === null ? now + 0.08 : now - beatAt(sessionRef.current, at) * L.spb;
    L.clicked = Math.floor((now - L.t0) / L.spb);
    L.running = true; setRunning(true);
    L.timer = window.setInterval(() => stateRef.current.tick(), 60);
    return L;
  };
  stateRef.current.tick = () => {
    const L = live.current, now = L.ctx.currentTime, nb = beatNow();
    setBeat(nb);
    // The pads as they are now, whatever this closure was made with: what follows what, and whether there is anything there to play.
    const slots = boardRef.current.slots, rules = Object.fromEntries(slots.map((x, p) => [p, parseFollow(x?.follow)]).filter(([, r]) => r));
    const next = followUp(evRef.current, nb, rules, { cols: COLS, count: SLOTS, has: (p) => playable(slots[p], p) && !!L.bufs[p] && L.take?.pad !== p });
    if (next !== evRef.current) book(() => next);
    if (clickRef.current || L.take) {
      for (let b = Math.max(L.clicked + 1, Math.ceil(nb)); L.t0 + b * L.spb < now + 0.25; b++) { L.clicked = b; tock(L, b); }
    } else L.clicked = Math.floor(nb);
    if (L.take) goOnTaking(now);
  };
  const tock = (L, b) => {
    const at = Math.max(L.ctx.currentTime, L.t0 + b * L.spb), o = L.ctx.createOscillator(), g = L.ctx.createGain();
    o.frequency.value = b % BEATS_PER_BAR ? 1000 : 1600;
    g.gain.setValueAtTime(0.25, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
    o.connect(g); g.connect(L.ctx.destination); o.start(at); o.stop(at + 0.06);
  };

  const run = async (fn) => { setErr(""); setMsg(""); try { await start(); book((ev) => fn(ev, beatNow(), quantBeats(boardRef.current.quant))); } catch (e) { setErr(e.message || "This browser couldn't start the sound."); } };
  const ready = (p) => playable(boardRef.current.slots[p], p) && !!live.current.bufs[p] && live.current.take?.pad !== p;
  const tap = (p) => {
    if (taking?.pad === p || p >= usable) return undefined;
    if (!boardRef.current.slots[p]) { setSetup(p); return undefined; }
    if (!ready(p)) return undefined;
    return run((ev, b, q) => press(ev, p, b, q, group));
  };
  const tapScene = (row) => {
    const pads = Array.from({ length: COLS }, (_, c) => row * COLS + c).filter(ready);
    if (!pads.length) { setMsg("That scene has nothing in it yet."); return undefined; }
    return run((ev, b, q) => launchScene(ev, pads, b, q, group));
  };
  const stopEverything = () => { dropTake(); const b = beatNow(); book((ev) => stopAll(ev, b, quantBeats(boardRef.current.quant))); if (rec && rec.to === null) endPerformance(b); };
  const reset = () => {
    const L = live.current;
    dropTake();
    window.clearInterval(L.timer);
    Object.values(L.sounds).flat().forEach(quiet);
    L.sounds = {}; L.joins = {}; L.running = false; L.into = null;
    L.cols?.forEach((g) => g.disconnect());
    daw.closeStrips();
    evRef.current = []; setEvents([]); setRunning(false); setBeat(0); setRec(null);
  };
  stateRef.current.reset = reset;
  if (stopRef) stopRef.current = reset;
  useEffect(() => () => stateRef.current.reset(), []);
  useEffect(() => { onRunning?.(running); }, [running]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- A take into a pad -------------------------------------------------------------------------------------------
  const dropTake = () => { const L = live.current, r = L.take; L.take = null; setTaking(null); if (r) { r.mic.stop(); r.stream.getTracks().forEach((t) => t.stop()); } };
  const record = async (p) => {
    setErr(""); setMsg("");
    let stream = null;
    try { stream = await openPlainMic(); } catch (e) { setErr(micWords(mediaError(e).why).replace("press Start again", "press Record again")); return; }
    try {
      const was = live.current.running, L = await start(), mic = await captureMic(L.ctx, stream), plan = recordPlan(was || L.withSong ? beatNow() : null, takeBars), delay = deviceDelay(L.ctx, mic);
      mic.begin(L.t0 + plan.start * L.spb + delay.secs);
      L.take = { pad: p, ...plan, mic, stream, lag: delay.secs, headed: false };
      setTaking({ pad: p, ...plan, delay }); setSetup(null);
      // Whatever the new clip would replace stops where it starts.
      book((ev) => {
        const kept = ev.filter((e) => e.pad !== p || e.at <= beatNow());
        return [...kept, ...[...new Set(kept.map((e) => e.pad))].filter((o) => (o === p || (group(p) !== null && group(o) === group(p))) && playingAt(kept, o, plan.start - 1e-6)).map((o) => ({ pad: o, at: plan.start, on: false }))];
      });
    } catch (e) { stream.getTracks().forEach((t) => t.stop()); dropTake(); setErr(e.message || "The take couldn't start."); }
  };
  const goOnTaking = (now) => {
    const L = live.current, r = L.take, rate = L.ctx.sampleRate, over = L.t0 + r.end * L.spb, frames = Math.round((r.end - r.start) * L.spb * rate);
    if (!r.headed && now > over - 0.15) {
      // The last moments of a take arrive after it is over. Its first ones are long since here, so those play on the line and the whole loop joins them.
      const head = Math.min(Math.round(HEAD * rate), frames >> 1), got = r.mic.soFar();
      r.headed = true; r.from = Math.round(Math.max(over, now) * rate); r.head = got.length >= head ? head : 0;
      if (r.head) {
        const buf = L.ctx.createBuffer(1, head, rate), x = got.slice(0, head), src = L.ctx.createBufferSource();
        for (let i = 0; i < 0.002 * rate; i++) x[i] *= i / (0.002 * rate);
        buf.copyToChannel(x, 0); src.buffer = buf; src.connect(L.cols[r.pad % COLS]); src.start(r.from / rate);
      }
    }
    if (now > over + r.lag + 0.06) keepTake(r, frames, rate);
  };
  const keepTake = async (r, frames, rate) => {
    const L = live.current, heard = r.mic.stop(), x = new Float32Array(frames), bars = (r.end - r.start) / BEATS_PER_BAR;
    L.take = null;
    r.stream.getTracks().forEach((t) => t.stop());
    x.set(heard.subarray(0, frames));
    if (!x.some((v) => v > 0.002 || v < -0.002)) { setTaking(null); setErr("Nothing was heard, so nothing was kept. Check which microphone is in use."); return; }
    const buf = pack({ sampleRate: rate, channels: [x] }, L.bpm, { from: 0, bars });
    L.bufs[r.pad] = { k: "take", buf };
    L.joins[r.pad] = { at: r.end, when: (r.from + r.head) / rate, offset: r.head / rate };
    setTaking({ pad: r.pad, start: r.start, end: r.end, saving: true }); setMade((m) => ({ ...m, [r.pad]: true }));
    book((ev) => [...ev, { pad: r.pad, at: r.end, on: true }]);
    try {
      const name = `Take, ${plural(bars, "bar")} at ${Math.round(L.bpm)}`, meta = await onTake(daw.toWav(buf, 24), `${name}.wav`);
      change((b) => setSlot(b, r.pad, { src: meta.id, in: 0, out: meta.duration, name, from: 0, bars: 0, bpm: L.bpm }), meta);
    } catch (e) { setErr(e.message || "That take couldn't be kept."); } finally { setTaking(null); }
  };

  // ---- A performance, and putting it on the timeline -------------------------------------------------------------------
  const startPerformance = () => { setDone(null); setMsg(""); setErr(""); setRec({ from: running ? nextBoundary(beatNow(), BEATS_PER_BAR) : null, to: null }); };
  const endPerformance = (b = beatNow()) => {
    if (!rec || rec.to !== null) return;
    // Started before the clock was: it begins with the first pad.
    const from = rec.from ?? nextBoundary(Math.max(0, Math.min(...evRef.current.map((e) => e.at), b) - BEATS_PER_BAR + 1e-6), BEATS_PER_BAR);
    const to = Math.max(from + BEATS_PER_BAR, nextBoundary(b, BEATS_PER_BAR));
    setDone({ from, to, events: evRef.current, withSong: live.current.withSong });
    setRec(null);
  };
  const played = done ? clipsBetween(done.events, done.from, done.to) : [];
  const place = async () => {
    setPlacing(true); setErr(""); setMsg("");
    const L = live.current, spb = 60 / L.bpm, on = {}, where = (b) => (done.withSong ? timeAtBeat(session, done.from + b) : (playhead || 0) + b * spb);
    try {
      for (const c of played) {
        const b = L.bufs[c.pad]?.buf, slot = board.slots[c.pad];
        if (!b || !slot) continue;
        const frames = Math.max(1, Math.round((c.end - c.start) * spb * b.sampleRate)), chans = tileChannels(Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i)), frames);
        const out = new AudioBuffer({ length: frames, sampleRate: b.sampleRate, numberOfChannels: chans.length });
        chans.forEach((d, i) => out.copyToChannel(d, i));
        // Back on the track it played through; otherwise one new track a column in the launcher, or a pad in the Performance panel.
        const col = c.pad % COLS, lane = board.cols[col] ? `t${board.cols[col]}` : launcher ? `c${col}` : `p${c.pad}`, a = Math.floor(c.start / BEATS_PER_BAR) + 1, z = Math.ceil(c.end / BEATS_PER_BAR);
        const id = await onPlace(daw.toWav(out, 24), `${labelOf(slot)}, bars ${a}${z > a ? ` to ${z}` : ""}.wav`, where(c.start), on[lane] || board.cols[col] || null);
        if (id) on[lane] = id;
      }
      setMsg(`${plural(played.length, "clip")} from your performance ${played.length === 1 ? "is" : "are"} on the timeline ${done.withSong ? "where you played them" : "from the playhead"}. Undo takes them off, one clip at a time.`);
      setDone(null);
    } catch (e) { setErr(e.message || "Couldn't put the performance on the timeline."); } finally { setPlacing(false); }
  };

  // ---- Keys and pad controllers -----------------------------------------------------------------------------------------
  stateRef.current.play = (hit) => { if (hit?.pad !== undefined) tap(hit.pad); else if (hit) tapScene(hit.scene); };
  useEffect(() => {
    if (!keysOn) return undefined;
    // In the capture phase, so a pad's key is a pad's key and not the DAW's shortcut of the same name.
    const down = (e) => {
      const hit = fromKey(e.code);
      if (!hit || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input, select, textarea")) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) stateRef.current.play(hit);
    };
    window.addEventListener("keydown", down, true);
    return () => window.removeEventListener("keydown", down, true);
  }, [keysOn]);
  const access = useRef(null);
  const listenMidi = async () => {
    if (midi) { access.current?.inputs.forEach((i) => { i.onmidimessage = null; }); access.current = null; setMidi(null); return; }
    setErr("");
    if (!navigator.requestMIDIAccess) { setErr("This browser can't read MIDI controllers. Chrome and Edge can."); return; }
    try {
      const a = await navigator.requestMIDIAccess(), hook = () => {
        a.inputs.forEach((i) => { i.onmidimessage = (m) => { if ((m.data[0] & 0xf0) === 0x90 && m.data[2] > 0) stateRef.current.play(fromNote(m.data[1])); }; });
        setMidi({ names: [...a.inputs.values()].map((i) => i.name).filter(Boolean) });
      };
      access.current = a; a.onstatechange = hook; hook();
    } catch { setErr("The browser wouldn't let this page read MIDI controllers. Allow it from the icon beside the address."); }
  };
  useEffect(() => () => access.current?.inputs.forEach((i) => { i.onmidimessage = null; }), []);

  const drift = running && Math.abs(bpm - live.current.bpm) > 0.01, more = planWords(lim, "imagez_layers"), locked = !!working || !!taking;
  const quant = QUANTS.find((q) => q.key === board.quant) || QUANTS[0];
  const stateWord = { queued: `starts on the ${quant.key === "bar" ? "bar" : "beat"}`, playing: "", stopping: "stopping" };

  return (
    <div className="neon-frame space-y-3 p-4" data-tour="daw-perform">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
        <span className="text-sm font-semibold">{launcher ? "Clip launcher" : "Performance"}</span>
        <label className="flex items-center gap-1">Launch on
          <select className={small} data-nomemo="true" value={board.quant} onChange={(e) => change((b) => ({ ...b, quant: e.target.value }))}>{QUANTS.map((q) => <option key={q.key} value={q.key}>{q.label.toLowerCase()}</option>)}</select></label>
        <label className="flex items-center gap-1"><input type="checkbox" checked={click} onChange={(e) => setClick(e.target.checked)} /> Click</label>
        <button type="button" aria-pressed={keysOn} className={`re-btn !w-auto px-2 ${keysOn ? "!border-mcz-cyan" : ""}`} onClick={() => setKeysOn((v) => !v)}><Keyboard size={13} /> Keys {keysOn ? "on" : "off"}</button>
        <button type="button" aria-pressed={!!midi} className={`re-btn !w-auto px-2 ${midi ? "!border-mcz-cyan" : ""}`} onClick={listenMidi}><Piano size={13} /> MIDI {midi ? "on" : "off"}</button>
        <span className="tabular-nums text-white/70">{running ? barBeat(beat) : "stopped"} · {tempo} BPM · {KEYS[key]} {MODES[mode]?.label?.toLowerCase()}{session.key ? "" : " (no key set)"}</span>
      </div>
      <p className="text-xs text-white/60">Tap a pad and it starts on the {quant.label.toLowerCase()}, in time; tap again to stop it the same way. {launcher ? "Each column plays one clip at a time, and ▶ starts a whole row." : "A loop takes over from the same kind of loop, and ▶ starts a whole row."} {daw?.isPlaying?.() || live.current.withSong ? "The pads are on the song's bars." : "Play the song first and the pads land on its bars."} Free, on this device.</p>
      {keysOn && <p className="text-xs text-white/60">Pads are {[0, 1, 2].map((r) => PAD_KEYS.slice(r * COLS, r * COLS + COLS).map(keyName).join(" ")).join(", then ")}. Rows are {SCENE_KEYS.map(keyName).join(" ")}.</p>}
      {midi && <p className="text-xs text-white/60">{midi.names.length ? `Listening to ${midi.names.join(", ")}. The pads are notes 36 to 47, the rows 48 to 50.` : "No controller is plugged in. Plug one in and it is picked up by itself."}</p>}

      <div className="grid grid-cols-[2.25rem_repeat(4,minmax(0,1fr))] gap-1.5 sm:gap-2">
        <span />
        {board.cols.map((id, c) => (
          <select key={c} className="neon-input !w-full min-w-0 !px-1.5 !py-1 text-[11px]" data-nomemo="true" aria-label={`Column ${c + 1} plays through`} title="The track whose effects, fader and pan this column plays through. Out is straight to the master." value={id || ""}
                  onChange={(e) => change((b) => ({ ...b, cols: b.cols.map((x, k) => (k === c ? e.target.value || null : x)) }))}>
            <option value="">Out</option>{session.tracks.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        ))}
        {Array.from({ length: SLOTS }, (_, p) => {
          const slot = board.slots[p], shut = p >= usable, here = taking?.pad === p, was = shut || (!slot && !here) ? "stopped" : padState(events, p, beat), on = was === "playing" || was === "stopping";
          // What comes next can be booked bars ahead; until its last bar the pad is simply playing.
          const left = was === "stopping" ? Math.ceil((events.find((e) => e.pad === p && !e.on && e.at > beat).at - beat) / BEATS_PER_BAR) : 0, st = left > 1 ? "playing" : was;
          const since = on ? events.filter((e) => e.pad === p && e.on && e.at <= beat + 1e-9).at(-1)?.at : null, bars = slot ? barsOf(slot, tempo).bars : here ? (taking.end - taking.start) / BEATS_PER_BAR : 1;
          const wait = here && !taking.saving && beat < taking.start, word = shut ? "🔒" : here && !taking.saving ? (wait ? `in ${Math.ceil(taking.start - beat)}` : `bar ${Math.min(bars, Math.floor((beat - taking.start) / BEATS_PER_BAR) + 1)} of ${bars}`) : !slot && !here ? "empty" : !made[p] ? "making…" : left > 1 ? `${left} bars left` : on || st === "queued" ? stateWord[st] : plural(bars, "bar");
          const name = shut ? "" : here ? (wait ? "Get ready" : taking.saving ? "Your take" : "Recording") : slot ? labelOf(slot) : "";
          return [
            p % COLS === 0 && <button key={`s${p}`} type="button" className="re-btn !w-full !px-0 self-stretch text-xs" disabled={!!working} onClick={() => tapScene(p / COLS)} aria-label={`Start row ${p / COLS + 1}`}>▶<span className="hidden sm:inline">{p / COLS + 1}</span></button>,
            <div key={p} className={`relative min-w-0 overflow-hidden rounded-xl border ${shut ? "border-white/10 opacity-45" : STATE_STYLE[here && !taking.saving ? "taking" : st]} ${setup === p ? "ring-2 ring-mcz-cyan" : ""}`}>
              <button type="button" className="flex h-20 w-full flex-col items-start gap-0.5 px-1.5 pt-1.5 text-left text-[11px] leading-tight sm:px-2 sm:pt-2 sm:text-xs" disabled={shut || !!working} onClick={() => tap(p)}
                      aria-label={shut ? `Pad ${p + 1}, on a higher plan` : here ? `Pad ${p + 1}, recording` : slot ? `${on || st === "queued" ? "Stop" : "Start"} pad ${p + 1}, ${labelOf(slot)}` : `Set up pad ${p + 1}, empty`}>
                <span className="line-clamp-2 break-words font-semibold">{name || (shut ? "" : "+")}</span>
                <span className="max-w-full truncate text-[10px] opacity-80 sm:text-[11px]">{word}</span>
              </button>
              {!shut && <button type="button" className="absolute bottom-0.5 right-0.5 rounded-md p-1.5 text-white/70 hover:bg-white/10 hover:text-white" aria-label={`Set up pad ${p + 1}`} aria-expanded={setup === p} onClick={() => setSetup(setup === p ? null : p)}><SlidersHorizontal size={13} /></button>}
              {(on || (here && !wait)) && <span className={`absolute bottom-0 left-0 h-1 ${here && !taking.saving ? "bg-red-400" : "bg-emerald-300"}`} style={{ width: `${100 * roundAt(beat, here && !taking.saving ? taking.start : since ?? 0, bars)}%` }} />}
            </div>,
          ];
        })}
      </div>

      {setup !== null && setup < usable && (
        <PadSetup key={setup} index={setup} slot={board.slots[setup]} bpm={tempo} ok={ok} clips={clips} launcher={launcher} takeBars={takeBars} onTakeBars={setTakeBars} busy={locked || padState(events, setup, beat) !== "stopped"}
          onChange={(slot) => change((b) => setSlot(b, setup, slot))} onRecord={() => record(setup)} onClose={() => setSetup(null)} />
      )}
      {setup !== null && padState(events, setup, beat) !== "stopped" && <p className="text-xs text-white/60">Stop that pad to change it.</p>}
      {taking && !taking.saving && <p role="status" className="flex flex-wrap items-center gap-2 text-xs text-white/80">
        {beat < taking.start ? `Recording into pad ${taking.pad + 1} in ${plural(Math.ceil(taking.start - beat), "beat")}.` : `Recording into pad ${taking.pad + 1}.`} {taking.delay.measured ? "Your device's measured delay" : "Your device's delay, as the browser reports it,"} is taken off.
        <button type="button" className="re-btn !w-auto px-3" onClick={() => { dropTake(); }}><Square size={11} /> Cancel the take</button></p>}

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button type="button" className="re-btn !w-auto px-3" onClick={stopEverything} disabled={!running}><Octagon size={12} /> Stop all</button>
        <button type="button" className="re-btn !w-auto px-3" onClick={reset} disabled={!running}>Reset</button>
        {rec
          ? <button type="button" className="re-btn !w-auto px-3" onClick={() => endPerformance()} disabled={!running}><Circle size={12} className="fill-red-500 text-red-500" /> Stop recording</button>
          : <button type="button" className="re-btn !w-auto px-3" onClick={startPerformance}><Circle size={12} className="text-red-400" /> Record what I play</button>}
        {done && (played.length
          ? <button type="button" className="re-btn !w-auto px-3" disabled={placing || !!working} onClick={place}><Send size={12} /> {placing ? "Placing…" : `Put ${plural(played.length, "clip")} on the timeline`}</button>
          : <span className="text-white/60">Nothing played in that stretch.</span>)}
      </div>
      {rec && <p className="text-xs text-white/70">{rec.from === null ? "It starts with your first pad." : `From bar ${Math.round(rec.from / BEATS_PER_BAR) + 1}, with what is already playing.`} Nothing reaches the timeline until you put it there.</p>}
      {drift && <p className="text-xs text-amber-200">The session is at {bpm} BPM now. The pads stay at {live.current.bpm} until you press Reset.</p>}
      {session.meter !== 4 && <p className="text-xs text-amber-200">The pads count bars of four beats; this session has {session.meter}.</p>}
      {cap != null && usable < SLOTS && <p className="text-xs text-white/60">{usable} of {SLOTS} pads on {TIER_LABEL[lim?.tier] || "your plan"}. {more && <button type="button" className="re-link" onClick={() => goToSpot("membershipz", "membershipz-plans")}>{more}</button>}</p>}
      {msg && <p role="status" className="text-xs text-emerald-300">{msg}</p>}
      {err && <p role="alert" className="text-xs text-mcz-ember">{err}</p>}
    </div>
  );
}

/** `region` of a sound as a buffer that goes round exactly. */
function pack(sound, bpm, region, level = 1) {
  const channels = sound.channels || Array.from({ length: sound.numberOfChannels }, (_, c) => sound.getChannelData(c)), out = cutBars(channels, sound.sampleRate, bpm, region);
  const buf = new AudioBuffer({ length: out[0].length, sampleRate: sound.sampleRate, numberOfChannels: out.length });
  out.forEach((c, i) => buf.copyToChannel(level === 1 ? c : c.map((v) => v * level), i));
  return buf;
}
