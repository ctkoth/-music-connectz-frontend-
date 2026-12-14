// The Chord strips window — FormulaWon's Smart Instruments. One big strip per chord of the key: tap it and the chord sounds. Press Record,
// tap the strips in time, and the chords you tapped (snapped to the beat) become a keys part, with a root bass under it if you like.
// strips.js is the rule (pure, tested); the sound is the Songwriter's synth. Free, made on this device, nothing uploaded.
import { useEffect, useRef, useState } from "react";
import { Circle, Send, Square } from "lucide-react";
import { KEYS, MODES, cleanSong } from "./chords.js";
import { noteHz } from "./rack.js";
import { synthNote } from "./chords.js";
import { KEYS_STYLES, BUSY, HARD, renderEvents } from "./players.js";
import { eventsFromTaps, stripChords, totalBeats, withLengths } from "./strips.js";

const SONG = (app) => `mcz_song_${app}`;
const readSong = (app) => { try { return cleanSong(JSON.parse(localStorage.getItem(SONG(app)) || "null")); } catch { return cleanSong(null); } };

export default function ChordStrips({ app, daw, bpm, busy, onSend }) {
  const base = readSong(app);
  const [key, setKey] = useState(base.key);
  const [mode, setMode] = useState(base.mode);
  const [style, setStyle] = useState("block");
  const [level, setLevel] = useState({ busy: 0, hard: 1 });
  const [bass, setBass] = useState(true);
  const [rec, setRec] = useState(null);                 // { t0, taps: [{ ms, degree }] } while recording
  const [take, setTake] = useState(null);               // the finished take: events with lengths
  const [beat, setBeat] = useState(0);
  const [lit, setLit] = useState(0);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const ctxRef = useRef(null);
  const chords = stripChords(key, mode);

  useEffect(() => { if (!rec) return undefined; const id = window.setInterval(() => setBeat(((performance.now() - rec.t0) / 1000) * bpm / 60), 100); return () => window.clearInterval(id); }, [rec, bpm]);
  useEffect(() => () => { ctxRef.current?.close().catch(() => {}); ctxRef.current = null; }, []);

  const sound = async (c) => {
    try {
      const ctx = ctxRef.current || (ctxRef.current = new (window.AudioContext || window.webkitAudioContext)());
      if (ctx.state !== "running") await ctx.resume();
      const out = ctx.createGain(); out.gain.value = 0.8; out.connect(ctx.destination);
      const t = ctx.currentTime + 0.01;
      for (const m of c.notes) synthNote(ctx, out, { hz: noteHz(m + 12), type: "triangle", t, dur: 1.4, peak: 0.12, attack: 0.006, release: 0.9 });
      if (bass) synthNote(ctx, out, { hz: noteHz(c.root - 12), type: "sawtooth", t, dur: 1.2, peak: 0.25, attack: 0.01, release: 0.2, cutoff: 600 });
    } catch (e) { setErr(e.message || "This browser couldn't play the chord."); }
  };
  const tap = (c) => {
    setErr(""); setLit(c.degree); window.setTimeout(() => setLit(0), 180);
    sound(c);
    if (rec) setRec((r) => ({ ...r, taps: [...r.taps, { ms: performance.now() - r.t0, degree: c.degree }] }));
  };
  const start = () => { setTake(null); setErr(""); setBeat(0); setRec({ t0: performance.now(), taps: [] }); };
  const stop = () => {
    const r = rec; setRec(null); if (!r) return;
    const ev = withLengths(eventsFromTaps(r.taps, { bpm, startMs: 0, quant: 1 }));
    setTake(ev.length ? ev : null);
    if (!ev.length) setErr("No chords were tapped, so there is nothing to send. Press Record, then tap the strips.");
  };
  const send = async () => {
    if (!take) return;
    setErr(""); setSending(true);
    try {
      const events = take.map((e) => ({ ...e, chord: chords[e.degree - 1] }));
      const buf = await renderEvents(events, { bpm, total: totalBeats(take), style, busy: level.busy, hard: level.hard, bass, rate: daw.sampleRate() });
      await onSend(daw.toWav(buf, 24), `Chord strips — ${KEYS[key]} ${MODES[mode].label.toLowerCase()} · ${take.map((e) => chords[e.degree - 1].name).join(" ")}.wav`);
    } catch (e) { setErr(e.message || "Couldn't render that."); } finally { setSending(false); }
  };

  return (
    <section className="space-y-3 rounded-xl border border-white/10 bg-black/40 p-3" aria-label="Chord strips" data-tour="daw-strips">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <label className="flex items-center gap-1 text-white/70">Key
          <select className="neon-input !w-auto !py-1.5" data-nomemo="true" value={key} onChange={(e) => setKey(Number(e.target.value))}>{KEYS.map((k, i) => <option key={k} value={i}>{k}</option>)}</select></label>
        <div className="flex overflow-hidden rounded-lg border border-white/15" role="radiogroup" aria-label="Major or minor">
          {Object.entries(MODES).map(([k, m]) => <button key={k} type="button" role="radio" aria-checked={mode === k} onClick={() => setMode(k)} className={`px-3 py-1.5 ${mode === k ? "bg-mcz-cyan/25 text-white" : "text-white/60"}`}>{m.label}</button>)}
        </div>
        <label className="flex items-center gap-1 text-white/70">Play as
          <select className="neon-input !w-auto !py-1.5" data-nomemo="true" value={style} onChange={(e) => setStyle(e.target.value)}>{Object.entries(KEYS_STYLES).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</select></label>
        <label className="flex items-center gap-1 text-white/70">Busy
          <select className="neon-input !w-auto !py-1.5" data-nomemo="true" value={level.busy} onChange={(e) => setLevel((l) => ({ ...l, busy: Number(e.target.value) }))}>{BUSY.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}</select></label>
        <label className="flex items-center gap-1 text-white/70">Hard
          <select className="neon-input !w-auto !py-1.5" data-nomemo="true" value={level.hard} onChange={(e) => setLevel((l) => ({ ...l, hard: Number(e.target.value) }))}>{HARD.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}</select></label>
        <label className="flex items-center gap-1 text-white/70"><input type="checkbox" checked={bass} onChange={(e) => setBass(e.target.checked)} /> Bass under it</label>
      </div>

      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7" role="group" aria-label="Chord strips">
        {chords.map((c) => (
          <button key={c.degree} type="button" onClick={() => tap(c)} aria-label={`Play ${c.name}`}
                  className={`flex h-28 flex-col items-center justify-center rounded-xl border text-center transition ${lit === c.degree ? "border-mcz-cyan bg-mcz-cyan/30" : "border-white/15 bg-white/5"}`}>
            <span className="text-lg font-bold text-white">{c.name}</span>
            <span className="text-[10px] text-white/60">{c.roman}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        {!rec
          ? <button type="button" className="re-btn !w-auto px-3" onClick={start}><Circle size={12} className="text-mcz-ember" /> Record chords</button>
          : <button type="button" className="re-btn !w-auto px-3" onClick={stop}><Square size={12} className="fill-mcz-ember text-mcz-ember" /> Stop · beat {Math.floor(beat) + 1} · {rec.taps.length} tapped</button>}
        {take && <button type="button" className="neon-btn-primary !w-auto px-3" disabled={sending || !!busy} onClick={send}><Send size={13} /> {sending ? "Rendering…" : `Send ${take.length} chord${take.length === 1 ? "" : "s"} to Tracks`}</button>}
        {take && <span className="text-white/60">{take.map((e) => chords[e.degree - 1].name).join(" · ")} · {totalBeats(take) / 4} bar{totalBeats(take) === 4 ? "" : "s"} at {bpm} BPM</span>}
      </div>
      <p className="text-[11px] text-white/60"><span className="text-emerald-300">Free.</span> Tap a strip to hear it. Press Record and tap in time: each tap snaps to the nearest beat and holds until the next chord, then Send to Tracks puts the part on its own track at the playhead. There is no click while you record yet, so count the beats on the readout. Made on your device; nothing is uploaded or charged.</p>
      {err && <p className="text-xs text-mcz-ember">{err}</p>}
    </section>
  );
}
