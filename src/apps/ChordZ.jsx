import { useEffect, useRef, useState } from "react";
import { Play, Volume2 } from "lucide-react";
import { SCALES, scaleNotes, diatonicChords, noteFreq } from "../scales.js";
import { tell } from "../desk.js";
import { onHandoff } from "../handoff.js";
import {
  NOTES, CHORD_TYPES, chordName as nameOf, chordNoteNames, FRETTED, voicings, capoShapeRoot, pianoKeys,
  PROGRESSIONS, progressionIn,
} from "../chords.js";

const INSTRUMENT_LABEL = { guitar: "Guitar", ukulele: "Ukulele", piano: "Piano" };
const midiFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

// A chord box: strings run up the page, frets across it, the way every chord chart is drawn. A shape up the neck says
// which fret it starts at; "x" is a string you leave out and "o" one that rings open. The capo is drawn as the nut's bar.
function FretDiagram({ inst, shape, capo }) {
  const strings = FRETTED[inst].names.length;
  const w = strings === 4 ? 120 : 170, left = 30, gap = (w - 10) / (strings - 1), rows = 5, rowH = 28, top = 34;
  const base = shape.base;
  return (
    <svg viewBox={`0 0 ${w + left} ${top + rows * rowH + 30}`} className="mx-auto h-56 w-auto" role="img"
         aria-label={`Fingering: ${shape.frets.map((f) => (f === "x" ? "muted" : f === 0 ? "open" : `fret ${f}`)).join(", ")}`}>
      {base > 1 && <text x="4" y={top + rowH * 0.65} fill="#94a3b8" fontSize="14" fontWeight="700">{base}fr</text>}
      {base === 1 && <rect x={left} y={top - 4} width={gap * (strings - 1) + 1} height="5" fill={capo ? "#f59e0b" : "#cbd5e1"} />}
      {Array.from({ length: rows + 1 }).map((_, r) => (
        <line key={r} x1={left} x2={left + gap * (strings - 1)} y1={top + r * rowH} y2={top + r * rowH} stroke="#64748b" strokeWidth="1.2" />
      ))}
      {Array.from({ length: strings }).map((_, i) => (
        <line key={i} x1={left + gap * i} x2={left + gap * i} y1={top} y2={top + rows * rowH} stroke="#94a3b8" strokeWidth="1.5" />
      ))}
      {shape.frets.map((f, i) => {
        const x = left + gap * i;
        if (f === "x") return <text key={i} x={x} y={top - 12} textAnchor="middle" fill="#64748b" fontSize="15" fontWeight="700">×</text>;
        if (f === 0) return <circle key={i} cx={x} cy={top - 14} r="5.5" fill="none" stroke="#34d399" strokeWidth="2" />;
        const row = f - base;
        return <circle key={i} cx={x} cy={top + row * rowH + rowH / 2} r="9.5" fill="#06b6d4" stroke="#22d3ee" strokeWidth="2" />;
      })}
      {FRETTED[inst].names.map((nm, i) => (
        <text key={i} x={left + gap * i} y={top + rows * rowH + 18} textAnchor="middle" fill="#94a3b8" fontSize="12">{nm}</text>
      ))}
    </svg>
  );
}

// Two octaves of keys with the chord's notes lit and the root a different colour.
function Keyboard({ root, type }) {
  const keys = pianoKeys(root, type, 2);
  const white = keys.map((k, i) => ({ ...k, i })).filter((k) => !k.black);
  const kw = 22, kh = 90;
  const xOf = (i) => white.findIndex((k) => k.i === i);
  return (
    <svg viewBox={`0 0 ${white.length * kw + 2} ${kh + 6}`} className="mx-auto h-40 w-auto max-w-full" role="img"
         aria-label={`Piano keys for ${nameOf(root, type)}: ${chordNoteNames(root, type).join(" ")}`}>
      {white.map((k, n) => (
        <rect key={k.i} x={1 + n * kw} y="2" width={kw - 1} height={kh} rx="2"
              fill={k.root ? "#f472b6" : k.on ? "#22d3ee" : "#e2e8f0"} stroke="#475569" />
      ))}
      {keys.map((k) => {
        if (!k.black) return null;
        const left = xOf(k.i - 1);
        return <rect key={k.i} x={1 + (left + 1) * kw - kw * 0.3} y="2" width={kw * 0.6} height={kh * 0.6} rx="2"
                     fill={k.root ? "#be185d" : k.on ? "#0891b2" : "#0f172a"} stroke="#020617" />;
      })}
    </svg>
  );
}

function ChordZ() {
  const [rootNote, setRootNote] = useState("C");
  const [chordType, setChordType] = useState("major");
  const [instrument, setInstrument] = useState("guitar");
  const [voicingIdx, setVoicingIdx] = useState(0);
  const [capo, setCapo] = useState(0);
  const [progKey, setProgKey] = useState("pop");
  const [bpm, setBpm] = useState(90);
  const [playingStep, setPlayingStep] = useState(-1);
  const audioContextRef = useRef(null);
  const timersRef = useRef([]);
  const oscillatorsRef = useRef([]);
  // ScaleZ: the notes of the key, from the same root as the chord. Heard on the same audio context.
  const [scaleKey, setScaleKey] = useState("major");
  const notesInKey = scaleNotes(rootNote, scaleKey);
  const chordsInKey = diatonicChords(rootNote, scaleKey);
  const [lit, setLit] = useState(-1);
  // The recording desk offers this key to the song.
  useEffect(() => { tell("chordz", ["major", "minor"].includes(scaleKey) ? { root: rootNote, mode: scaleKey } : null); }, [rootNote, scaleKey]);
  useEffect(() => () => tell("chordz", null), []);
  // The key of a song somebody handed over (from PostZ, the coaches, a DAW bounce or Mix ConnectZ): shown in
  // letters at the very top, and the chord root and scale follow it so everything below is already in that key.
  const [songKey, setSongKey] = useState(null);
  useEffect(() => onHandoff("chordz", (d) => {
    if (!d?.root || !["major", "minor"].includes(d.mode) || !NOTES.includes(d.root)) return;
    setSongKey({ root: d.root, mode: d.mode, label: d.label || null, from: d.from || null });
    setRootNote(d.root); setScaleKey(d.mode); setChordType(d.mode === "minor" ? "minor" : "major");
  }), []);
  useEffect(() => () => { timersRef.current.forEach(clearTimeout); if (audioContextRef.current) audioContextRef.current.close(); }, []);

  const ctx = () => {
    if (!audioContextRef.current) audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    audioContextRef.current.resume();
    return audioContextRef.current;
  };
  const playNotes = (names) => {
    const c = ctx();
    const t0 = c.currentTime;
    // Walk up from the root: a name that comes earlier in the alphabet of the octave than the one before it
    // is in the next octave, so the scale rises instead of jumping back down.
    let octave = 4, prev = -1;
    names.forEach((n, i) => {
      const idx = NOTES.indexOf(n);
      if (prev >= 0 && idx < prev) octave += 1;
      prev = idx;
      const osc = c.createOscillator(); const gain = c.createGain();
      osc.type = "sine"; osc.frequency.value = noteFreq(n, octave);
      const at = t0 + i * 0.45;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.25, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.42);
      osc.connect(gain); gain.connect(c.destination); osc.start(at); osc.stop(at + 0.45);
      setTimeout(() => setLit(names.length === 1 ? -1 : i), i * 450);
    });
    setTimeout(() => setLit(-1), names.length * 450 + 50);
  };

  // What is drawn. With a capo, you play the shape `capo` semitones below the chord you want to HEAR.
  const fretted = instrument !== "piano";
  const shapeRoot = fretted && capo > 0 ? capoShapeRoot(rootNote, capo) : rootNote;
  const shapes = fretted ? voicings(instrument, shapeRoot, chordType) : [];
  const shape = shapes[Math.min(voicingIdx, shapes.length - 1)] || null;
  const chordName = nameOf(rootNote, chordType);
  const pickRoot = (n) => { setRootNote(n); setVoicingIdx(0); };
  const pickType = (t) => { setChordType(t); setVoicingIdx(0); };

  // The notes (as MIDI numbers) a chord sounds. A fretted shape sounds its strings (plus the capo); a piano plays the
  // chord's tones stacked up from the root in the octave above middle C.
  const chordMidis = (root, type, sh) => {
    if (fretted && sh) {
      const open = FRETTED[instrument].open;
      return sh.frets.map((f, i) => (f === "x" ? null : open[i] + f + capo)).filter((m) => m != null);
    }
    const r = NOTES.indexOf(root);
    return chordNoteNames(root, type).map((n) => 60 + ((NOTES.indexOf(n) - r + 12) % 12) + r - (r > 6 ? 12 : 0));
  };
  const sound = (midis, seconds, strum = 0.03) => {
    const c = ctx();
    oscillatorsRef.current.forEach((o) => { try { o.stop(); } catch { /* already stopped */ } });
    oscillatorsRef.current = [];
    const now = c.currentTime;
    midis.forEach((m, i) => {
      const at = now + i * strum;
      const osc = c.createOscillator(), gain = c.createGain();
      osc.type = fretted ? "triangle" : "sine"; osc.frequency.value = midiFreq(m);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.16, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
      osc.connect(gain); gain.connect(c.destination);
      osc.start(at); osc.stop(at + seconds + 0.05);
      oscillatorsRef.current.push(osc);
    });
  };
  const playChord = () => sound(chordMidis(rootNote, chordType, shape), 2);

  // Progressions: the same numerals in the chosen key (major, or minor when the scale below is natural minor).
  const mode = scaleKey === "minor" ? "minor" : "major";
  const prog = PROGRESSIONS.find((p) => p.key === progKey) || PROGRESSIONS[0];
  const progMode = prog.mode;
  const steps = progressionIn(rootNote, progKey);
  const playProgression = () => {
    timersRef.current.forEach(clearTimeout); timersRef.current = [];
    const beat = 60000 / bpm;
    steps.forEach((st, i) => {
      timersRef.current.push(setTimeout(() => {
        setPlayingStep(i);
        const root = fretted && capo > 0 ? capoShapeRoot(st.root, capo) : st.root;
        const sh = fretted ? voicings(instrument, root, st.type)[0] : null;
        sound(chordMidis(st.root, st.type, sh), (beat * 2) / 1000 * 0.95);
      }, i * beat * 2));
    });
    timersRef.current.push(setTimeout(() => setPlayingStep(-1), steps.length * beat * 2));
  };
  const useProgChord = (st) => { setRootNote(st.root); setChordType(st.type); setVoicingIdx(0); };

  const btn = (on, tone = "bg-cyan-500") => `rounded py-2 font-semibold transition-all ${on ? `${tone} text-slate-900` : "bg-slate-700 text-slate-200 hover:bg-slate-600"}`;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 p-3 sm:p-8">
      <div className="mx-auto max-w-3xl">
        {songKey && (
          <div className="mb-4 rounded-xl border border-cyan-500/40 bg-cyan-500/10 p-3 text-center" data-tour="chordz-songkey" role="status">
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-cyan-300">{songKey.from === "project" ? "Your project's key" : "Key of your song · estimated"}</p>
            <p className="mt-1 text-3xl font-extrabold text-white">{songKey.label || `${songKey.root} ${songKey.mode}`}</p>
            <p className="mt-1 flex flex-wrap justify-center gap-1.5">
              {scaleNotes(songKey.root, songKey.mode).map((n, i) => (
                <span key={n} className={`rounded px-2 py-0.5 text-sm font-bold ${i === 0 ? "bg-cyan-400 text-slate-900" : "bg-slate-700 text-slate-100"}`}>{n}</span>
              ))}
            </p>
            <button type="button" className="mt-1 text-[11px] text-slate-400 underline" onClick={() => setSongKey(null)}>Clear</button>
          </div>
        )}
        {/* Header */}
        <div data-tool-title className="mb-6 text-center sm:mb-12">
          <h1 className="mb-2 text-3xl font-bold text-white sm:text-5xl">ChordZ</h1>
          <p className="text-lg text-slate-400">(chord library)</p>
        </div>

        {/* Chord Display */}
        <div className="mb-8 text-center">
          <div className="inline-block rounded-lg bg-gradient-to-r from-cyan-500/20 to-pink-500/20 px-8 py-4 border border-cyan-500/50">
            <div className="text-6xl font-bold text-cyan-400">{chordName}</div>
            <div className="mt-1 text-sm text-slate-300">{chordNoteNames(rootNote, chordType).join(" · ")}</div>
          </div>
        </div>

        {/* Instrument, capo and which fingering */}
        <div className="mb-6 grid gap-4 rounded-xl bg-slate-800/50 p-4 backdrop-blur sm:grid-cols-2 sm:p-6">
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-300">Instrument</label>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(INSTRUMENT_LABEL).map(([k, label]) => (
                <button key={k} aria-pressed={instrument === k} onClick={() => { setInstrument(k); setVoicingIdx(0); }} className={btn(instrument === k)}>{label}</button>
              ))}
            </div>
          </div>
          {fretted && (
            <div>
              <label htmlFor="chordz-capo" className="mb-2 block text-sm font-semibold text-slate-300">Capo</label>
              <select id="chordz-capo" value={capo} onChange={(e) => { setCapo(parseInt(e.target.value)); setVoicingIdx(0); }}
                      className="w-full rounded bg-slate-700 px-3 py-2 text-white">
                <option value={0}>No capo</option>
                {[1, 2, 3, 4, 5, 6, 7].map((c) => <option key={c} value={c}>Fret {c}</option>)}
              </select>
            </div>
          )}
        </div>

        {/* The diagram */}
        <div className="mb-6 rounded-lg bg-slate-700/50 p-4 sm:p-6" data-tour="chordz-diagram">
          {fretted && shape ? (
            <>
              {capo > 0 && (
                <p className="mb-2 text-center text-sm text-amber-300" role="status">
                  Capo on fret {capo}: play the <strong>{nameOf(shapeRoot, chordType)}</strong> shape to hear {chordName}.
                </p>
              )}
              <FretDiagram inst={instrument} shape={shape} capo={capo > 0} />
              <p className="mt-2 text-center text-xs text-slate-400">
                {shape.barre ? "Barre chord: lay one finger across the strings at the lowest fret. " : ""}
                {shape.base > 1 ? `Starts at fret ${shape.base}. ` : ""}
                {shape.frets.map((f) => (f === "x" ? "×" : f)).join(" ")}
              </p>
              {shapes.length > 1 && (
                <div className="mt-3 flex items-center justify-center gap-3 text-sm">
                  <button onClick={() => setVoicingIdx((i) => (i - 1 + shapes.length) % shapes.length)} aria-label="Previous fingering"
                          className="rounded bg-slate-700 px-3 py-1.5 font-semibold text-slate-200 hover:bg-slate-600">‹</button>
                  <span className="text-slate-300">Fingering {Math.min(voicingIdx, shapes.length - 1) + 1} of {shapes.length}</span>
                  <button onClick={() => setVoicingIdx((i) => (i + 1) % shapes.length)} aria-label="Next fingering"
                          className="rounded bg-slate-700 px-3 py-1.5 font-semibold text-slate-200 hover:bg-slate-600">›</button>
                </div>
              )}
            </>
          ) : fretted ? (
            <p className="text-center text-sm text-slate-400">No comfortable fingering for this one on {INSTRUMENT_LABEL[instrument].toLowerCase()}.</p>
          ) : (
            <>
              <Keyboard root={rootNote} type={chordType} />
              <p className="mt-2 text-center text-xs text-slate-400">Pink is the root; blue are the other notes of the chord.</p>
            </>
          )}
        </div>

        {/* Play Button */}
        <div className="mb-8 text-center">
          <button onClick={playChord}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-8 py-4 font-bold text-white transition-all hover:bg-emerald-600 active:scale-95">
            <Volume2 size={20} /> Play Chord
          </button>
        </div>

        {/* Root Note Selection */}
        <div className="mb-8 rounded-xl bg-slate-800/50 p-6 backdrop-blur">
          <label className="mb-4 block text-sm font-semibold text-slate-300">Root Note</label>
          <div className="grid grid-cols-6 gap-2">
            {NOTES.map((note) => (
              <button key={note} onClick={() => pickRoot(note)} className={btn(rootNote === note)}>{note}</button>
            ))}
          </div>
        </div>

        {/* Chord Type Selection */}
        <div className="mb-8 rounded-xl bg-slate-800/50 p-6 backdrop-blur">
          <label className="mb-4 block text-sm font-semibold text-slate-300">Chord Type</label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Object.entries(CHORD_TYPES).map(([key, type]) => (
              <button key={key} onClick={() => pickType(key)}
                className={`rounded py-2 px-3 text-sm font-semibold transition-all ${chordType === key ? "bg-pink-500 text-slate-900" : "bg-slate-700 text-slate-200 hover:bg-slate-600"}`}>
                {type.name}
              </button>
            ))}
          </div>
        </div>

        {/* Progressions: the same numerals in the key of the root above. Press a chord to see it, or play them all. */}
        <div className="mb-8 rounded-xl bg-slate-800/50 p-4 backdrop-blur sm:p-6" data-tour="chordz-progressions">
          <label htmlFor="chordz-prog" className="mb-1 block text-sm font-semibold text-slate-300">Progressions in {rootNote} {progMode === "minor" ? "minor" : "major"}</label>
          <p className="mb-3 text-xs text-slate-400">Pick a progression, press a chord to see how to play it, or play them all. Change the root above to move it to any key.</p>
          <select id="chordz-prog" value={progKey} onChange={(e) => { timersRef.current.forEach(clearTimeout); setPlayingStep(-1); setProgKey(e.target.value); }}
                  className="mb-3 w-full rounded bg-slate-700 px-3 py-2 text-white">
            {PROGRESSIONS.map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}
          </select>
          <div className="mb-3 flex flex-wrap gap-2" role="list" aria-label="Chords in the progression">
            {steps.map((st, i) => (
              <button key={i} role="listitem" onClick={() => useProgChord(st)}
                className={`min-w-[3.75rem] rounded-lg border px-3 py-2 text-center transition-all ${playingStep === i ? "scale-110 border-emerald-300 bg-emerald-400 text-slate-900"
                  : rootNote === st.root && chordType === st.type ? "border-cyan-400 bg-cyan-500/20 text-cyan-200" : "border-slate-600 bg-slate-700/60 text-slate-100 hover:bg-slate-600"}`}>
                <span className="block text-[10px] opacity-70">{st.numeral}</span>
                <span className="block text-base font-bold">{st.name}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={playProgression} className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-600 active:scale-95">
              <Play size={16} /> Play progression
            </button>
            <label className="flex items-center gap-2 text-xs text-slate-300">
              Tempo {bpm} BPM
              <input type="range" min="50" max="160" value={bpm} onChange={(e) => setBpm(parseInt(e.target.value))} aria-label="Progression tempo" className="accent-cyan-500" />
            </label>
          </div>
        </div>

        {/* ScaleZ — the notes of the key, like TunerZ names the note being played. Same root as above. */}
        <div className="mb-8 rounded-xl bg-slate-800/50 p-4 backdrop-blur sm:p-6" data-tour="scalez">
          <label className="mb-1 block text-sm font-semibold text-slate-300">ScaleZ — the notes of the key of {rootNote}</label>
          <p className="mb-3 text-xs text-slate-400">Every note below belongs in {rootNote} {SCALES[scaleKey].name.toLowerCase()}. Tap one to hear it, or play the whole scale.</p>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {Object.entries(SCALES).map(([k, sc]) => (
              <button key={k} onClick={() => setScaleKey(k)}
                      className={`rounded px-2.5 py-1.5 text-xs font-semibold transition-all ${scaleKey === k ? "bg-emerald-500 text-slate-900" : "bg-slate-700 text-slate-200 hover:bg-slate-600"}`}>
                {sc.name}
              </button>
            ))}
          </div>
          <div className="mb-3 flex flex-wrap gap-2" role="list" aria-label={`Notes in ${rootNote} ${SCALES[scaleKey].name}`}>
            {notesInKey.map((n, i) => (
              <button key={`${n}${i}`} role="listitem" onClick={() => playNotes([n])} aria-label={`Play ${n}`}
                      className={`min-w-[2.75rem] rounded-lg border px-3 py-2 text-base font-bold transition-all ${lit === i ? "scale-110 border-emerald-300 bg-emerald-400 text-slate-900"
                        : i === 0 ? "border-cyan-400 bg-cyan-500/20 text-cyan-300" : "border-slate-600 bg-slate-700/60 text-slate-100 hover:bg-slate-600"}`}>
                {n}
              </button>
            ))}
          </div>
          <button onClick={() => playNotes([...notesInKey, notesInKey[0]])}
                  className="mb-3 inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-600 active:scale-95">
            <Volume2 size={16} /> Play the scale
          </button>
          {chordsInKey.length > 0 && (
            <p className="text-xs text-slate-400">Chords in this key: <span className="font-semibold text-slate-200">{chordsInKey.join(" · ")}</span></p>
          )}
        </div>

        {/* Chord Info */}
        <div className="rounded-lg bg-slate-800/30 p-6 text-sm text-slate-400">
          <div className="mb-2 font-semibold text-slate-300">How to read the chord box:</div>
          <ul className="space-y-1">
            <li>• Each dot is a finger on that string and fret; the strings run up the page, lowest on the left</li>
            <li>• A green circle (○) is an open string, and × is a string you leave out</li>
            <li>• "Starts at fret N" means the box begins up the neck, not at the nut</li>
            <li>• Every fingering is built from the chord's own notes, so any root and chord type has one</li>
          </ul>
        </div>

        {fretted && (
          <div className="mt-6 rounded-lg bg-slate-800/20 p-4 text-xs text-slate-500">
            <div className="font-mono">
              Standard {INSTRUMENT_LABEL[instrument].toLowerCase()} tuning (as drawn, left to right): {FRETTED[instrument].names.join(" • ")}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ChordZ;
