// Ride the beat: rap over a beat and see where every syllable landed against it. Everything is on the device; rapFlow.js does the
// measuring and rapBeats.js holds the beats and the words, and this only plays, records, draws and says it.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Mic, Play, Square, Upload } from "lucide-react";
import { api } from "../api.js";
import { renderBars } from "../daw/rack.js";
import { encodeWav } from "../mastering/wav.js";
import { captureMic, DELAY_KEY } from "../micCapture.js";
import { holdScreen, mediaError, micWords, openPlainMic } from "../recorder.js";
import { handOff, onHandoff } from "../handoff.js";
import { goToSpot } from "../goto.js";
import { IN_SHELL, shellHas } from "../standalone.js";
import {
  CUTS, TICK_HZ, againstLast, beatLeaked, breathLine, busyLine, chanceLine, cutLine, flowLine, gapsIn, judgeFlow, longestStretch, mixTake, pocketLine, syllablesIn, tickDelay, voiceLoudness,
} from "../rapFlow.js";
import { BARS, MAX_BPM, MIN_BPM, RAP_BEATS, atRate, beatBars, beatOf, fitBeat, freestyleWords, lyricLines, openingBpm, patternsFor } from "../rapBeats.js";

const FILE_MAX = 100 * 1024 * 1024, FILE_SECONDS = 180;
const LAST_KEY = "mcz_ridethebeat", LYRICS_KEY = "mcz_rap_lyrics", PAD_KEY = "mcz_rhyme_pad";
const TEST_TICKS = [0.1, 0.65, 1.25, 1.8, 2.45, 3, 3.65, 4.2];
const read = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage is blocked: it is simply not remembered */ } };
const readLast = (k) => { try { return (JSON.parse(read(LAST_KEY, "")) || {})[k] || null; } catch { return null; } };
const keepLast = (k, v) => {
  let all = {};
  try { all = JSON.parse(read(LAST_KEY, "")) || {}; } catch { /* nothing kept yet */ }
  write(LAST_KEY, JSON.stringify(Object.fromEntries(Object.entries({ ...all, [k]: v }).sort((a, b) => b[1].at - a[1].at).slice(0, 30))));
};
const breath = () => new Promise((ok) => setTimeout(ok, 30));

/** A short wooden tick, the same pitch the microphone is searched for. */
function addTick(out, rate, t, level) {
  const at = Math.round(t * rate), n = Math.round(rate * 0.014);
  for (let i = 0; i < n && at + i < out.length; i++) out[at + i] += level * Math.sin((2 * Math.PI * TICK_HZ * i) / rate) * (1 - i / n);
}
const bufferOf = (ctx, left, right) => { const b = ctx.createBuffer(2, left.length, ctx.sampleRate); b.copyToChannel(left, 0); b.copyToChannel(right, 1); return b; };

/** A built-in beat, its loudest moment at -2 dB: every drum landing at once is over full scale, and would reach a mix already clipped. */
async function madeBeat(beat, bars, bpm, rate) {
  const b = await renderBars(patternsFor(beat, bars), { bpm, swing: beat.swing, rate }), sides = [b.getChannelData(0), b.getChannelData(1)];
  const top = sides.reduce((m, d) => d.reduce((a, v) => Math.max(a, Math.abs(v)), m), 0);
  if (top > 0.794) for (const d of sides) for (let i = 0; i < d.length; i++) d[i] *= 0.794 / top;
  return { left: sides[0], right: sides[1] };
}

/** Every bar as a row: a dot where each syllable fell, solid in the pocket and hollow outside it. */
function FlowMap({ r, lines }) {
  return (
    <div className="space-y-1" role="list" aria-label="Where every syllable landed, a row for each bar">
      <div className="ml-7 flex text-[10px] text-white/50" aria-hidden="true">{[1, 2, 3, 4].map((n) => <span key={n} className="flex-1">{n}</span>)}</div>
      {r.bars.map((b, i) => {
        const words = `Bar ${i + 1}: ${b.n ? `${b.inPocket} of ${b.n} in the pocket${b.cut === 4 ? "" : `, ${CUTS[b.cut]}`}` : "nothing heard"}`;
        return (
          <div key={i} role="listitem" aria-label={words} title={words}>
            <div className="flex items-center gap-1.5">
              <span className="w-5 shrink-0 text-right text-[11px] tabular-nums text-white/60">{i + 1}</span>
              <div className="relative h-6 min-w-0 flex-1 overflow-hidden rounded bg-white/[0.05]">
                {Array.from({ length: 16 }, (_, k) => <span key={k} className="absolute inset-y-0 w-px" style={{ left: `${(k / 16) * 100}%`, background: k % 4 ? "#ffffff14" : "#ffffff40" }} />)}
                {b.syllables.map((s, k) => (
                  <span key={k} className={`absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${s.in ? "border-emerald-300 bg-emerald-300" : "border-mcz-ember"}`}
                    style={{ left: `clamp(5px, ${(s.beat / 4) * 100}%, calc(100% - 5px))` }} />
                ))}
              </div>
              <span className="w-9 shrink-0 text-[11px] tabular-nums text-white/60">{b.n ? `${b.inPocket}/${b.n}` : "–"}</span>
            </div>
            {(lines[i] || b.cut !== 4) && <p className="ml-7 truncate text-[11px] text-white/55">{b.cut !== 4 && <span className="text-mcz-cyan">{CUTS[b.cut]} </span>}{lines[i]}</p>}
          </div>
        );
      })}
      <p className="ml-7 text-[11px] text-white/55"><span className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-300" />in your pocket
        <span className="ml-3 mr-1 inline-block h-2 w-2 rounded-full border-2 border-mcz-ember" />outside it (within {r.windowMs} ms counts)</p>
    </div>
  );
}

export default function RideTheBeat({ appKey = "rapz" }) {
  const [pick, setPick] = useState("boombap");       // a beat's key, or "mine"
  const [file, setFile] = useState(null);            // the member's own beat: { name, channels, rate, secs, bpm, first }
  const [shift, setShift] = useState(0);             // beats: which one of their beat's is the "one"
  const [skip, setSkip] = useState(0);               // bars of their beat to pass over, for one with an intro
  const [bpm, setBpm] = useState(90);
  const [bars, setBars] = useState(8);
  const [words, setWords] = useState("none");        // none | lyrics | every2 | every4
  const [lyrics, setLyrics] = useState(() => read(LYRICS_KEY, ""));
  const [page, setPage] = useState(0);               // which `bars` lines of a longer verse
  const [phase, setPhase] = useState("idle");        // idle | asking | running | reading | done | ticking
  const [now, setNow] = useState(null);              // { bar, beat, count }
  const [cards, setCards] = useState([]);            // what is on screen in this run, by bar
  const [hearing, setHearing] = useState(false);     // the beat is being previewed
  const [busyWith, setBusyWith] = useState("");
  const [out, setOut] = useState(null);
  const [take, setTake] = useState(null);            // { mix, voice } blob addresses, and `parts` for Mix ConnectZ
  const [only, setOnly] = useState(false);           // play the voice without the beat
  const [err, setErr] = useState("");
  const [delay, setDelay] = useState(() => { const v = Number(read(DELAY_KEY, "")); return v > 0 && v < 1 ? v : null; });
  const [delayMsg, setDelayMsg] = useState("");
  const live = useRef(null);                         // the run (or preview, or delay test) in progress: { drop, finish }
  const meter = useRef(null);
  const comfort = useRef(null);                      // the range the member said they are comfortable in
  const moved = useRef(false);                       // they set the tempo themselves

  const mine = pick === "mine" && !!file, beat = beatOf(pick), tempo = mine ? file.bpm : bpm;
  const lines = useMemo(() => lyricLines(lyrics), [lyrics]);
  const pages = Math.max(1, Math.ceil(lines.length / bars)), at = Math.min(page, pages - 1) * bars;
  const busy = phase === "asking" || phase === "running" || phase === "reading" || phase === "ticking";
  const barSecs = 240 / tempo;

  useEffect(() => {
    api("/api/rapz/profile/").then((p) => { comfort.current = [p?.bpm_min, p?.bpm_max]; if (!moved.current) setBpm((v) => (v === 90 ? openingBpm(RAP_BEATS[0], p?.bpm_min, p?.bpm_max) : v)); }).catch(() => { /* the beat's own tempo */ });
  }, []);
  useEffect(() => { const t = setTimeout(() => write(LYRICS_KEY, lyrics), 400); return () => clearTimeout(t); }, [lyrics]);
  useEffect(() => () => live.current?.drop(), []);
  useEffect(() => () => { if (take) { URL.revokeObjectURL(take.mix); URL.revokeObjectURL(take.voice); } }, [take]);

  const reset = () => { live.current?.drop(); setHearing(false); setOut(null); setErr(""); setPhase("idle"); };
  const choose = (key) => { reset(); setPick(key); if (key !== "mine") setBpm(openingBpm(beatOf(key), ...(comfort.current || []))); };
  const tempoTo = (v) => { moved.current = true; reset(); setBpm(Math.max(MIN_BPM, Math.min(MAX_BPM, Math.round(v)))); };

  const downmix = (channels, rate, secs = 90) => {
    const n = Math.min(channels[0].length, Math.round(secs * rate)), mono = new Float32Array(n);
    for (const d of channels) for (let i = 0; i < n; i++) mono[i] += d[i] / channels.length;
    return mono;
  };
  const onFile = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) openBeat(f);
  };
  const openBeat = async (f) => {
    reset();
    if (f.size > FILE_MAX) { setErr("That file is over 100 MB. Trim it to the part you want to rap over."); return; }
    setBusyWith("Finding the beat in your file…");
    let ctx = null;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const b = await ctx.decodeAudioData(await f.arrayBuffer()), n = Math.min(b.length, Math.round(FILE_SECONDS * b.sampleRate));
      const channels = Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, c) => b.getChannelData(c).slice(0, n));
      await breath();
      const fit = fitBeat(downmix(channels, b.sampleRate), b.sampleRate);
      if (!fit) { setErr("No steady beat found in that file. It needs drums or a clear pulse, at one tempo."); return; }
      setFile({ name: f.name, channels, rate: b.sampleRate, secs: n / b.sampleRate, bpm: fit.bpm, first: fit.first });
      setShift(0); setSkip(0); setPick("mine");
    } catch { setErr("This browser couldn't open that file. WAV, MP3 and M4A work best."); } finally { ctx?.close().catch(() => {}); setBusyWith(""); }
  };
  // A beat sent from BeatZ: its tagged preview, or the clean file for somebody who licensed it.
  const opener = useRef(null);
  opener.current = openBeat;
  useEffect(() => onHandoff("ridethebeat", async (p) => {
    if (!p?.url) return;
    setBusyWith(`Opening “${p.title || "your beat"}”…`);
    try {
      const r = await fetch(p.url);
      if (!r.ok) throw new Error("gone");
      opener.current(new File([await r.blob()], p.title || "Your beat"));
    } catch { setBusyWith(""); setErr("That beat couldn't be opened. Go back to BeatZ and press it again."); }
  }), []);
  const feel = (times) => {
    const fit = fitBeat(downmix(file.channels, file.rate), file.rate, file.bpm * times);
    reset();
    if (fit) { setFile({ ...file, bpm: fit.bpm, first: fit.first }); setShift(0); setSkip(0); } else setErr("Your beat doesn't hold together at that tempo, so it was left as it was.");
  };

  /** `n` bars of the chosen beat at `rate`, as { left, right }. */
  const music = useCallback(async (n, rate) => {
    if (mine) return beatBars({ channels: file.channels.map((c) => atRate(c, file.rate, rate)), rate }, { bpm: tempo, first: file.first, shift: shift + skip * 4, bars: n });
    return madeBeat(beat, n, tempo, rate);
  }, [mine, file, tempo, shift, skip, beat]);

  /** Hear the beat first. On the member's own, a tick marks every "one", which is how they can tell it was found right. */
  const preview = async () => {
    if (hearing) { live.current?.drop(); setHearing(false); return; }
    reset();
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    let gone = false;
    live.current = { drop: () => { gone = true; live.current = null; ctx.close().catch(() => {}); }, finish: () => {} };
    setHearing(true);
    try {
      await ctx.resume();
      const m = await music(4, ctx.sampleRate);
      if (gone) return;
      if (!m) throw new Error("short");
      if (mine) for (let b = 0; b < 4; b++) { addTick(m.left, ctx.sampleRate, b * barSecs, 0.6); if (m.right !== m.left) addTick(m.right, ctx.sampleRate, b * barSecs, 0.6); }
      const src = ctx.createBufferSource();
      src.buffer = bufferOf(ctx, m.left, m.right); src.loop = true; src.connect(ctx.destination); src.start();
    } catch (x) { if (!gone) { live.current?.drop(); setHearing(false); setErr(x.message === "short" ? "There is less than one bar of your beat left there." : "The beat couldn't play in this browser."); } }
  };

  const openMic = async (from) => {
    try { return await openPlainMic(); } catch (x) { setErr(micWords(mediaError(x).why)); setPhase(from); return null; }
  };

  /** Plays ticks and listens for them, so the time sound takes to leave and come back is known instead of taken on trust. */
  const measure = async () => {
    reset(); setDelayMsg(""); setPhase("ticking");
    let gone = false, ctx = null, stream = null;
    live.current = { drop: () => { gone = true; live.current = null; stream?.getTracks().forEach((t) => t.stop()); ctx?.close().catch(() => {}); }, finish: () => {} };
    const drop = live.current.drop;
    stream = await openMic("idle");
    if (!stream || gone) { drop(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      await ctx.resume();
      const mic = await captureMic(ctx, stream), rate = ctx.sampleRate, sound = new Float32Array(Math.round(4.8 * rate));
      TEST_TICKS.forEach((t) => addTick(sound, rate, t, 0.9));
      const src = ctx.createBufferSource(), t0 = ctx.currentTime + 0.2;
      src.buffer = bufferOf(ctx, sound, sound); src.connect(ctx.destination);
      mic.begin(t0); src.start(t0);
      await new Promise((ok) => setTimeout(ok, 5300));
      if (gone) return;
      const got = tickDelay(mic.stop(), rate, TEST_TICKS);
      drop();
      setPhase("idle");
      if (!got) { setDelayMsg("The microphone didn't hear the ticks clearly. Turn it up and hold an earpiece against the microphone, or unplug the headphones and use the speaker."); return; }
      setDelay(got.delay); write(DELAY_KEY, String(got.delay));
      setDelayMsg(`Measured: sound takes ${Math.round(got.delay * 1000)} ms to get out and back on this device. Do it again if you change headphones.`);
    } catch { if (!gone) { drop(); setPhase("idle"); setDelayMsg("The test couldn't run in this browser."); } }
  };

  const start = async ({ lines: loop = null, tempo: at2 = null } = {}) => {
    reset();
    if (at2) { moved.current = true; setBpm(at2); }
    const beatsPer = at2 || tempo, n = loop ? loop.length : bars, beatS = 60 / beatsPer, barS = beatS * 4;
    const mode = loop ? "lyrics" : words, text = loop || lines.slice(at, at + bars);
    const shown = mode === "lyrics" ? Array.from({ length: n }, (_, i) => ({ word: text[i] || "", rhymes: [] }))
      : mode === "none" ? [] : freestyleWords(n, mode === "every2" ? 2 : 4, Math.random).reduce((a, w, i, all) => { for (let b = w.bar; b < (all[i + 1]?.bar ?? n); b++) a[b] = w; return a; }, []);
    setCards(shown); setTake(null); setOnly(false); setPhase("asking");
    let stream = null, ctx = null, timer = 0, done = false, finish = () => {};
    const letGo = holdScreen();
    const drop = () => { done = true; live.current = null; clearInterval(timer); letGo(); stream?.getTracks().forEach((t) => t.stop()); ctx?.close().catch(() => {}); };
    live.current = { drop, finish: () => finish() };
    stream = await openMic("idle");
    if (!stream || done) { drop(); return; }
    let mic, sound;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      await ctx.resume();
      mic = await captureMic(ctx, stream);
      sound = at2 && !mine ? await madeBeat(beat, n, beatsPer, ctx.sampleRate) : await music(n, ctx.sampleRate);
      if (done) return;
      if (!sound) throw new Error("short");
    } catch (x) { if (!done) { drop(); setPhase("idle"); setErr(x.message === "short" ? "There is less than one bar of your beat left there." : "The beat couldn't be made in this browser."); } return; }

    // One bar of ticks, then the beat, played as one piece so nothing can slip between them.
    const rate = ctx.sampleRate, lead = Math.round(barS * rate), ticks = [0, 1, 2, 3].map((k) => k * beatS);
    const left = new Float32Array(lead + sound.left.length), right = new Float32Array(left.length);
    left.set(sound.left, lead); right.set(sound.right, lead);
    ticks.forEach((t, k) => { addTick(left, rate, t, k ? 0.5 : 0.8); addTick(right, rate, t, k ? 0.5 : 0.8); });
    const src = ctx.createBufferSource(), level = ctx.createGain(), t0 = ctx.currentTime + 0.25;
    level.gain.value = 0.8;
    src.buffer = bufferOf(ctx, left, right); src.connect(level); level.connect(ctx.destination);
    mic.begin(t0); src.start(t0);
    const reported = (Number(ctx.outputLatency) || 0) + (Number(ctx.baseLatency) || 0) + mic.latency, lag = delay ?? reported;
    const late = Math.min(0.5, Number(ctx.outputLatency) || Number(ctx.baseLatency) || 0), clock = () => ctx.currentTime - t0 - barS - late;

    finish = async () => {
      if (done) return;
      const went = clock(), whole = went >= n * barS, full = whole ? n : Math.floor(went / barS);
      done = true;
      const pcm = mic.stop();
      drop(); setNow(null); setPhase("reading");
      await breath();
      if (full < 1) { setOut({ note: "Stopped before a whole bar went by, so there is nothing to measure." }); setPhase("done"); return; }
      const db = voiceLoudness(pcm, rate), leaked = beatLeaked(pcm, rate, ticks, db), off = barS + lag;
      const r = leaked ? null : judgeFlow(syllablesIn(pcm, rate, db).map((s) => s.t - off).filter((t) => t < full * barS), { bpm: beatsPer, bars: full });
      const stretch = r && longestStretch(gapsIn(db).map((g) => ({ from: g.from - off, to: g.to - off })), 0, full * barS);
      let versus = "";
      if (r?.steady && whole && !loop) {
        const k = `${mine ? `file:${file.name}` : beat.key}|${beatsPer}|${n}`;
        versus = againstLast(readLast(k), r);
        keepLast(k, { n: r.n, inPocket: r.inPocket, at: Date.now() });
      }
      // The take: from one beat before the first bar, so a pickup is kept, with the voice moved back by the delay it was heard at.
      const from = Math.round((barS - beatS) * rate), end = lead + Math.round(full * barS * rate) + Math.round(0.4 * rate);
      const voice = pcm.slice(Math.round(from + lag * rate), Math.round(end + lag * rate));
      const bed = (x) => { const y = new Float32Array(voice.length), pad = lead - from; y.set(x.subarray(0, Math.max(0, Math.min(x.length, y.length - pad))), pad); return y; };
      const parts = { voice, left: bed(sound.left), right: bed(sound.right), rate }, mix = mixTake(voice, parts);
      const url = (chans, bits) => URL.createObjectURL(new Blob([encodeWav(chans, rate, { bitDepth: bits })], { type: "audio/wav" }));
      const loud = voice.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
      setTake({ mix: url([mix.left, mix.right], 16), voice: url([loud > 0 ? voice.map((v) => (v * 0.89) / loud) : voice], 16), secs: Math.round(voice.length / rate), parts, heard: loud > 0.005 });
      setOut({ r, leaked, stretch, versus, bpm: beatsPer, measured: delay !== null, lines: mode === "lyrics" ? shown.map((c) => c.word) : [], looped: !!loop,
        note: whole ? "" : `Stopped after ${full} of ${n} bars, so those ${full === 1 ? "is" : "are"} what was measured.` });
      setPhase("done");
    };

    setPhase("running");
    timer = setInterval(() => {
      if (done) return;
      const t = clock();
      if (meter.current) meter.current.style.width = `${Math.min(100, Math.round(mic.level() * 160))}%`;
      const b = Math.floor(t / beatS);
      setNow((was) => (was && was.beat === b ? was : { beat: b, bar: Math.floor(b / 4), count: b < 0 ? 4 + b + 1 : 0 }));
      if (t > n * barS + 0.45) finish();
    }, 40);
  };

  const pad = read(PAD_KEY, "").trim();
  const bar = now ? Math.max(0, now.bar) : 0, card = cards[bar], next = cards.slice(bar + 1).find((c) => c !== card);
  const r = out?.r, share = r ? r.inPocket / r.n : 1, slower = Math.max(MIN_BPM, Math.round((out?.bpm || 90) * 0.9));
  const runBars = cards.length || bars;
  const loose = r && r.loosest !== null && out.lines.some(Boolean) && !out.looped ? [r.loosest, Math.min(r.loosest + 1, r.bars.length - 1)] : null;
  const loosePair = loose && loose[0] === loose[1] ? [Math.max(0, loose[0] - 1), loose[0]] : loose;
  const partsFor = () => { const wav = (c) => URL.createObjectURL(new Blob([encodeWav(c, take.parts.rate, { bitDepth: 24 })], { type: "audio/wav" })); return [{ title: `${mine ? file.name : beat.name} (beat)`, url: wav([take.parts.left, take.parts.right]) }, { title: "My rap (vocal)", url: wav([take.parts.voice]) }]; };

  return (
    <div className="space-y-3 text-sm">
      <p className="text-xs text-white/65">Rap over a beat and see where every syllable landed. It finds your own pocket first, then counts how many syllables sat in it.
        Free, on this device, nothing is uploaded, and it never rates you.</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="The beat">
        {RAP_BEATS.map((b) => (
          <button key={b.key} type="button" disabled={busy} aria-pressed={!mine && beat.key === b.key} onClick={() => choose(b.key)}
            className={`pill ${!mine && beat.key === b.key ? "ring-1 ring-mcz-cyan !text-mcz-cyan" : ""}`}>{b.name}</button>
        ))}
        {file && <button type="button" disabled={busy} aria-pressed={mine} onClick={() => choose("mine")} className={`pill max-w-full truncate ${mine ? "ring-1 ring-mcz-cyan !text-mcz-cyan" : ""}`}>🎵 {file.name}</button>}
        <label className={`pill cursor-pointer ${busy || busyWith ? "pointer-events-none opacity-50" : ""}`}>
          <Upload size={12} className="mr-1 inline" />{file ? "Another beat" : "Your own beat"}
          <input type="file" accept="audio/*,video/mp4,video/webm" className="hidden" disabled={busy || !!busyWith} onChange={onFile} />
        </label>
      </div>
      {busyWith && <p role="status" className="text-xs text-white/70"><Loader2 size={12} className="mr-1 inline animate-spin" />{busyWith}</p>}

      <div className="flex flex-wrap items-end gap-x-4 gap-y-2 text-[11px] text-white/60">
        {mine ? (
          <div className="flex flex-wrap items-end gap-2">
            <p className="w-full text-xs text-white/70">Your beat reads <span className="font-semibold text-white">{file.bpm} BPM</span>.
              <button type="button" className="re-link ml-2" disabled={busy || file.bpm / 2 < 45} onClick={() => feel(0.5)}>Half as fast</button>
              <button type="button" className="re-link ml-2" disabled={busy || file.bpm * 2 > 200} onClick={() => feel(2)}>Twice as fast</button></p>
            <label className="flex flex-col gap-1">Beat one falls
              <select data-nomemo="true" className="neon-input !w-auto !py-1.5 text-xs" value={shift} disabled={busy} onChange={(e) => { reset(); setShift(Number(e.target.value)); }}>
                {["where it was found", "one beat later", "two beats later", "three beats later"].map((l, i) => <option key={i} value={i}>{l}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1">Start at
              <select data-nomemo="true" className="neon-input !w-auto !py-1.5 text-xs" value={skip} disabled={busy} onChange={(e) => { reset(); setSkip(Number(e.target.value)); }}>
                {[0, 4, 8, 16, 24, 32].filter((k) => k === 0 || file.first + (k + 1) * barSecs < file.secs).map((k) => <option key={k} value={k}>bar {k + 1}</option>)}
              </select>
            </label>
          </div>
        ) : (
          <label className="flex min-w-0 flex-1 basis-40 flex-col gap-1">Tempo <span className="text-white"><b>{bpm}</b> BPM{beat.half ? " (feels like half)" : ""}</span>
            <input type="range" min={MIN_BPM} max={MAX_BPM} value={bpm} disabled={busy} onChange={(e) => tempoTo(Number(e.target.value))} aria-label="Tempo in beats a minute" className="w-full accent-mcz-cyan" />
          </label>
        )}
        <div className="flex flex-col gap-1">How long
          <div className="flex gap-1">{BARS.map((n) => <button key={n} type="button" disabled={busy} aria-pressed={bars === n} onClick={() => { reset(); setBars(n); setPage(0); }} className={`pill ${bars === n ? "ring-1 ring-mcz-cyan !text-mcz-cyan" : ""}`}>{n} bars</button>)}</div>
        </div>
        <label className="flex min-w-0 flex-col gap-1">On screen
          <select className="neon-input !w-auto !py-1.5 text-xs" value={words} disabled={busy} onChange={(e) => { reset(); setWords(e.target.value); }}>
            <option value="none">Nothing</option><option value="lyrics">My lyrics, a line a bar</option><option value="every2">Freestyle: a word every 2 bars</option><option value="every4">Freestyle: a word every 4 bars</option>
          </select>
        </label>
      </div>

      {words === "lyrics" && !busy && (
        <div className="space-y-1.5">
          <textarea className="neon-input min-h-28 w-full text-xs" value={lyrics} onChange={(e) => { setLyrics(e.target.value); setPage(0); }} aria-label="Your lyrics, one line for each bar" placeholder="One line for each bar. Headings like [Verse 1] are skipped." />
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/60">
            <span>{lines.length} line{lines.length === 1 ? "" : "s"} · kept on this device</span>
            {pages > 1 && <select data-nomemo="true" aria-label="Which lines" className="neon-input !w-auto !py-1 text-xs" value={Math.min(page, pages - 1)} onChange={(e) => setPage(Number(e.target.value))}>{Array.from({ length: pages }, (_, i) => <option key={i} value={i}>{i * bars + 1 === lines.length ? `Line ${lines.length}` : `Lines ${i * bars + 1} to ${Math.min(lines.length, (i + 1) * bars)}`}</option>)}</select>}
            {pad && pad !== lyrics.trim() && <button type="button" className="re-link" onClick={() => { if (!lyrics.trim() || window.confirm("Replace these lyrics with what's in your rhyme pad?")) { setLyrics(pad); setPage(0); } }}>Use what's in my rhyme pad</button>}
            {shellHas("sentenceconnectz") && <button type="button" className="re-link" onClick={() => goToSpot("sentenceconnectz", "sentencez-rhymes")}>Write in the rhyme pad →</button>}
          </div>
        </div>
      )}

      <p className="text-xs text-mcz-gold">🎧 Headphones on. The microphone should hear you and not the beat.</p>

      {(phase === "running" || phase === "asking" || phase === "reading") && (
        <div className="space-y-2 rounded-xl border border-white/10 bg-black/40 p-3 text-center">
          <div className="flex items-center justify-between gap-2 text-xs text-white/70">
            <span className="font-semibold text-white">{phase === "asking" ? "Waiting for the microphone…" : phase === "reading" ? "Reading your flow…" : !now || now.beat < 0 ? "Count-in" : `Bar ${Math.min(now.bar + 1, runBars)} of ${runBars}`}</span>
            <span className="flex gap-1.5" aria-hidden="true">{[0, 1, 2, 3].map((k) => <span key={k} className={`h-3 w-3 rounded-full ${now && ((now.beat % 4) + 4) % 4 === k ? (k ? "bg-mcz-cyan" : "bg-mcz-gold") : "bg-white/15"}`} />)}</span>
          </div>
          <div className="flex min-h-24 flex-col items-center justify-center gap-1" aria-live="off">
            {phase === "running" && now?.count > 0 && <p className="font-display text-4xl font-extrabold text-mcz-gold">{now.count}</p>}
            {phase === "running" && card && <p className={`font-bold ${card.rhymes.length ? "text-3xl text-mcz-cyan" : "text-lg text-white"}`}>{card.word || "…"}</p>}
            {phase === "running" && card?.rhymes.length > 0 && <p className="text-xs text-white/65">{card.rhymes.join(" · ")}</p>}
            {phase === "running" && next?.word && <p className="text-xs text-white/50">next: {next.word}</p>}
            {phase === "running" && !card && now && now.beat >= 0 && <p className="text-white/60">Rap.</p>}
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div ref={meter} className="h-full bg-emerald-300" style={{ width: 0 }} /></div>
          <p className="text-[11px] text-white/50">What the microphone hears</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {phase === "running" || phase === "asking" || phase === "reading"
          ? <button type="button" className="re-btn !w-auto px-4" disabled={phase !== "running"} onClick={() => live.current?.finish()}><Square size={14} /> Stop</button>
          : <button type="button" className="neon-btn-primary !w-auto px-5" disabled={busy || !!busyWith || (words === "lyrics" && !lines.length)} onClick={() => start()}><Mic size={15} /> {out ? "Go again" : "Start"} · free</button>}
        {!busy && <button type="button" className="re-btn !w-auto px-4" disabled={!!busyWith} onClick={preview}>{hearing ? <><Square size={14} /> Stop the beat</> : <><Play size={14} /> Hear the beat</>}</button>}
        {mine && hearing && <span className="text-[11px] text-white/60">A tick marks every beat one.</span>}
      </div>
      {words === "lyrics" && !busy && !lines.length && <p className="text-xs text-white/60">Put some lines in first, or pick something else to see on screen.</p>}
      {err && <p role="alert" className="text-sm text-mcz-gold">{err}</p>}

      {phase === "done" && out && (
        <div className="space-y-2" role="status">
          {out.note && <p className="text-xs text-mcz-gold">{out.note}</p>}
          {out.leaked && <p className="font-semibold text-mcz-gold">The microphone heard the beat, so its drums would be counted as your syllables. Put headphones on and go again: this run isn't counted.</p>}
          {!out.leaked && !r && !out.note.startsWith("Stopped before") && <p className="font-semibold">Too few syllables were heard to say anything about your flow. Get closer to the microphone, or rap a little louder.</p>}
          {r && (
            <>
              <p className="font-semibold">{flowLine(r)} {out.versus && <span className="font-normal text-white/70">{out.versus}</span>}</p>
              <p className="text-xs text-white/70">{chanceLine(r)}</p>
              {r.steady && <p className="text-xs text-white/75">{pocketLine(r, out.measured)} {cutLine(r)}</p>}
              <FlowMap r={r} lines={out.lines} />
              <p className="text-xs text-white/75">{busyLine(r)} {breathLine(out.stretch, out.bpm)}
                {out.stretch?.secs > 6 && shellHas("breathz") && <button type="button" className="re-link ml-1" onClick={() => goToSpot("breathz", "breathz-pacer")}>Train your breath →</button>}</p>
              <div className="flex flex-wrap gap-2">
                {loosePair && loosePair[0] !== loosePair[1] && (
                  <button type="button" className="re-btn !w-auto px-4" onClick={() => { const two = loosePair.map((i) => out.lines[i] || ""); start({ lines: [...two, ...two] }); }}>
                    Loop bars {loosePair[0] + 1} and {loosePair[1] + 1}, your loosest · free</button>)}
                {!mine && share < 0.6 && slower < out.bpm && <button type="button" className="re-btn !w-auto px-4" onClick={() => start({ tempo: slower })}>Go again at {slower} BPM · free</button>}
              </div>
            </>
          )}
          {take && take.heard && (
            <div className="space-y-1.5 rounded-xl border border-white/10 p-2.5">
              <p className="text-xs text-white/65">Your take, {take.secs} seconds. It stays on this device unless you send it.</p>
              <div className="flex gap-1.5" role="group" aria-label="What to play">
                {[[false, "With the beat"], [true, "Voice only"]].map(([v, l]) => <button key={l} type="button" aria-pressed={only === v} onClick={() => setOnly(v)} className={`pill ${only === v ? "ring-1 ring-mcz-cyan !text-mcz-cyan" : ""}`}>{l}</button>)}
              </div>
              <audio controls src={only ? take.voice : take.mix} className="w-full" />
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <button type="button" className="re-link text-xs" onClick={() => handOff(appKey, `${appKey}-take`, { kind: "clip", url: take.mix, name: "ride-the-beat.wav" })}>Put it in the coach's recorder →</button>
                {shellHas("mixconnectz") && <button type="button" className="re-link text-xs" onClick={() => handOff("mixconnectz", "mixz-tracks", { stems: partsFor(), title: "Ride the beat", of: 2, kept: false, about: "your beat and your voice on separate tracks, already in time" })}>Mix it in Mix ConnectZ →</button>}
              </div>
              <p className="text-[11px] text-white/50">The coach gets it with the beat in, so your timing can be heard. {IN_SHELL ? "Nothing is sent or charged until you press the coach's own Send button."
                : "The recorder there sends a short clip to Google's AI to find the genre: free, not kept, and you can switch it off there. The take itself is sent, and charged, only when you press Send."}</p>
            </div>
          )}
          {r && <p className="text-[11px] text-white/45">This measures one run and is not a rating. Syllables are read from the loudness of your voice, which is good to about 20 ms, so nobody reads 0.</p>}
        </div>
      )}

      <details className="text-xs text-white/65">
        <summary className="cursor-pointer">Timing on this device · {delay !== null ? `${Math.round(delay * 1000)} ms, measured` : "not measured yet"}</summary>
        <div className="mt-1.5 space-y-1.5">
          <p>Sound takes a moment to reach your ears and get back in through the microphone. Counting your pocket needs that number. Your browser reports one, and it is often wrong, most of all on Bluetooth.</p>
          <p>Hold one earpiece against the microphone (or unplug the headphones and use the speaker), then press the button. It plays eight ticks and listens for them.</p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="re-btn !w-auto px-4" disabled={busy} onClick={measure}>{phase === "ticking" ? <><Loader2 size={14} className="animate-spin" /> Listening for the ticks…</> : "Measure it · free"}</button>
            {delay !== null && !busy && <button type="button" className="re-link" onClick={() => { setDelay(null); setDelayMsg(""); try { localStorage.removeItem(DELAY_KEY); } catch { /* nothing kept */ } }}>Forget it</button>}
          </div>
          {delayMsg && <p role="status" className="text-white/80">{delayMsg}</p>}
        </div>
      </details>
    </div>
  );
}
