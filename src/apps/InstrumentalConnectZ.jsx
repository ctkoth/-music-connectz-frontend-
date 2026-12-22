import InspirationRef from "../components/InspirationRef.jsx";
import { genreLabel, GENRES, GENRE_GROUPS } from "../genres.js";
import PriorityDials from "../components/PriorityDials.jsx";
import { useEffect, useRef, useState } from "react";
import { handOff, onHandoff } from "../handoff.js";
import { playSound } from "../sound.js";
import { Download, Loader2, Music, Play, Search, Square } from "lucide-react";
import { useCharLimit } from "../limits.js";
import CharLimit from "../CharLimit.jsx";
import { api, apiBlob } from "../api.js";
import { IconImg } from "../IconImg.jsx";
import { IN_SHELL } from "../standalone.js";
import { instrumentIconBody } from "../daw/instrumentIcons.js";
import InstrumentalInspiration from "../components/InstrumentalInspiration.jsx";
import UseIn from "../components/UseIn.jsx";
import RunPrice from "../components/RunPrice.jsx";
import RunClock from "../components/RunClock.jsx";
import { StatzSample, useStatzTrial } from "../components/StatzSample.jsx";
import { budgetOf, runTimeoutMs, shellRoyaltyLine, unknownOutcome, unknownOutcomeNote } from "../aiRun.js";
import { chargeLine, DAW_CHOICES, drumVoice, keyChoices, keyFor, lengthBody, lengthFor, lengthsOf, midiName, missingLine, modesFor, pieceTime, previewChunks, regionsOf, sectionLine, soundFor, soundsByName, splitKey, tracksBetween } from "../instrumentalz.js";
import { goToSpot } from "../goto.js";
import { TIER_LABEL } from "../limits.js";
import { useRemembered } from "../useRemembered.js";
import { remember } from "../remember.js";
import UsualHint from "../components/UsualHint.jsx";

// Instrumental ConnectZ — AI-composed MIDI loops and complete songs. Keys, moods, instruments,
// limits and price all come from /api/economy/instrumentalz/; the .mid is
// written by the server. The preview below is a sketch, not the sound: plain
// synth voices so a member can hear the notes before downloading them.
//
// It is also a screen of the IntelligenceZ app. In any shell (IN_SHELL) there is
// no CollabZ, BattleZ, DistributeZ, MembershipZ or StatZ sample to hand a member
// to, so those controls are not rendered, the royalty is the one-line "if you
// later take this to Music ConnectZ" form, and out of free prompts the price line
// names no price it cannot charge — see RunPrice.

const WAVE = { bass: "sawtooth", synth_bass: "sawtooth", lead: "square", organ: "sine", brass: "sawtooth",
  strings: "sawtooth", pad: "sawtooth", choir: "triangle", children_choir: "triangle", ghost_choir: "sine", angel_choir: "triangle", demon_choir: "sawtooth" };
const SOFT = new Set(["strings", "pad", "choir", "children_choir", "ghost_choir", "angel_choir", "demon_choir"]);

function hz(p) { return 440 * Math.pow(2, (p - 69) / 12); }

function drum(ctx, out, pitch, t, vel) {
  const g = ctx.createGain();
  g.connect(out);
  if (pitch === 35 || pitch === 36) {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    g.gain.setValueAtTime(vel, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o.connect(g); o.start(t); o.stop(t + 0.3);
    return;
  }
  const { len, filter, freq } = drumVoice(pitch);
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = filter;
  f.frequency.value = freq;
  g.gain.setValueAtTime(vel * 0.7, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  src.connect(f); f.connect(g); src.start(t);
}

// Plays a piece a stretch at a time (previewChunks): each part of the next stretch is rendered through its patch
// (src/daw/synth) while the one before it plays, or, for the plain sketch, scheduled as simple voices. A stretch that
// comes round again (a loop's second pass) is not rendered twice. On this device; free. The synth engine is loaded only
// when somebody presses Preview with it on. Resolves once sound is booked; closing the context stops the rest.
async function playPiece(work, { synth, instruments = [], at = 0 }) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  const spb = 60 / work.bpm;
  const chunks = previewChunks(work, at);
  const p = { ctx, ends: Infinity };
  const master = ctx.createGain();
  master.gain.value = 0.6;
  master.connect(ctx.destination);
  let last = null;
  const make = async (c) => {
    if (last?.from === c.from) return last.bufs;
    const { renderNotes } = await import("../daw/instruments.js");
    const bufs = [];
    for (const tr of tracksBetween(work.tracks, c.from, c.to)) {
      if (ctx.state === "closed") return [];
      if (!tr.notes.length) continue;
      const program = instruments.find((i) => i.id === tr.instrument)?.program;
      bufs.push(await renderNotes(tr.notes, soundFor(tr.instrument, program), { bpm: work.bpm, rate: ctx.sampleRate }));
      await new Promise((r) => setTimeout(r, 0));          // let the page breathe between parts
    }
    last = { from: c.from, bufs };
    return bufs;
  };
  let due = 0;
  const book = async (c) => {
    const bufs = synth ? await make(c) : null;
    if (ctx.state === "closed") return;
    const t = Math.max(due, ctx.currentTime + 0.1);        // a render slower than the music starts late, never overlaps
    if (bufs) for (const b of bufs) { const src = ctx.createBufferSource(); src.buffer = b; src.connect(master); src.start(t); }
    else scheduleTracks(ctx, tracksBetween(work.tracks, c.from, c.to), spb, t);
    due = t + (c.to - c.from) * spb;
  };
  try {
    if (ctx.state !== "running") await ctx.resume();
    await book(chunks[0]);
  } catch (e) { ctx.close?.(); throw e; }
  (async () => {
    try {
      for (const c of chunks.slice(1)) {
        while (ctx.state !== "closed" && due - ctx.currentTime > 12) await new Promise((r) => setTimeout(r, 500));
        if (ctx.state === "closed") return;
        await book(c);
      }
    } catch { /* what is booked still plays out */ }
    p.ends = due;
  })();
  return p;
}

function scheduleTracks(ctx, tracks, spb, t0) {
  const master = ctx.createGain();
  master.gain.value = 0.25;
  master.connect(ctx.destination);
  for (const tr of tracks) {
    for (const [pitch, start, length, v] of tr.notes) {
      const t = t0 + start * spb;
      const vel = v / 127;
      if (tr.instrument === "drums") { drum(ctx, master, pitch, t, vel); continue; }
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = WAVE[tr.instrument] || "triangle";
      o.frequency.value = hz(pitch);
      const end = t + Math.max(0.05, length * spb);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel * 0.5, t + (SOFT.has(tr.instrument) ? 0.12 : 0.01));
      g.gain.exponentialRampToValueAtTime(0.001, end);
      o.connect(g); g.connect(master); o.start(t); o.stop(end + 0.05);
    }
  }
}

// A StatZ sample can start or end while this screen is open, and what it unlocks
// (mood search) arrives with the GET — so a change refetches. Its own component,
// rendered only on the main site: a shell has no sample to start, and its screens
// should not be reading one.
function ReloadOnSample({ onChange }) {
  const { s: trial } = useStatzTrial();
  useEffect(() => { if (trial) onChange(); }, [trial?.active]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

// Starting points by rap style, singing range and genre: the server's list (instrumental_presets.py), which fills the form
// below. Free; Compose is priced exactly as before and every field can still be changed. The reason for each choice is
// shown, because a tempo or a key with no reason is a number to take on trust.
function PresetPicker({ presets, onPick, last }) {
  if (!presets?.length) return null;
  const groups = [...new Set(presets.map((p) => p.group))];
  return (
    <div className="space-y-2" data-tour="instrumental-presets">
      <p className="text-sm text-white/70">Start from a preset <span className="text-emerald-300">free</span> <span className="text-white/50">— fills the form; nothing is composed or charged until you press Compose</span></p>
      {groups.map((g) => (
        <div key={g} className="space-y-1">
          <p className="text-[11px] text-white/55">{({ "Rap style": "By rap style", "By region": "By region" })[g] || "By singing range"}</p>
          <div className="flex flex-wrap gap-1.5">
            {presets.filter((p) => p.group === g).map((p) => (
              <button key={p.key} title={p.why} className={`pill text-[11px] ${last?.key === p.key && last?.group === g ? "!bg-white/20" : ""}`} onClick={() => onPick(p)}>{p.emoji} {p.label}</button>
            ))}
          </div>
        </div>
      ))}
      {last && <p className="text-[11px] text-white/60">{last.label}: {last.bpm} BPM, {last.key_name}. {last.why}</p>}
    </div>
  );
}

const DAW_KEYS = DAW_CHOICES.map(([k]) => k);

export default function InstrumentalConnectZ() {
  const cl = useCharLimit();
  const [s, setS] = useState(null);
  const [err, setErr] = useState("");
  const [genre, setGenre] = useRemembered("instrumentalz.genre", "");
  const [brief, setBrief] = useState("");
  const [picked, setPicked] = useState(["drums", "bass", "piano"]);
  const [bpm, setBpm] = useState(90);
  const [key, setKey] = useRemembered("instrumentalz.key", "A minor");
  // Every length carries its own price, so the button's price is the picked row's laid over the screen's.
  const lengths = lengthsOf(s);
  const openLengths = lengths.filter((l) => l.allowed !== false);
  const [length, setLength, setLengthQuiet] = useRemembered("instrumentalz.length", "4", s ? openLengths.map((l) => l.key) : undefined);
  const len = openLengths.find((l) => l.key === length) || openLengths[0];
  const priced = s && len ? { ...s, ...len } : s;
  const [daw, setDaw] = useRemembered("instrumentalz.daw", DAW_CHOICES[0][0], DAW_KEYS);
  const [region, setRegion] = useState("");
  const [prio, setPrio] = useState({});
  const [insp, setInsp] = useState(null);
  const [lastPreset, setLastPreset] = useState(null);
  const [busy, setBusy] = useState(false);
  const [work, setWork] = useState(null);
  // The POST response for the piece just composed: the only place the server says
  // whether that run was charged. A piece opened from the list has no such fact.
  const [run, setRun] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [synth, setSynth] = useRemembered("instrumentalz.synth", "on");      // the preview's sound: the synth engine, or the plain sketch
  const [mood, setMood] = useState("");
  const [moodHits, setMoodHits] = useState(null);
  const player = useRef(null);
  const playTicket = useRef(0);
  // From MangaZ (or any app): a brief to compose from, e.g. a manga page's story and mood.
  useEffect(() => (IN_SHELL ? undefined : onHandoff("instrumentalconnectz", (p) => {
    if (p?.brief) setBrief(String(p.brief).slice(0, 1000));
    if (p?.genre) setGenre(String(p.genre).slice(0, 60));
  })), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [toDaw, setToDaw] = useState("");
  async function openInDaw() {
    setToDaw(`Opening the MIDI in ${DAW_CHOICES.find(([k]) => k === daw)?.[1]}…`);
    try {
      const blob = await apiBlob(`/api/economy/instrumentalz/${work.id}/midi/`);
      handOff(daw, "", { midi: URL.createObjectURL(blob), name: midiName(work), sounds: soundsByName(s?.instruments) });
      setToDaw("");
    } catch (e) { setToDaw(e.message); }
  }

  const load = () => api("/api/economy/instrumentalz/").then(setS).catch((e) => setErr(e.message));
  useEffect(() => { load(); return () => stop(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function stop() {
    playTicket.current += 1;
    player.current?.ctx?.close?.();
    player.current = null;
    setPlaying(false);
  }
  async function play(at = 0) {
    stop();
    const ticket = (playTicket.current += 1);
    let p = null;
    if (synth !== "off") {
      setRendering(true);
      try { p = await playPiece(work, { synth: true, instruments: s?.instruments || [], at }); } catch { p = null; }          // a render that fails falls back to the plain sketch
      setRendering(false);
      if (ticket !== playTicket.current) { p?.ctx?.close?.(); return; }   // pressed Stop, or another piece, meanwhile
    }
    if (!p) p = await playPiece(work, { synth: false, at }).catch(() => null);
    if (ticket !== playTicket.current) { p?.ctx?.close?.(); return; }
    if (!p) return setErr("This browser can't play a preview — download the .mid instead.");
    player.current = p;
    setPlaying(true);
    // The end is known only once the last stretch is booked, so ask rather than count.
    const watch = setInterval(() => {
      if (player.current !== p) clearInterval(watch);
      else if (p.ctx.currentTime > p.ends + 0.2) { clearInterval(watch); stop(); }
    }, 300);
  }

  const toggle = (id) => setPicked((cur) => cur.includes(id) ? cur.filter((x) => x !== id)
    : cur.length >= (s?.max_tracks ?? 6) ? cur : [...cur, id]);

  async function compose() {
    setErr(""); setBusy(true); stop();
    let w;
    try {
      // The wait has to outlast the server's: api.js stops at 30s, a composition
      // takes up to 90s, and the server goes on to charge and save a loop the
      // browser has already given up on.
      w = await api("/api/economy/instrumentalz/", { method: "POST",
        body: { genre, brief, instruments: picked, bpm, key, ...lengthBody(len), reference: insp?.url || undefined,
          ...(Object.keys(prio).length ? { priorities: prio } : {}) },
        timeoutMs: runTimeoutMs(priced?.budget_seconds) });
    } catch (e) {
      playSound("build_fail");
      // Silence is not "nothing was charged": the loop may have been composed.
      if (unknownOutcome(e)) { load(); setErr(unknownOutcomeNote(e, "Your pieces")); }
      else { if (e.status === 402) load(); setErr(e.message); }
      setBusy(false);
      return;
    }
    setWork(w); setRun(w); load();
    playSound("build_done");
    setBusy(false);
  }

  async function download() {
    try {
      const blob = await apiBlob(`/api/economy/instrumentalz/${work.id}/midi/`);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = midiName(work);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (e) { setErr(e.message); }
  }

  async function searchMood() {
    try { setMoodHits((await api(`/api/economy/instrumentalz/moods/?q=${encodeURIComponent(mood)}`)).results); }
    catch (e) { setErr(e.message); }
  }

  const keyNow = s?.keys?.find((k) => k.key === key);
  const keyMood = keyNow?.mood;
  const regions = regionsOf(s?.instruments, s?.regions);
  const [lo, hi] = s?.bpm || [60, 200];
  const bpmOk = Number.isFinite(bpm) && bpm >= lo && bpm <= hi;
  const labelOf = (id) => s?.instruments?.find((i) => i.id === id)?.label || id;
  // The royalty is the server's number: on the piece, else the screen's GET.
  // Never a figure typed here — with neither, no share is stated.
  const pct = work ? (work.royalty_pct ?? s?.royalty_pct) : null;
  const missing = work ? missingLine(work, labelOf) : "";
  const justMade = !!work && run?.id === work.id;

  return (
    <div className="space-y-5">
      {!IN_SHELL && <ReloadOnSample onChange={load} />}
      <header className="flex items-center gap-4">
        <IconImg icon="instrumentalconnectz.png" alt="Instrumental ConnectZ" className="h-16 w-16 rounded-2xl shadow-neon" />
        <div>
          <h2 className="font-display text-3xl font-extrabold text-mcz-cyan">Instrumental ConnectZ</h2>
          <p className="text-sm text-white/60">AI-composed MIDI loops and complete songs — pick the sound, the speed and the mood.</p>
        </div>
      </header>

      {s && !s.configured && <p className="rounded-lg bg-white/5 px-3 py-2 text-sm text-mcz-gold">The composer isn't switched on yet.</p>}

      <div className="neon-frame space-y-4 p-4">
        <InstrumentalInspiration info={s} onApply={(d) => {
          if (d.genre) setGenre(d.genre);
          setBpm(d.bpm);
          if (d.key) setKey(d.key);
          if (d.instruments?.length) setPicked(d.instruments);
          if (d.brief) setBrief(cl.clamp(d.brief));
        }} />
        <PresetPicker presets={s?.presets} last={lastPreset} onPick={(p) => {
          setLastPreset(p); setGenre(p.genre); setPicked(p.instruments.slice(0, s?.max_tracks ?? 6)); setBpm(p.bpm); setKey(p.key_name); setLengthQuiet(lengthFor(lengths, p.bars)); setBrief(cl.clamp(p.brief));
        }} />
        {/* The same emoji genres every other screen offers; the text box below still takes anything. */}
        <select data-nomemo="true" aria-label="Pick a genre" className="neon-input w-full text-sm"
                value={GENRES.includes(genre) ? genre : ""} onChange={(e) => e.target.value && setGenre(e.target.value)}>
          <option value="">{genre && !GENRES.includes(genre) ? `Your own: ${genre}` : "Pick a genre…"}</option>
          {GENRE_GROUPS.map((grp) => (
            <optgroup key={grp.key} label={`${grp.emoji} ${grp.label}`}>
              {grp.genres.map(([name, emoji]) => <option key={name} value={name}>{name} {emoji}</option>)}
            </optgroup>
          ))}
        </select>
        <input className="neon-input w-full" maxLength={60} placeholder="…or type your own (boom bap, drill, R&B, lo-fi)"
          aria-label="Genre" value={genre} onChange={(e) => setGenre(e.target.value)} />

        <div>
          <p className="mb-2 text-sm text-white/70">Instruments <span className="text-white/55">(up to {s?.max_tracks ?? 6})</span></p>
          {regions.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Filter instruments by region">
              {[["", "All"], ...regions.map((r) => [r, r])].map(([value, label]) => (
                <button key={value || "all"} onClick={() => setRegion(value)} aria-pressed={region === value}
                  className={`pill text-[11px] ${region === value ? "!bg-white/20" : ""}`}>{label}</button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {(s?.instruments || []).filter((i) => !region || i.region === region).map((i) => (
              <button key={i.id} onClick={() => toggle(i.id)} aria-pressed={picked.includes(i.id)}
                title={i.approx ? "The nearest standard sound in a MIDI file, not the instrument itself" : i.family}
                className={`rounded-full border px-3 py-1.5 text-sm ${picked.includes(i.id)
                  ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/15 text-white/70 hover:border-white/40"}`}>
                {instrumentIconBody(i.id) && (
                  <svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3"
                    strokeLinecap="round" strokeLinejoin="round" className="mr-1.5 inline-block h-4 w-4 align-[-3px]"
                    dangerouslySetInnerHTML={{ __html: instrumentIconBody(i.id) }} />
                )}
                {i.label}{i.approx && <span className="ml-1 text-[10px] text-white/45">≈</span>}
              </button>
            ))}
          </div>
          {(s?.instruments || []).some((i) => i.approx) && (
            <p className="mt-2 text-[11px] text-white/50">≈ the nearest standard sound in the MIDI file, not the instrument itself.</p>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm text-white/70">BPM
            <input type="number" min={lo} max={hi} className="neon-input mt-1 w-full" value={bpm}
              onChange={(e) => setBpm(Number(e.target.value) || lo)} />
          </label>
          <label className="text-sm text-white/70">Key
            <select data-memo="own" className="neon-input mt-1 w-full" value={key} onChange={(e) => setKey(e.target.value)}>
              {(s?.keys || []).map((k) => <option key={k.key} value={k.key}>{k.emoji ? `${k.emoji} ` : ""}{k.key}</option>)}
            </select>
<UsualHint field="instrumentalz.key" value={key} onUse={setKey} />
          </label>
          <label className="text-sm text-white/70">Length
            <select data-memo="own" className="neon-input mt-1 w-full" value={len?.key || ""} onChange={(e) => setLength(e.target.value)}>
              {/* A shell has nothing to upgrade to or buy, so it lists only what can be made there. */}
              {lengths.filter((l) => !IN_SHELL || (l.allowed !== false && (!l.written || l.can_run))).map((l) => (
                <option key={l.key} value={l.key} disabled={l.allowed === false}>
                  {l.label}{l.key === "song" ? ` (${l.bars} bars)` : ""}{l.allowed === false ? ` — ${TIER_LABEL[l.plan] || "upgrade"}` : ""}
                </option>
              ))}
            </select>
          </label>
        </div>
        {len?.written && (
          <div className="space-y-1 rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-white/70">
            <p>About {pieceTime(len.bars, bpm)} at {bpm} BPM · {sectionLine(len.sections)}</p>
            {s.length_note && <p className="text-white/55">{s.length_note}</p>}
          </div>
        )}
        {!IN_SHELL && lengths.some((l) => l.allowed === false) && (
          <p className="text-[11px] text-white/60">Your plan writes up to {openLengths[openLengths.length - 1]?.bars} bars.{" "}
            <button className="re-link" onClick={() => goToSpot("membershipz", "membershipz-plans")}>
              {[...new Set(lengths.filter((l) => l.allowed === false).map((l) => l.plan))].map((t) => {
                const mine = lengths.filter((l) => l.plan === t);
                return `${TIER_LABEL[t] || t}: ${mine.map((l) => l.label.toLowerCase()).join(", ")}`;
              }).join(" · ")}</button></p>
        )}
        {!bpmOk && <p role="alert" className="text-xs text-mcz-ember">BPM has to be between {lo} and {hi}.</p>}
        {/* Pick the key by its note and its mode. Both are the server's own names
            (keyChoices), and a pair it does not list is never offered (modesFor).
            The mood line beneath is the same keyMood the flat list below sets. */}
        {s?.keys?.length > 0 && (() => {
          const { roots, modes } = keyChoices(s.keys);
          const cur = splitKey(key);
          const modeNow = modesFor(s.keys, cur.root).includes(cur.mode) ? cur.mode : (modesFor(s.keys, cur.root)[0] || cur.mode);
          const pickNote = (root) => {
            const ok = modesFor(s.keys, root);
            const mode = ok.includes(modeNow) ? modeNow : ok[0];
            if (mode) setKey(keyFor(s.keys, root, mode));
          };
          return (
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm text-white/70">Note
                <select data-memo="own" aria-label="Key note" className="neon-input mt-1 w-full" value={cur.root} onChange={(e) => pickNote(e.target.value)}>
                  {roots.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </label>
              <label className="text-sm text-white/70">Mode
                <select data-memo="own" aria-label="Key mode" className="neon-input mt-1 w-full" value={modeNow}
                  onChange={(e) => { const k = keyFor(s.keys, cur.root, e.target.value); if (k) setKey(k); }}>
                  {modesFor(s.keys, cur.root).map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </label>
            </div>
          );
        })()}
        {keyMood && <p className="text-sm italic text-white/70">{keyNow?.emoji ? `${keyNow.emoji} ` : ""}“{keyMood}”{keyNow?.moods?.length ? <span className="not-italic text-white/50"> · {keyNow.moods.join(", ")}</span> : null}</p>}

        {/* Every key's mood, for everybody. Picking a key from a bare list of 24
            names is a guess; this makes the free way a scan. Searching them by
            mood is the StatZ convenience on top, below. */}
        {s?.keys?.length > 0 && (
          <div className="space-y-1">
            <p className="text-[11px] text-white/60">Every key and its mood — tap one to pick it.</p>
            <ul className="max-h-60 space-y-0.5 overflow-y-auto rounded-xl border border-white/10 bg-white/5 p-1">
              {s.keys.map((k) => (
                <li key={k.key}>
                  <button onClick={() => setKey(k.key)} aria-pressed={key === k.key}
                    className={`block w-full rounded-lg px-2 py-1 text-left text-sm ${key === k.key
                      ? "bg-mcz-cyan/15 text-white" : "text-white/70 hover:bg-white/10"}`}>
                    <span className="font-semibold">{k.emoji ? `${k.emoji} ` : ""}{k.key}</span> <span className="text-white/55">— {k.mood}</span>
                    {k.moods?.length ? <span className="mt-0.5 block text-[11px] text-white/50">{k.moods.join(" · ")}</span> : null}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {s?.mood_search ? (
          <div data-tour="instrumental-mood" className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-3">
            {!IN_SHELL && <StatzSample what="Searching keys by mood" />}
            <div className="flex gap-2">
              <input className="neon-input flex-1" placeholder="Find a key by mood — dark, hopeful, heartbroken…"
                aria-label="Find a key by mood"
                value={mood} onChange={(e) => setMood(e.target.value)} onKeyDown={(e) => e.key === "Enter" && searchMood()} />
              <button className="re-btn !w-auto px-3" onClick={searchMood} aria-label="Search keys by mood"><Search size={16} /></button>
            </div>
            {moodHits && (moodHits.length ? moodHits.slice(0, 6).map((h) => (
              <button key={h.key} onClick={() => setKey(h.key)}
                className="block w-full rounded-lg px-2 py-1 text-left text-sm hover:bg-white/10">
                <span className="font-semibold">{h.key}</span> <span className="text-white/55">— {h.mood}</span>
              </button>
            )) : <p className="text-xs text-white/50">No key matches that mood — try another word.</p>)}
          </div>
        ) : s && !IN_SHELL && (
          <div data-tour="instrumental-mood" className="space-y-1">
            <StatzSample what="Searching keys by mood" />
          </div>
        )}

        <textarea className="neon-input min-h-20 w-full" maxLength={cl.limit} placeholder="Anything else? (optional)"
          aria-label="Anything else?" value={brief} onChange={(e) => setBrief(cl.clamp(e.target.value))} />
        {IN_SHELL ? (
          // CharLimit's upgrade link goes to MembershipZ, which a shell does not have.
          cl.ready && !cl.unlimited && (
            <p className={`text-[11px] ${cl.state(brief) === "ok" ? "text-white/50" : cl.state(brief) === "near" ? "text-mcz-gold" : "text-mcz-ember"}`}>
              {brief.length.toLocaleString()} / {cl.limit.toLocaleString()}{cl.state(brief) === "full" && " · limit reached"}
            </p>
          )
        ) : <CharLimit cl={cl} value={brief} />}

        <PriorityDials medium="instrumental" value={prio} onChange={setPrio} disabled={busy} />
        <InspirationRef value={insp} onChange={setInsp} disabled={busy} />

        <div className="flex flex-wrap items-center gap-3">
          {/* Live only once the price is known and the run can be paid for: with
              no answer from the server there is no price to have stated. */}
          <button className="neon-btn-primary !w-auto px-5"
                  disabled={busy || !picked.length || !bpmOk || !s || !s.configured || !priced.can_run} onClick={compose}>
            {busy ? <Loader2 className="animate-spin" size={16} /> : <Music size={16} />} Compose {len?.key === "song" ? "the song" : "it"}
          </button>
          <RunPrice s={priced} noun="compositions" inShell={IN_SHELL} failed={!s && !!err} onRetry={load} />
          <span className="text-[11px] text-white/55">
            An answer that isn't usable isn't charged. If only some of the parts you asked for come back, it says which are missing and whether that run was charged.
          </span>
          <RunClock running={busy} budgetSeconds={budgetOf(priced)} what={len?.written ? "Writing the sections" : "Composing"} />
        </div>
        {s?.royalty_rule && (IN_SHELL ? <p className="text-xs text-white/50">{shellRoyaltyLine("loop", s.royalty_rule)}</p>
          : <p className="text-xs text-white/50">{s.royalty_rule}</p>)}
        {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
      </div>

      {work && (
        <div key={work.id} className="mcz-reveal neon-frame space-y-3 p-4">
          <h3 className="font-semibold">{work.genre ? genreLabel(work.genre) : "Instrumental"} · {work.key} · {work.bpm} BPM · {work.bars} bars ({pieceTime(work.bars, work.bpm)})</h3>
          <p className="text-xs text-white/50">{work.tracks.map((t) => `${labelOf(t.instrument)} (${t.notes.length} notes)`).join(" · ")}</p>
          {work.sections?.length > 0 && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Preview from a section">
              {work.sections.map((x, i) => (
                <button key={x.start} className="pill text-[11px]" disabled={rendering} onClick={() => play(i)} title={`Preview from bar ${x.start + 1}`}>
                  ▶ {x.name} <span className="text-white/50">{x.bars}</span></button>
              ))}
            </div>
          )}
          {/* What did not come back, and whether the run was charged: the loop is
              usable either way, so nothing else would ever say a part is absent. */}
          {missing && (
            <p role="status" className="rounded-lg bg-mcz-gold/10 px-3 py-2 text-xs text-mcz-gold">
              {missing}{justMade && <> {chargeLine(run)}</>}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            {playing
              ? <button className="re-btn !w-auto px-4" onClick={stop}><Square size={14} /> Stop</button>
              : <button className="re-btn !w-auto px-4" onClick={() => play()} disabled={rendering}>{rendering ? <><Loader2 size={14} className="animate-spin" /> Rendering the sound…</> : <><Play size={14} /> Preview</>}</button>}
            <label className="flex items-center gap-1.5 text-xs text-white/70" title="The synth engine plays each part through a patch (rendered on your device, free). Plain is the quick sketch.">
              Sound
              <select className="neon-input !w-auto !py-1" data-nomemo="true" value={synth} onChange={(e) => setSynth(e.target.value)} aria-label="Preview sound">
                <option value="on">Synth</option><option value="off">Plain sketch</option>
              </select>
            </label>
            <button className="re-btn !w-auto px-4" onClick={download}><Download size={14} /> Download .mid</button>
            {!IN_SHELL && (
              <span className="flex items-center gap-1.5">
                <button className="re-btn !w-auto px-4" onClick={openInDaw}
                  title="Opens the .mid in that DAW's MIDI window: pick an instrument per part, then record over it — free">
                  Open in <span className="text-emerald-300">free</span></button>
                <select data-memo="own" className="neon-input !w-auto !py-1 text-xs" aria-label="DAW to open it in" value={daw} onChange={(e) => setDaw(e.target.value)}>
                  {DAW_CHOICES.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                </select>
              </span>
            )}
          </div>
          {toDaw && <p className="text-xs text-white/60">{toDaw}</p>}
          <p className="text-[11px] text-white/55">The preview plays each part through the synth engine (piano and organ are still basic voices). Opening it in a DAW keeps those sounds and lets you change them per part.</p>
          {!IN_SHELL && pct != null && <UseIn source="instrumental" sourceId={work.id} pct={pct} />}
        </div>
      )}

      {s?.works?.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-white/70">Your pieces</h3>
          {s.works.map((w) => (
            <button key={w.id} onClick={() => { stop(); setWork(w); }}
              className="block w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left text-sm hover:border-white/30">
              {w.genre ? genreLabel(w.genre) : "Instrumental"} <span className="text-white/60">— {w.key}, {w.bpm} BPM, {w.bars} bars</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
