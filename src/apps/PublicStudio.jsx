// The studio with no account, at /studio: record a few seconds over a beat, hear it produced, tap through the chains, and join to keep it. It is
// the DAWs' own engine, chains and session, so what a visitor hears is what a member gets, and the take they keep is a real session with their voice
// and the beat on tracks of their own. Nothing is uploaded and nobody is asked for anything before they have heard themselves. Three calls to
// action, one at a time: Record, then tap a sound, then Join free to keep it.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Mic, Play, Square, Upload } from "lucide-react";
import { useAuth } from "../auth/AuthContext.jsx";
import JoinLink from "../components/JoinLink.jsx";
import { createDaw } from "../daw/engine.js";
import { renderBars } from "../daw/rack.js";
import { putSource, saveSession } from "../daw/store.js";
import { handInPlace } from "../handoff.js";
import { setLanding } from "../landing.js";
import { LOGO } from "../logo.js";
import { measureTrack } from "../mastering/multitrack.js";
import { usePageTitle } from "../pageTitle.js";
import { RAP_BEATS, beatOf, patternsFor } from "../rapBeats.js";
import { holdScreen, mediaError, micWords } from "../recorder.js";
import { TRY_CHAINS, takeBars, takeLength, trySession, withChain } from "../studioTry.js";
import { track } from "../track.js";

const SID = () => `try${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
const BEATS = [...RAP_BEATS.filter((b) => b.key !== "click"), { key: "none", name: "No beat", bpm: 90 }];
const about = (id, buf) => ({ id, duration: buf.duration, channels: buf.numberOfChannels, rate: buf.sampleRate, m: measureTrack(Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c)), buf.sampleRate) });

export default function PublicStudio() {
  const { user } = useAuth();
  const daw = useRef(null);
  const [beatKey, setBeatKey] = useState("boombap");
  const [phase, setPhase] = useState("start");       // start | opening | count | rec | mixing | ready
  const [left, setLeft] = useState(0);
  const [err, setErr] = useState("");
  const [chain, setChain] = useState("");
  const [raw, setRaw] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [words, setWords] = useState("");
  const [showWords, setShowWords] = useState(false);
  const session = useRef(null), sid = useRef(""), beats = useRef({}), run = useRef(0), timer = useRef(0), screen = useRef(null), file = useRef(null), out = useRef(null);
  usePageTitle("Record your voice and hear it produced, free", "Record a few seconds in your browser, tap a vocal chain and hear yourself produced. No account and nothing to install. Join free to keep it.");
  useEffect(() => { track("studio_view"); return () => { run.current += 1; clearInterval(timer.current); screen.current?.(); daw.current?.destroy(); daw.current = null; }; }, []);
  const engine = () => (daw.current ||= createDaw());
  const beat = beatOf(beatKey), none = beatKey === "none", bpm = none ? 90 : beat.bpm;

  const beatTrack = useCallback(async () => {
    if (none) return null;
    if (beats.current[beatKey]) return beats.current[beatKey];
    const d = engine(), b = await renderBars(patternsFor(beat, takeBars(bpm)), { bpm, swing: beat.swing, rate: d.context().sampleRate });
    let top = 0; for (let c = 0; c < b.numberOfChannels; c++) for (const v of b.getChannelData(c)) top = Math.max(top, Math.abs(v));
    if (top > 0.794) for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] *= 0.794 / top; }
    const id = `src${SID()}`; d.adopt(id, b);
    return (beats.current[beatKey] = about(id, b));
  }, [beatKey, beat, bpm, none]);

  const play = async (s = session.current, from = 0) => {
    const d = engine(), len = Math.max(...Object.values(s.sources).map((x) => x.duration));
    await d.play({ ...s, loop: { start: 0, end: len, on: true } }, Math.min(from, len - 0.05)); setPlaying(true);
  };
  const stop = () => { daw.current?.stop(); setPlaying(false); };
  // Kept on this device from the first moment there is something to keep, so joining, signing in or closing the tab never loses it.
  const keep = async (s) => { try { await saveSession(sid.current, "arsenal", s); } catch { /* a private window: it can still be heard */ } };
  const ready = async (voice, b, first = "rap_upfront") => {
    const d = engine();
    sid.current = SID();
    session.current = trySession({ beat: b, voice, bpm, chain: first });
    setChain(first); setRaw(false); setPhase("ready"); track("studio_take");
    await play();
    setTimeout(() => out.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    try { await putSource(voice.id, d.toWav(d.buffer(voice.id), 24)); if (b) await putSource(b.id, d.toWav(d.buffer(b.id), 24)); } catch { /* as above */ }
    keep(session.current);
  };

  const record = async () => {
    const mine = ++run.current, d = engine(), gone = () => mine !== run.current;
    setErr(""); stop(); setPhase("opening");
    let stream = null;
    try {
      const b = await beatTrack();
      stream = await d.openMic();
      if (gone()) { stream.getTracks().forEach((t) => t.stop()); return; }
      screen.current = holdScreen();
      const s = b ? trySession({ beat: { ...b }, voice: null, bpm }) : trySession({ beat: null, voice: null, bpm });
      setPhase("count"); await d.countIn(s, 1, 0);
      if (gone()) { stream.getTracks().forEach((t) => t.stop()); return; }
      await d.startRecording(s, 0, { inputs: [{ key: "voice", stream, channel: "both" }] });
      setPhase("rec");
      const end = performance.now() + takeLength(bpm) * 1000;
      timer.current = setInterval(() => { const s2 = (end - performance.now()) / 1000; setLeft(Math.max(0, s2)); if (s2 <= 0) finish(b); }, 100);
    } catch (e) {
      stream?.getTracks().forEach((t) => t.stop()); screen.current?.(); setPhase("start");
      if (!gone()) setErr(e?.name === "NoMediaDevices" ? e.message : micWords(mediaError(e, false).why));
    }
  };
  const finish = async (b) => {
    clearInterval(timer.current); screen.current?.(); setPhase("mixing");
    try {
      const [take] = await engine().stopRecording();
      if (!take || take.empty || take.silent) { setPhase("start"); setErr("The microphone didn't hear anything. Check it isn't muted, then try again, or use a clip you already have."); return; }
      await ready(about(take.id, engine().buffer(take.id)), b === undefined ? await beatTrack() : b);
    } catch { setPhase("start"); setErr("That take didn't come through. Try once more, or use a clip you already have."); }
  };
  const clip = async (f) => {
    if (!f) return;
    setErr(""); stop(); setPhase("mixing");
    try {
      const d = engine(), got = await d.decode(await f.arrayBuffer(), f.name), buf = d.buffer(got.id), n = Math.min(buf.length, Math.round(30 * buf.sampleRate));
      if (n < buf.sampleRate) { setPhase("start"); setErr("That clip is under a second long. Pick a longer one."); return; }
      const cut = d.context().createBuffer(buf.numberOfChannels, n, buf.sampleRate);
      for (let c = 0; c < buf.numberOfChannels; c++) cut.copyToChannel(buf.getChannelData(c).subarray(0, n), c);
      const id = `src${SID()}`; d.adopt(id, cut);
      setBeatKey("none"); await ready(about(id, cut), null, "clean_vocal");
    } catch { setPhase("start"); setErr("That file didn't open here. Try an MP3, WAV or M4A."); }
  };
  const hear = async (key, off = false) => {
    const at = daw.current?.isPlaying() ? daw.current.position() || 0 : 0;
    if (!off) { setChain(key); session.current = withChain(session.current, key); keep(session.current); track("studio_chain"); }
    setRaw(off);
    await play(off ? withChain(session.current, "") : session.current, at);
  };
  // Joined, signed in, or already a member: the same session opens in Arsenal, with the chain on it.
  const carry = () => { stop(); handInPlace("arsenal", { sessionId: sid.current }); setLanding("/arsenal"); track("studio_join"); };
  const again = () => { stop(); setPhase("start"); setErr(""); window.scrollTo({ top: 0, behavior: "smooth" }); };

  const busy = ["opening", "count", "rec", "mixing"].includes(phase), now = TRY_CHAINS.find((c) => c.key === chain);
  const big = "flex w-full items-center justify-center gap-3 rounded-2xl px-6 py-5 text-lg font-extrabold transition active:scale-[0.98] sm:w-auto sm:min-w-[20rem]";
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 pb-40 pt-6 text-white">
      <header className="mb-8 flex items-center justify-between pr-16">
        <Link to="/" className="flex items-center gap-2"><img src={LOGO} alt="" className="h-9 w-9 rounded-xl" /><span className="font-display font-extrabold tracking-tight">Music ConnectZ</span></Link>
        {!user && <Link to="/login" className="text-sm text-white/70 hover:text-white">Sign in</Link>}
      </header>

      {phase !== "ready" && (
        <section className="space-y-5" data-tour="studio-record">
          {!busy && <>
            <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Record your voice.<br /><span className="text-mcz-cyan">Hear it produced.</span></h1>
            <p className="max-w-prose text-white/75">A real studio in your browser, on your phone or computer. Sing or rap for {Math.round(takeLength(bpm))} seconds and hear yourself through a pro vocal chain. No account, nothing to install.</p>
            <div role="radiogroup" aria-label="Beat" className="flex flex-wrap gap-2">
              {BEATS.map((b) => <button key={b.key} type="button" role="radio" aria-checked={beatKey === b.key} onClick={() => setBeatKey(b.key)} className={`rounded-full border px-3.5 py-2 text-sm font-semibold ${beatKey === b.key ? "border-mcz-cyan bg-mcz-cyan/20" : "border-white/20 text-white/75"}`}>{b.name}</button>)}
            </div>
          </>}
          {busy ? (
            <div className="space-y-5 rounded-3xl border border-white/15 bg-black/40 p-6 text-center" role="status" aria-live="polite">
              {phase === "rec" ? <><p className="font-display text-7xl font-extrabold tabular-nums">{Math.ceil(left)}</p><p className="font-bold text-red-300">● Recording. Go!</p></>
                : <p className="flex items-center justify-center gap-2 text-lg font-bold"><Loader2 className="animate-spin" size={20} />{phase === "opening" ? "Allow the microphone…" : phase === "count" ? "Get ready…" : "Producing your take…"}</p>}
              {words.trim() && phase !== "mixing" && <p className="max-h-[42dvh] overflow-y-auto whitespace-pre-line text-left text-2xl font-semibold leading-snug" data-ugc="true" translate="no">{words}</p>}
              {phase === "rec" && <button type="button" onClick={() => finish()} className={`${big} mx-auto bg-red-600`}><Square size={18} fill="currentColor" /> Done</button>}
            </div>
          ) : (
            <>
              <div className="flex flex-col items-start gap-3">
                <button type="button" onClick={record} className={`${big} bg-gradient-to-r from-red-500 to-mcz-ember text-white shadow-[0_0_34px_rgba(255,90,60,0.45)]`}><Mic size={24} /> Record {Math.round(takeLength(bpm))} seconds, free</button>
                <button type="button" onClick={() => file.current?.click()} className="flex items-center gap-2 text-sm font-semibold text-mcz-cyan underline"><Upload size={14} /> Or use a clip you already have</button>
                <input ref={file} type="file" accept="audio/*,video/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; clip(f); }} />
              </div>
              {err && <p role="alert" className="rounded-xl border border-mcz-gold/40 bg-mcz-gold/10 px-3 py-2 text-sm">{err}</p>}
              <div>
                <button type="button" aria-expanded={showWords} onClick={() => setShowWords((v) => !v)} className="text-sm text-white/80 underline">📖 Read your lyrics while you record</button>
                {showWords && <textarea className="neon-input mt-2 min-h-[7rem] w-full text-base" value={words} maxLength={3000} onChange={(e) => setWords(e.target.value)} aria-label="Your lyrics" placeholder="Paste or type them. They stay on the screen, big, while you record." />}
              </div>
              <p className="text-sm text-white/60">Headphones on{none ? " if you have them" : ", so the beat stays out of your take"}. Your voice stays on this device: nothing is uploaded.</p>
            </>
          )}
        </section>
      )}

      {phase === "ready" && (
        <section ref={out} className="space-y-5 scroll-mt-4" data-tour="studio-result">
          <h1 className="font-display text-4xl font-extrabold leading-tight">That's you, {raw ? "with nothing on it." : "produced."}</h1>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => (playing ? stop() : play(raw ? withChain(session.current, "") : session.current))} className="flex items-center gap-2 rounded-full bg-mcz-cyan px-6 py-3 font-extrabold text-black">{playing ? <><Square size={16} fill="currentColor" /> Stop</> : <><Play size={16} fill="currentColor" /> Play</>}</button>
            <div role="radiogroup" aria-label="Before or after" className="flex overflow-hidden rounded-full border border-white/25 text-sm font-bold">
              {[[true, "Before"], [false, "After"]].map(([k, n]) => <button key={n} type="button" role="radio" aria-checked={raw === k} onClick={() => hear(chain, k)} className={`px-4 py-2.5 ${raw === k ? "bg-white text-black" : "text-white/80"}`}>{n}</button>)}
            </div>
          </div>
          <div>
            <h2 className="mb-2 text-lg font-bold">Tap a sound</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {TRY_CHAINS.map((c) => (
                <button key={c.key} type="button" aria-pressed={!raw && chain === c.key} onClick={() => hear(c.key)} className={`rounded-2xl border p-3.5 text-left transition ${!raw && chain === c.key ? "border-mcz-gold bg-mcz-gold/15" : "border-white/15 bg-white/[0.04] hover:border-white/40"}`}>
                  <span className="flex items-center justify-between gap-2 font-bold"><span>{c.name}</span>{c.statz && <span className="rounded-full border border-emerald-400/60 px-2 py-0.5 text-[10px] text-emerald-300">StatZ plan</span>}</span>
                  <span className="mt-0.5 block text-xs text-white/65">{c.what}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <button type="button" className="text-mcz-cyan underline" onClick={again}>Record another take</button>
            <Link to="/try" className="text-mcz-cyan underline">Have an AI coach score your singing or rapping, free</Link>
          </div>
          <div>
            <h2 className="text-lg font-bold">What opens when you join</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-white/75">
              <li>This take in a full multitrack studio, with your voice and the beat on tracks of their own.</li>
              <li>More takes, every free effect, and the vocal chain you picked{now?.statz ? " (this one keeps playing on your take; adding StatZ effects to new ones is the StatZ plan's)" : ""}.</li>
              <li>Your tuner, metronome, chords and lyrics on one recording desk.</li>
              <li>The same session on your phone and your computer.</li>
            </ul>
          </div>
        </section>
      )}

      {phase === "ready" && (
        <div className="fixed inset-x-0 bottom-0 z-[60] border-t border-white/15 bg-[#07060d]/95 px-4 py-3 backdrop-blur" data-tour="studio-join">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p className="text-sm text-white/80">{user ? "It's kept on this device." : "Kept on this device for now."}</p>
            <span onClickCapture={carry} className="w-full sm:w-auto">
              {user ? <Link to="/arsenal" className="neon-btn-primary w-full justify-center px-6 sm:!w-auto">Open it in the studio</Link>
                : <JoinLink className="neon-btn-primary w-full justify-center px-6 sm:!w-auto">Join free to keep it</JoinLink>}
            </span>
          </div>
        </div>
      )}
      {phase !== "ready" && !busy && <footer className="mt-12 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[13px] text-white/60"><Link to="/guide" className="re-link">Everything on Music ConnectZ</Link><a href="/privacy.html" className="re-link">Privacy</a><a href="/terms.html" className="re-link">Terms</a></footer>}
    </main>
  );
}
