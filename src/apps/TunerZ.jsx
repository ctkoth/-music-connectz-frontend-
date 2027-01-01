import { useEffect, useRef, useState } from "react";
import {
  tuneVerdict, IN_TUNE_CENTS, A4_DEFAULT, A4_MIN, A4_MAX, clampA4, stringFreq, centsFrom, nearestString,
  INSTRUMENTS, tuningOf, detectorFloorHz,
} from "../tuning.js";
import { autoCorrelate, PITCH_MIN_HZ } from "../pitch.js";
import { Mic, MicOff, Volume2 } from "lucide-react";
import { api } from "../api.js";
import { listen, tell } from "../desk.js";
import { onHandoff } from "../handoff.js";
import SingScale from "../components/SingScale.jsx";
import { openInput } from "../inputChoice.js";


// Frequency -> note name, octave and cents, computed the same way
// apps/economy/take_analyzer.freq_to_note does it on the server.
//
// What was here compared the raw frequency against a table of OCTAVE-ZERO
// notes (C 16.35Hz .. B 30.87Hz) by linear distance. For any pitch a person
// can actually sing, the nearest entry in that table is always B0 — so the
// tuner named every note "B" and reported cents in the thousands, which the
// needle pinned and which made drill accuracy (100 - |cents| * 2) permanently
// zero. It was not imprecise; it never worked.
//
// Doing the arithmetic instead of searching a table also means the tuner and
// the take analyser cannot disagree about what note somebody sang, which they
// necessarily did while one used a table and the other used logarithms.
const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const A4_HZ = 440;

function findClosestNote(frequency, a4 = A4_HZ) {
  if (!frequency || frequency <= 0) return null;
  const semitonesFromA4 = 12 * Math.log2(frequency / a4);
  const semitone = Math.round(semitonesFromA4);
  const cents = Math.round(100 * (semitonesFromA4 - semitone));

  const index = ((semitone + 9) % 12 + 12) % 12;
  const octave = 4 + Math.floor((semitone + 9) / 12);
  const exact = a4 * Math.pow(2, semitone / 12);

  return {
    note: NOTE_NAMES[index],
    octave,
    name: `${NOTE_NAMES[index]}${octave}`,
    freq: exact,
    detectedFreq: frequency,
    cents,
  };
}

function TunerZ() {
  // Which note is being drilled, and where it came from.
  //
  // A handoff, not the URL. Tabs here switch WITHOUT navigating, so
  // `window.location.search` never changes once the app is loaded — reading
  // the drill out of it meant the drill only ever armed if somebody pasted a
  // link, which nothing in the app produces. The URL is still read once as
  // the seed, so a pasted link keeps working.
  const [drill, setDrill] = useState(() => {
    const p = new URLSearchParams(window.location.search);
    const note = p.get("note");
    if (!note) return null;
    return {
      note,
      freq: p.get("freq") ? parseFloat(p.get("freq")) : null,
      cents: p.get("cents") ? parseInt(p.get("cents"), 10) : null,
      key: p.get("key") || null,
      bpm: p.get("bpm") ? parseInt(p.get("bpm"), 10) : null,
    };
  });

  useEffect(() => {
    const arm = (d) => d?.note && setDrill({
      note: d.note,
      freq: d.freq != null ? Number(d.freq) : null,
      cents: d.cents != null ? Number(d.cents) : null,
      key: d.key || null,
      bpm: d.bpm != null ? Number(d.bpm) : null,
    });
    // onHandoff takes on mount as well as on a later handoff, so this covers
    // both arriving from PostZ and being handed a note while already open.
    return onHandoff("tunerz", arm);
  }, []);

  const drillNote = drill?.note || null;
  const drillFreq = drill?.freq ?? null;
  const drillCentsOff = drill?.cents ?? null;
  const drillKey = drill?.key || null;
  const drillBpm = drill?.bpm ?? null;
  const isDrillMode = !!drillNote;

  const [isListening, setIsListening] = useState(false);
  const [frequency, setFrequency] = useState(0);
  const [note, setNote] = useState(null);
  const [instrument, setInstrument] = useState("guitar");
  const [tuningKey, setTuningKey] = useState("standard");
  const [pinned, setPinned] = useState(null);      // a string the player chose; null means "follow what I play"
  const [a4, setA4] = useState(A4_DEFAULT);
  const toneRef = useRef(null);
  const [accuracy, setAccuracy] = useState(0);
  const [drillAccuracy, setDrillAccuracy] = useState(0);
  const [drillHistory, setDrillHistory] = useState([]);
  // A drill that silently failed to save is the bug class this repo has
  // shipped twice: the handler reports the REAL error rather than answering
  // "saved" on a failure.
  const [saveErr, setSaveErr] = useState("");
  const [historyStale, setHistoryStale] = useState(0);
  const [showHistory, setShowHistory] = useState(false);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const streamRef = useRef(null);
  const animationFrameRef = useRef(null);
  const dataArrayRef = useRef(null);
  const sessionStartRef = useRef(null);
  const lastFrequencyRef = useRef(0);
  // The detect loop is one closure for the whole listen, so what it reads that can change (the tuning's lowest note, the
  // reference pitch) has to come from refs, not state.
  const lastReadRef = useRef(0);
  const listeningRef = useRef(false);   // the loop's own "keep going", because state is stale inside it (see startListening)
  const floorRef = useRef(55);
  const a4Ref = useRef(A4_DEFAULT);

  // A reference tone for a string: a plain sine for a second and a half, faded so it does not click. Needs no microphone.
  const playTone = (freq) => {
    if (!(freq > 0)) return;
    try {
      if (!toneRef.current) toneRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = toneRef.current;
      ctx.resume();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine"; osc.frequency.value = freq;
      const t = ctx.currentTime;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 1.55);
    } catch { /* no audio here: the tuner still works */ }
  };
  useEffect(() => () => { if (toneRef.current) toneRef.current.close(); }, []);

  const startListening = async () => {
    try {
      // A tuner wants the raw sound. The browser's default voice processing (echo cancellation, noise suppression, automatic
      // gain) includes a high-pass filter that removes a bass's low strings and moves the level under the player's hands.
      const stream = await openInput({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      streamRef.current = stream;

      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = audioContext;

      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 8192;   // a 41 Hz string needs two or three periods in the window: that is 2,600+ samples past the longest lag

      source.connect(analyser);
      analyserRef.current = analyser;
      dataArrayRef.current = new Float32Array(analyser.fftSize);

      sessionStartRef.current = Date.now();
      lastFrequencyRef.current = 0;
      // detectPitch is this render's closure, where isListening is still false: it used to return on its first line and the
      // loop never started, so the tuner never read a note. The loop asks a ref instead.
      listeningRef.current = true;
      setIsListening(true);
      detectPitch();
    } catch (err) {
      console.error("Microphone access denied:", err);
    }
  };

  // The recording desk: a take needs the microphone, so the tuner gives it back.
  const stopNow = useRef(null);
  useEffect(() => { tell("tunerz", { on: isListening }); }, [isListening]);
  useEffect(() => { const off = listen("quiet", (who) => { if (who === "tunerz" && listeningRef.current) stopNow.current?.(); }); return () => { off(); tell("tunerz", null); }; }, []);

  const stopListening = stopNow.current = async () => {
    listeningRef.current = false;
    setIsListening(false);
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }

    if (isDrillMode && drillNote && sessionStartRef.current) {
      const durationSeconds = Math.round((Date.now() - sessionStartRef.current) / 1000);
      const finalFreq = lastFrequencyRef.current;
      const finalNote = finalFreq > 0 ? findClosestNote(finalFreq, a4Ref.current) : null;
      const finalCentsOff = finalNote ? finalNote.cents : null;

      try {
        await api("/api/economy/tunerz/drills/", {
          method: "POST",
          body: {
            weak_note: drillNote,
            original_frequency: drillFreq,
            original_cents_off: drillCentsOff,
            accuracy_percent: Math.round(drillAccuracy),
            duration_seconds: durationSeconds,
            final_frequency: finalFreq || null,
            final_cents_off: finalCentsOff,
            key_context: drillKey,
            bpm_context: drillBpm,
          },
        });
        setHistoryStale((n) => n + 1);
      } catch (err) {
        setSaveErr(err.message || "That drill didn't save.");
      }
    }

    setFrequency(0);
    setNote(null);
  };

  const detectPitch = () => {
    if (!analyserRef.current || !listeningRef.current) return;

    // About 20 readings a second is plenty for a needle, and the bigger window a low string needs would cost a phone too much at 60.
    const nowMs = performance.now();
    if (nowMs - lastReadRef.current < 50) { animationFrameRef.current = requestAnimationFrame(detectPitch); return; }
    lastReadRef.current = nowMs;

    analyserRef.current.getFloatTimeDomainData(dataArrayRef.current);
    const detectedFreq = autoCorrelate(dataArrayRef.current, audioContextRef.current.sampleRate, floorRef.current);

    if (detectedFreq > -1) {
      setFrequency(detectedFreq);
      lastFrequencyRef.current = detectedFreq;
      const closestNote = findClosestNote(detectedFreq, a4Ref.current);
      setNote(closestNote);
    } else {
      setFrequency(0);
      setNote(null);
    }

    animationFrameRef.current = requestAnimationFrame(detectPitch);
  };

  // The strings of the chosen tuning, at the chosen reference pitch.
  const chromatic = instrument === "chromatic";
  const tuning = tuningOf(instrument, tuningKey);
  const strings = tuning.notes.map((n) => ({ string: n.replace(/\d/, ""), name: n, freq: stringFreq(n, a4) }));
  floorRef.current = detectorFloorHz(tuning.notes, a4);
  a4Ref.current = a4;
  // Auto follows the string you are nearest to; pressing a string pins it. Cents are measured against THAT string — the
  // sign is the same as everywhere else (above is sharp).
  const autoIdx = !chromatic && frequency > 0 ? nearestString(frequency, strings.map((x) => x.freq)) : null;
  const activeIdx = pinned != null && strings[pinned] ? pinned : autoIdx;
  const activeString = activeIdx != null ? strings[activeIdx] : null;

  // In drill mode, use the target frequency from coach feedback
  const targetFreq = isDrillMode ? drillFreq : chromatic ? note?.freq : activeString?.freq;

  // Calculate deviation from target
  const toTarget = !isDrillMode && !chromatic && activeString && frequency > 0 ? centsFrom(frequency, activeString.freq) : null;
  const deviation = toTarget != null ? Math.round(toTarget) : note ? note.cents : 0;
  const deviationPercent = Math.max(-50, Math.min(50, deviation / 2));

  useEffect(() => {
    const acc = isDrillMode && frequency > 0 ? Math.max(0, 100 - Math.abs(deviation) * 2) : 0;
    setDrillAccuracy(acc);
  }, [isDrillMode, frequency, deviation]);

  useEffect(() => {
    return () => {
      if (isListening) stopListening();
    };
  }, []);

  useEffect(() => {
    let live = true;
    const q = isDrillMode ? `?note=${encodeURIComponent(drillNote)}` : "";
    api(`/api/economy/tunerz/drills/${q}`)
      .then((d) => { if (live) setDrillHistory(Array.isArray(d) ? d : (d?.drills || [])); })
      .catch(() => { if (live) setDrillHistory([]); });
    return () => { live = false; };
  }, [isDrillMode, drillNote, historyStale]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 p-8">
      <div className="mx-auto max-w-2xl">
        {/* Header */}
        <div data-tool-title className="mb-12 text-center">
          <h1 className="mb-2 text-5xl font-bold text-white">TunerZ</h1>
          <p className="text-lg text-slate-400">
            {isDrillMode ? "Practice drill from coach feedback" : "(instrument tuner)"}
          </p>
        </div>

        {/* Drill Context */}
        {isDrillMode && (
          <div data-tour="tunerz-drill"
               className="mb-8 rounded-xl bg-gradient-to-r from-cyan-500/20 to-emerald-500/20 border border-cyan-500/50 p-6">
            <div className="text-center">
              <div className="text-sm text-slate-400 mb-2">Coach said you were:</div>
              <div className="text-3xl font-bold text-cyan-400 mb-3">{drillNote} {drillCentsOff && `(${Math.abs(drillCentsOff)}¢ ${drillCentsOff < 0 ? 'flat' : 'sharp'})`}</div>
              {drillKey && <div className="text-sm text-slate-300 mb-2">Key: {drillKey}</div>}
              {drillBpm && <div className="text-sm text-slate-300">Song tempo: {drillBpm} BPM</div>}
            </div>
          </div>
        )}

        {saveErr && (
          <div className="mb-4 rounded-lg border border-mcz-ember/40 bg-mcz-ember/10 px-4 py-2 text-sm text-mcz-ember">
            {saveErr}
          </div>
        )}

        {/* Microphone Control */}
        {/* Third copy of the same MetZ/DrumZ row. "Start Listening" is a
            wider label than "Play", so this one broke at 320px even after
            the other two were fixed — found by walking all 42 tabs rather
            than the six a spot check had named. */}
        <div className="mb-8 flex flex-wrap justify-center gap-4" data-tour="tunerz-tuner">
          <button
            onClick={startListening}
            disabled={isListening}
            className="flex min-h-[4.5rem] flex-1 items-center justify-center gap-3 rounded-2xl bg-emerald-500 px-6 py-4 text-lg font-bold text-white transition-all hover:bg-emerald-600 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Mic size={30} /> Start Listening
          </button>
          <button
            onClick={stopListening}
            disabled={!isListening}
            className="flex min-h-[4.5rem] flex-1 items-center justify-center gap-3 rounded-2xl bg-mcz-ember px-6 py-4 text-lg font-bold text-white transition-all hover:bg-red-600 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <MicOff size={30} /> Stop
          </button>
        </div>

        {/* Listening Status */}
        <div className="mb-8 text-center">
          <div className="inline-block rounded-full bg-slate-700/50 px-4 py-2">
            <span className="text-sm text-slate-300">
              {isListening ? (
                <>
                  <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-500"></span>
                  Listening...
                </>
              ) : (
                <>
                  <span className="mr-2 inline-block h-2 w-2 rounded-full bg-slate-500"></span>
                  Ready
                </>
              )}
            </span>
          </div>
        </div>

        {/* Instrument Selection (hidden in drill mode) */}
        {!isDrillMode && (
          <>
            <div className="mb-8 grid gap-4 rounded-xl bg-slate-800/50 p-6 backdrop-blur sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">Instrument</label>
                <select aria-label="Instrument" value={instrument}
                  onChange={(e) => { setInstrument(e.target.value); setTuningKey("standard"); setPinned(null); }}
                  className="w-full rounded bg-slate-700 px-3 py-2 text-white">
                  {Object.entries(INSTRUMENTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">Tuning</label>
                <select aria-label="Tuning" value={tuning.key} disabled={INSTRUMENTS[instrument].tunings.length < 2}
                  onChange={(e) => { setTuningKey(e.target.value); setPinned(null); }}
                  className="w-full rounded bg-slate-700 px-3 py-2 text-white disabled:opacity-60">
                  {INSTRUMENTS[instrument].tunings.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="tunerz-a4" className="block text-sm font-semibold text-slate-300 mb-2">
                  Reference pitch: A4 = {a4} Hz{a4 === A4_DEFAULT ? " (standard)" : ""}
                </label>
                <input id="tunerz-a4" type="range" min={A4_MIN} max={A4_MAX} value={a4}
                  onChange={(e) => setA4(clampA4(e.target.value))} className="w-full cursor-pointer accent-cyan-500" />
                {a4 !== A4_DEFAULT && (
                  <button onClick={() => setA4(A4_DEFAULT)} className="mt-1 text-xs font-semibold text-cyan-300 hover:text-cyan-200">Back to 440</button>
                )}
              </div>
            </div>

            {/* Strings: auto follows what you play. Press one to pin it and hear it; press it again to let go. */}
            {!chromatic && (
              <div className="mb-8 rounded-xl bg-slate-800/50 p-6 backdrop-blur">
                <label className="block text-sm font-semibold text-slate-300 mb-3">
                  Strings {pinned == null ? "(following what you play)" : "(pinned: press it again to follow you)"}
                </label>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {strings.map((st, idx) => (
                    <button key={idx} aria-pressed={pinned === idx}
                      aria-label={`${st.name}${pinned === idx ? ", pinned" : ""}. Press to hear it and tune to it.`}
                      onClick={() => { if (pinned === idx) { setPinned(null); } else { setPinned(idx); playTone(st.freq); } }}
                      className={`rounded py-2 font-semibold transition-all ${
                        activeIdx === idx ? "bg-cyan-500 text-slate-900" : "bg-slate-700 text-slate-200 hover:bg-slate-600"
                      } ${pinned === idx ? "ring-2 ring-white" : ""}`}>
                      {st.string}<span className="block text-[10px] font-normal opacity-70">{st.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Tuner Display */}
        {isListening && (
          <div className="mb-8 rounded-xl bg-slate-800/50 p-8 backdrop-blur">
            {/* Frequency & Note */}
            <div className="mb-8 text-center">
              {!isDrillMode && !chromatic && <div className="text-2xl text-slate-400 mb-2">Target: {activeString ? activeString.name : "play a string"}</div>}
              {note ? (
                <>
                  {/* The note being played, then whether it is in tune or how far off — the two things a
                      tuner is for, for an instrument and for a voice alike. */}
                  <div className="mb-1 text-6xl font-bold text-cyan-400">{note.name}</div>
                  <div className="mb-2 text-[11px] uppercase tracking-widest text-slate-400">Note you're playing</div>
                  <div className="text-lg text-slate-300">
                    Detected: {frequency.toFixed(1)} Hz{targetFreq ? ` | Target: ${targetFreq.toFixed(1)} Hz` : ""}
                  </div>
                  <div className={`text-lg font-semibold ${
                    Math.abs(deviation) <= IN_TUNE_CENTS ? "text-emerald-400" : "text-amber-400"
                  }`}>
                    {(() => {
                      const v = tuneVerdict(deviation);
                      return v.state === "in" ? `✓ ${v.text}` : `${v.state === "sharp" ? "↓" : "↑"} ${v.text} — ${v.action.toLowerCase()}`;
                    })()}
                  </div>

                  {/* Drill mode accuracy */}
                  {isDrillMode && (
                    <div className="mt-4 text-sm text-slate-400">
                      Accuracy: <span className={drillAccuracy > 80 ? "text-emerald-400 font-bold" : "text-amber-400"}>{Math.round(drillAccuracy)}%</span>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-lg text-slate-400">Play a note...</div>
              )}
            </div>

            {/* Tuning Gauge */}
            <div className="relative mb-8 h-12 overflow-hidden rounded-lg bg-slate-700/50">
              <div className="absolute inset-0 flex items-center">
                <div className="h-full w-1/2 bg-gradient-to-r from-slate-700 to-transparent"></div>
                <div className="absolute left-1/2 top-0 h-full w-1 bg-white/30"></div>
                <div className="h-full w-1/2 bg-gradient-to-l from-slate-700 to-transparent"></div>
              </div>

              {/* Drill mode goal marker - show where they were originally off */}
              {isDrillMode && drillCentsOff && (
                <div
                  className="absolute top-0 h-full w-1 bg-purple-400/50 border-l border-purple-300"
                  style={{
                    left: `calc(50% + ${Math.max(-50, Math.min(50, drillCentsOff / 2))}%)`,
                  }}
                  title={`Goal: ${drillCentsOff < 0 ? 'fix flat by' : 'fix sharp by'} ${Math.abs(drillCentsOff)}¢`}
                ></div>
              )}

              {/* Indicator - current detection */}
              <div
                className={`absolute top-0 h-full w-2 transition-all ${
                  Math.abs(deviation) < 5 ? "bg-emerald-500" : "bg-amber-500"
                }`}
                style={{
                  left: `calc(50% + ${deviationPercent}%)`,
                  transform: "translateX(-50%)",
                }}
              ></div>
            </div>

            {/* Deviation Scale */}
            <div className="flex justify-between text-xs text-slate-400">
              <span>Flat</span>
              <span>In Tune</span>
              <span>Sharp</span>
            </div>
          </div>
        )}

        {/* Info */}
        <div className="rounded-lg bg-slate-800/30 p-6 text-center text-sm text-slate-400">
          {isDrillMode ? (
            <>
              <p>The purple line shows where you were flat/sharp in your recording. Hit the green area (in tune) to complete this drill.</p>
              <p className="mt-2">When you're consistently hitting 80%+ accuracy, you've locked it in—move to the next weak note.</p>
            </>
          ) : (
            <>
              <p>Allow microphone access and play a note to see the detected frequency and tuning accuracy.</p>
              <p className="mt-2">The gauge shows how far you are from the target note (±50 cents).</p>
            </>
          )}
        </div>

        <div className="mt-8"><SingScale /></div>

        {/* Drill History */}
        {drillHistory.length > 0 && (
          <div className="mt-8 rounded-xl bg-slate-800/50 p-6 backdrop-blur">
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="w-full text-left font-semibold text-slate-300 mb-4 hover:text-emerald-400 transition-colors"
            >
              {showHistory ? "▼ " : "▶ "} Drill History ({drillHistory.length} attempts)
            </button>
            {showHistory && (
              <div className="space-y-3">
                {drillHistory.map((drill, idx) => (
                  <div key={idx} className="rounded bg-slate-700/50 p-4 text-sm">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <span className="text-cyan-400 font-bold">{drill.weak_note}</span>
                        <span className="text-slate-400 ml-2">{drill.duration_seconds}s</span>
                      </div>
                      <div className={drill.accuracy_percent >= 80 ? "text-emerald-400 font-bold" : "text-amber-400"}>
                        {drill.accuracy_percent}% accuracy
                      </div>
                    </div>
                    {drill.improvement !== null && (
                      <div className="text-slate-300">
                        Improvement: <span className={drill.improvement > 0 ? "text-emerald-400" : "text-slate-400"}>
                          {drill.improvement > 0 ? `+${drill.improvement}¢` : `${drill.improvement}¢`}
                        </span>
                      </div>
                    )}
                    <div className="text-xs text-slate-500 mt-1">
                      {new Date(drill.created_at).toLocaleDateString()} {new Date(drill.created_at).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default TunerZ;
