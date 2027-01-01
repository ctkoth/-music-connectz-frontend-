import ReportAI from "../components/ReportAI.jsx";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, BookOpen, Bookmark, Headphones, Loader2, Pause, Play, Search, SkipBack, SkipForward } from "lucide-react";
import { api } from "../api.js";
import { clock, runTimeoutMs, unknownOutcome, unknownOutcomeNote } from "../aiRun.js";
import { chapterAt, clampLine, coverUrl, filterBooks, journalNote, libraryOf, nextPlace, secondsTo, sentences, spoken, startsRecorded } from "../bookPlayer.js";
import { COACH_BOOKS, coachShelves, personaShelves, shelfSpot, topicShelves } from "../bookSkills.js";
import { goToSpot } from "../goto.js";
import { handOff } from "../handoff.js";
import { IconImg } from "../IconImg.jsx";
import BookCover from "../components/BookCover.jsx";
import RunPrice from "../components/RunPrice.jsx";
import SpeakingIn from "../components/SpeakingIn.jsx";
import { onHandoff } from "../handoff.js";
import { clearLanding, peekLanding } from "../landing.js";
import { PERSONA_LABELS } from "../personaSkills.js";
import { useAuth } from "../auth/AuthContext.jsx";
import HouseVoice from "../components/HouseVoice.jsx";
import { IN_SHELL } from "../standalone.js";
import { useRecording } from "../useRecording.js";

// BookZ — any book in 5, 10 or 15 minutes, read to you.
//
// The server decides everything that matters: which books there are, how long a plan's summaries run, whether one is
// already written (then it is free) and what a new one costs. The WORDING is the member's VoiceZ pick for "Book summaries";
// the SOUND is this device's own voice, or, for a summary in the Corey voice, Corey's own recorded one once the server has
// one (`narration`). Both are free and unlimited, so listening never spends anything.
const URL = "/api/economy/bookz/";
const TIER = { free: "Free", premium: "Premium", statz: "StatZ" };
const SPEEDS = [0.8, 1, 1.2, 1.5, 1.8];
const synth = typeof window !== "undefined" ? window.speechSynthesis : null;

function Tile({ book, note, onOpen }) {
  return (
    <button type="button" onClick={() => onOpen(book)} className="block w-full text-left">
      <BookCover book={book} />
      <span className="mt-1.5 line-clamp-2 block text-[13px] font-semibold leading-tight text-white">{book.title}</span>
      <span className="block truncate text-[12px] text-white/60">{book.author}</span>
      {note && <span className="block text-[12px] text-emerald-300">{note}</span>}
    </button>
  );
}

/** How the words come out: the VoiceZ switches, and the way to them. */
function Wording({ w }) {
  if (!w) return null;
  return (
    <p className="text-[13px] text-white/50">
      Emoji: <span className="text-white/80">{{ none: "off", light: "light", heavy: "heavy" }[w.emoji]}</span> · Slang: <span className="text-white/80">{w.slang ? "on" : "off"}</span> · Explicit: <span className="text-white/80">{w.explicit ? "on" : "off"}</span>
      {!IN_SHELL && <> · <button type="button" className="re-link" onClick={() => goToSpot("voicez", "voicez-switches")}>change</button></>}
    </p>
  );
}

/** One book in the library: what is kept, and reading it or hearing it one press away. */
function LibraryRow({ m, ready, onOpen, onDrop }) {
  const minutes = m.kept?.minutes || ready?.[0];
  const bits = [minutes ? `${minutes} min` : "Not written yet", m.kept && `in ${m.kept.voice}'s voice`,
    m.at > 0 ? `${Math.round(m.at / Math.max(1, m.of) * 100)}% through` : m.done && "finished"].filter(Boolean);
  return (
    <li className="flex gap-3 border-t border-white/10 py-3">
      <button type="button" className="w-16 shrink-0" aria-label={`Open ${m.book.title}`} onClick={() => onOpen(m.book)}><BookCover book={m.book} /></button>
      <div className="min-w-0 flex-1 space-y-2">
        <div>
          <p className="font-semibold leading-tight text-white">{m.book.title}</p>
          <p className="truncate text-[13px] text-white/60">{m.book.author}</p>
          <p className="text-[13px] text-white/60">{bits.join(" · ")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {minutes ? <>
            <button type="button" className="re-btn !w-auto px-4" onClick={() => onOpen(m.book, "read", minutes)}><BookOpen size={16} /> Read</button>
            <button type="button" className="re-btn !w-auto px-4" onClick={() => onOpen(m.book, "listen", minutes)}><Headphones size={16} /> Listen</button>
          </> : <button type="button" className="re-btn !w-auto px-4" onClick={() => onOpen(m.book)}>Open</button>}
          <button type="button" className="re-link px-2 py-2 text-[13px]" onClick={() => onDrop(m)}>Remove</button>
        </div>
      </div>
    </li>
  );
}

function Library({ d, onOpen, onDrop, onBrowse }) {
  const { saved, going, finished } = libraryOf(d.mine);
  if (!saved.length && !going.length && !finished.length) {
    return (
      <div className="re-card space-y-3" data-tour="bookz-library">
        <p className="text-sm text-white/75">Nothing here yet. Press Save on any book and it waits here to read, or to be read to you.</p>
        <button type="button" className="re-btn !w-auto px-4" onClick={onBrowse}>Browse books</button>
      </div>
    );
  }
  return (
    <div className="space-y-6" data-tour="bookz-library">
      {[["Saved", saved], ["Part way through", going], ["Finished", finished]].filter(([, l]) => l.length).map(([title, l]) => (
        <section key={title}>
          <h3 className="mb-2 font-display text-lg font-extrabold text-white">{title}</h3>
          <ul className="max-w-2xl">{l.map((m) => <LibraryRow key={m.book.key} m={m} ready={d.ready[m.book.key]} onOpen={onOpen} onDrop={onDrop} />)}</ul>
        </section>
      ))}
      <p className="text-[13px] text-white/55">Reading and listening are free. A saved summary keeps its words if you change your voice later.</p>
    </div>
  );
}

function Shelf({ title, books, note, onOpen, onAll }) {
  if (!books.length) return null;
  return (
    <section>
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-lg font-extrabold text-white">{title}</h3>
        {onAll && <button type="button" className="re-link py-2 text-[13px]" onClick={onAll}>See all</button>}
      </div>
      <ul className="mt-2 flex snap-x gap-3 overflow-x-auto pb-2">
        {books.map((b) => <li key={b.key} className="w-28 shrink-0 snap-start sm:w-32"><Tile book={b} note={note?.(b)} onOpen={onOpen} /></li>)}
      </ul>
    </section>
  );
}

/** The device's voices for English, and the one picked. "" is the device's own default. */
function useDeviceVoices() {
  const [all, setAll] = useState([]);
  useEffect(() => {
    if (!synth) return undefined;
    const read = () => setAll(synth.getVoices().filter((v) => /^en/i.test(v.lang)));
    read();
    synth.addEventListener?.("voiceschanged", read);
    return () => synth.removeEventListener?.("voiceschanged", read);
  }, []);
  return all;
}

/** Speaks a summary from a place, one sentence at a time. See bookPlayer.js for why pause is a stop. */
function useNarrator({ lines, start, rate, voiceName, voices, onDone, onStop }) {
  const [at, setAt] = useState({ line: 0, part: 0 });
  const [on, setOn] = useState(false);
  const [err, setErr] = useState("");
  const run = useRef(0);
  const live = useRef({});
  useEffect(() => { live.current = { lines, rate, voiceName, voices, onDone, onStop, at }; });

  const stop = useCallback(() => {
    run.current += 1;
    synth?.cancel();
    setOn(false);
  }, []);
  const speak = useCallback((from) => {
    const mine = ++run.current;
    if (!synth) { setErr("This device has no voice to read with. You can still read it below."); return; }
    synth.cancel();
    setErr(""); setOn(true);
    const say = (place) => {
      if (mine !== run.current) return;
      const l = live.current;
      if (!place) { setOn(false); setAt({ line: 0, part: 0 }); l.onDone(); return; }
      setAt(place);
      const u = new SpeechSynthesisUtterance(spoken(sentences(l.lines[place.line].t)[place.part]) || " ");
      u.rate = l.rate;
      const v = l.voices.find((x) => x.name === l.voiceName);
      if (v) u.voice = v;
      u.lang = v?.lang || "en-US";
      u.onend = () => say(nextPlace(live.current.lines, place));
      u.onerror = (e) => {
        if (mine !== run.current || e.error === "interrupted" || e.error === "canceled") return;
        run.current += 1;
        setOn(false);
        setErr("This device's voice stopped. Press play to go on from here, or pick another voice.");
      };
      live.current.utterance = u;      // Chrome drops the end event of an utterance nothing holds on to
      synth.speak(u);
    };
    say(from);
  }, []);

  // A new summary starts where the member left it, silent.
  useEffect(() => { stop(); setAt(clampLine(lines, start)); setErr(""); }, [lines, start, stop]);
  useEffect(() => () => { run.current += 1; synth?.cancel(); }, []);

  const pause = () => { stop(); live.current.onStop(at.line); };
  const jump = (n) => { const p = clampLine(lines, n); if (on) speak(p); else { setAt(p); live.current.onStop(p.line); } };
  return { at, on, err, play: () => speak(at), pause, stop, jump, speak };
}

const NONE = [];
const OWN = "own";            // the Sound list's word for the recorded person, which no device voice is called
const stored = (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
const store = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode: it lasts this visit */ } };

function Listen({ book, sum, start, onPlace, autoplay, onBack }) {
  const lines = sum?.lines || NONE;
  const voices = useDeviceVoices();
  const [rate, setRate] = useState(1);
  const [voiceName, setVoiceName] = useState(() => stored("mcz_bookz_voice"));
  const [sleep, setSleep] = useState(0);
  const [ended, setEnded] = useState(false);
  const place = (at, more) => onPlace({ minutes: sum.minutes, at, of: lines.length, ...more });
  const told = { onDone: () => { setEnded(true); place(0, { done: true }); }, onStop: (line) => place(line) };
  // Two readers with one shape: a person's recorded voice when the server has one for this summary, or this device's.
  const person = sum?.narration;
  const [recorded, setRecorded] = useState(() => startsRecorded(person, stored("mcz_bookz_sound")));
  const device = useNarrator({ lines, start, rate, voiceName, voices, ...told });
  const about = useMemo(() => ({ title: book.title, artist: `BookZ, read by ${person?.by || "BookZ"}`, album: book.author || "BookZ",
                                 artwork: book.cover ? [{ src: coverUrl(book, "L"), type: "image/jpeg" }] : [] }), [book, person?.by]);
  const played = useRecording({ lines, start, rate, rec: recorded ? person : null, about, ...told });
  const n = recorded ? played : device;
  const row = useRef(null);
  const { line } = n.at;
  const { speak } = n;

  // Pressing Listen on the way in is the press: go straight to reading.
  // Once: `speak` is another function after the Sound is changed, and that must not start the book again.
  const began = useRef(false);
  useEffect(() => { if (autoplay && !began.current) { began.current = true; speak(clampLine(lines, start)); } }, [autoplay, lines, start, speak]);
  // Keep the place as it reads, a paragraph at a time, so a closed tab loses at most one.
  useEffect(() => { if (n.on && line > 0) place(line); }, [line]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (n.on) row.current?.scrollIntoView({ block: "nearest" }); }, [line, n.on]);
  useEffect(() => {
    if (!sleep || !n.on) return undefined;
    const t = setTimeout(() => { n.pause(); setSleep(0); }, sleep * 60_000);
    return () => clearTimeout(t);
  }, [sleep, n.on]); // eslint-disable-line react-hooks/exhaustive-deps
  // A speed or voice changed mid-sentence starts that sentence again in the new one. A recording just plays faster.
  const again = useRef(null);
  useEffect(() => {
    const was = again.current;
    again.current = null;
    if (was?.on) speak(was.at);
    else if (was?.move) n.jump(was.at.line);
  }, [rate, voiceName, recorded]); // eslint-disable-line react-hooks/exhaustive-deps
  function pickSound(v) {
    const own = v === OWN;
    n.stop();
    again.current = { on: n.on, at: clampLine(lines, line), move: true };
    if (person?.state === "ready") { setRecorded(own); store("mcz_bookz_sound", own ? "" : "device"); }
    if (!own) { setVoiceName(v); store("mcz_bookz_voice", v); }
  }

  return (
    <div className="space-y-4" data-tour="bookz-player">
      <div className="re-card sticky top-28 z-10 space-y-2 !bg-mcz-panel !p-3 sm:top-20 sm:!p-4">
        <div className="flex items-center gap-2">
          <button type="button" className="re-btn !w-11 !px-0" aria-label="Back one paragraph" onClick={() => n.jump(line - 1)}><SkipBack size={18} /></button>
          <button type="button" className="neon-btn-primary !w-auto px-5" onClick={() => { setEnded(false); if (n.on) n.pause(); else n.play(); }}>
            {n.on ? <><Pause size={18} /> Pause</> : <><Play size={18} /> {line ? "Continue" : "Play"}</>}
          </button>
          <button type="button" className="re-btn !w-11 !px-0" aria-label="Forward one paragraph" onClick={() => n.jump(line + 1)}><SkipForward size={18} /></button>
          <p className="min-w-0 flex-1 text-right text-[12px] text-white/60">
            <span className="block truncate text-white/85">{chapterAt(lines, line)}</span>
            {recorded ? `${clock(played.sec / rate)} of ${clock(person.seconds / rate)}`
              : `about ${clock(secondsTo(lines, line, rate))} of ${clock(secondsTo(lines, undefined, rate))}`}
          </p>
        </div>
        <input type="range" className="w-full accent-mcz-pink" aria-label="Place in the summary" min={0} max={Math.max(1, lines.length - 1)}
               value={line} onChange={(e) => n.jump(e.target.value)} />
        <div className="grid grid-cols-3 gap-2 text-[12px] text-white/70 sm:flex">
          <label className="min-w-0 items-center gap-1 sm:flex">Speed
            <select className="neon-input !w-full !px-2 !py-1 sm:!w-auto" value={rate}
                    onChange={(e) => { if (!recorded) again.current = { on: n.on, at: n.at }; setRate(Number(e.target.value)); }}>
              {SPEEDS.map((s) => <option key={s} value={s}>{s}x</option>)}
            </select></label>
          {(voices.length > 1 || person?.state === "ready") && <label className="min-w-0 items-center gap-1 sm:flex">Sound
            <select className="neon-input !w-full !px-2 !py-1 sm:!w-40" data-nomemo="true" value={recorded ? OWN : voiceName} onChange={(e) => pickSound(e.target.value)}>
              {person?.state === "ready" && <option value={OWN}>{person.by}</option>}
              <option value="">Device default</option>
              {voices.map((v) => <option key={v.voiceURI} value={v.name}>{v.name}</option>)}
            </select></label>}
          <label className="min-w-0 items-center gap-1 sm:flex">Sleep
            <select className="neon-input !w-full !px-2 !py-1 sm:!w-auto" data-nomemo="true" value={sleep} onChange={(e) => setSleep(Number(e.target.value))}>
              {[0, 5, 10, 15].map((m) => <option key={m} value={m}>{m ? `${m} min` : "Off"}</option>)}
            </select></label>
        </div>
        {n.err && <p role="alert" className="text-[12px] text-mcz-ember">{n.err}</p>}
        {person && (recorded || person.state === "coming") && <p className="text-[12px] text-white/60">{person.note}</p>}
      </div>

      {ended && (
        <div role="status" className="re-card space-y-2 text-sm text-emerald-300">
          <p>Finished: {book.title}.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="re-btn !w-auto px-4" onClick={() => handOff("journalz", "journalz-composer", { title: book.title, description: journalNote(book, lines) })}>Write what you took from it in JournalZ</button>
            <button type="button" className="re-btn !w-auto px-4" onClick={onBack}>Pick another book</button>
          </div>
        </div>
      )}

      <div className="max-w-prose">
        {lines.map((l, i) => (
          <button key={i} type="button" ref={i === line ? row : null} aria-current={i === line ? "true" : undefined}
                  onClick={() => { setEnded(false); speak(clampLine(lines, i)); }}
                  className={`block w-full scroll-mb-44 scroll-mt-72 rounded-lg px-3 py-2 text-left leading-relaxed transition ${l.h ? "mt-3 font-display text-lg font-extrabold text-white" : "text-white/80"} ${i === line ? "bg-mcz-pink/20" : "hover:bg-white/5"}`}>
            {l.t}
          </button>
        ))}
        {!ended && <button type="button" className="re-btn mt-4 !w-auto px-4" onClick={() => { n.stop(); setEnded(true); place(0, { done: true }); }}>I finished reading</button>}
        <ReportAI app="bookz" id={sum.id} said={[book.title, lines.map((l) => l.t)]} />
      </div>
    </div>
  );
}

function BookPage({ d, first, mine, how, onBack, onChange }) {
  const [book, setBook] = useState(first);
  const open = d.lengths.filter((l) => l.open);
  const [minutes, setMinutes] = useState(() => {
    const want = how?.minutes || mine?.kept?.minutes || mine?.minutes;
    return open.some((l) => l.minutes === want) ? want : open[0].minutes;
  });
  const [sum, setSum] = useState(null);         // null while asking; { ready } after
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [shut, setShut] = useState(null);       // a length above this plan, pressed
  const [playing, setPlaying] = useState(false);
  const [saved, setSaved] = useState(!!mine?.saved);
  const [start] = useState(() => ({ summary: mine?.summary, minutes: mine?.minutes, at: mine?.at || 0 }));
  const here = useRef(0);
  const words = useRef(null);
  const went = useRef(false);                   // Read or Listen, pressed in the library, is done once
  useEffect(() => {
    if (!sum?.ready || !how?.mode || went.current) return;
    went.current = true;
    if (how.mode === "listen") setPlaying(true); else words.current?.scrollIntoView({ block: "start" });
  }, [sum, how]);

  useEffect(() => {
    const ask = ++here.current;
    setSum(null); setErr(""); setPlaying(false);
    api(`${URL}summary/?book=${encodeURIComponent(first.key)}&minutes=${minutes}`)
      .then((r) => { if (ask === here.current) { setSum(r); setBook(r.book); } })
      .catch((e) => { if (ask === here.current) { setSum({ ready: false }); setErr(e.message); } });
    return () => { here.current += 1; };
  }, [first.key, minutes]);

  async function write() {
    const ask = here.current;
    setBusy(true); setErr("");
    try {
      const r = await api(`${URL}summary/`, { method: "POST", body: { book: book.key, minutes }, timeoutMs: runTimeoutMs(d.budget_seconds) });
      if (ask === here.current) { setSum(r); setBook(r.book); setPlaying(false); }
      if (saved) keep({ minutes, summary: r.id }).catch(() => {});      // saved before it was written: keep the words now
    } catch (e) {
      if (ask === here.current) setErr(unknownOutcome(e) ? unknownOutcomeNote(e, "Ready to hear") : e.message);
    }
    setBusy(false);
    onChange();
  }
  const keep = (body) => api(`${URL}progress/`, { method: "POST", body: { book: book.key, ...body } });
  async function toggleSaved() {
    const now = !saved;
    setSaved(now);
    try { await keep({ saved: now, ...(now && sum?.ready ? { minutes, summary: sum.id } : {}) }); onChange(); } catch (e) { setSaved(!now); setErr(e.message); }
  }

  return (
    <div className="space-y-5">
      <button type="button" className="re-link inline-flex items-center gap-1 py-2" onClick={onBack}><ArrowLeft size={16} /> All books</button>
      <div className="grid gap-5 sm:grid-cols-[180px_minmax(0,1fr)]">
        <BookCover key={book.key} book={book} size="L" className="w-32 sm:w-full" />
        <div className="space-y-3">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-white sm:text-3xl">{book.title}</h2>
            <p className="text-sm text-white/65">{[book.author, book.year, book.genre].filter(Boolean).join(" · ")}</p>
          </div>
          <div className="grid max-w-md grid-cols-3 gap-2" role="group" aria-label="Summary length" data-tour="bookz-length">
            {d.lengths.map((l) => (
              <button key={l.minutes} type="button" aria-pressed={minutes === l.minutes} disabled={busy}
                      onClick={() => { if (l.open) { setMinutes(l.minutes); setShut(null); } else setShut(l); }}
                      className={`rounded-xl border-2 px-2 py-2 text-left transition ${minutes === l.minutes ? "border-mcz-cyan bg-mcz-cyan/10" : "border-white/15 hover:border-white/40"} ${l.open ? "" : "text-white/60"}`}>
                <span className="block font-display text-lg font-extrabold">{l.minutes} min</span>
                <span className="block text-[12px] text-white/60">{l.open ? "Yours" : TIER[l.tier]}</span>
              </button>
            ))}
          </div>
          {shut && (
            <p role="status" className="text-sm text-white/75">{shut.minutes}-minute summaries come with {TIER[shut.tier]}.{" "}
              {!IN_SHELL && <button type="button" className="re-link" onClick={() => goToSpot("membershipz", "tiers")}>See the plans</button>}</p>
          )}
          <div className="space-y-1"><SpeakingIn surface="book" className="!text-[13px]" /><Wording w={d.wording} /></div>
          <div className="flex flex-wrap items-center gap-3">
            {sum === null && <p className="flex items-center gap-2 text-sm text-white/60"><Loader2 className="animate-spin" size={16} /> Checking if it's written…</p>}
            {sum?.ready && !playing && (
              <button type="button" className="neon-btn-primary !w-auto px-6" onClick={() => setPlaying(true)}>
                <Play size={18} /> Listen <span className="text-emerald-300">Free</span></button>
            )}
            {sum?.ready && (
              <button type="button" className="re-btn !w-auto px-4" onClick={() => words.current?.scrollIntoView({ block: "start", behavior: "smooth" })}><BookOpen size={16} /> Read</button>
            )}
            {sum?.narration?.state === "ready" && !playing && <span className="text-[13px] text-white/75">🎙️ in {sum.narration.by}&apos;s own voice</span>}
            {sum && !sum.ready && d.configured && (
              <button type="button" className="neon-btn-primary !w-auto px-6" disabled={busy || !d.can_run} onClick={write}>
                {busy ? <><Loader2 className="animate-spin" size={18} /> Writing it, up to two minutes</> : `Write my ${minutes}-minute summary`}</button>
            )}
            <button type="button" className="re-btn !w-auto px-4" aria-pressed={saved} onClick={toggleSaved}>
              <Bookmark size={16} fill={saved ? "currentColor" : "none"} /> {saved ? "Saved in Library" : "Save"}</button>
          </div>
          {sum?.ready && sum.current === false && (
            <div className="space-y-2 rounded-xl border border-white/15 p-3 text-sm text-white/75">
              <p>This is the one you kept, in {sum.voice === sum.your_voice ? "your earlier wording" : `${sum.voice}'s voice`}. Your voice settings have changed since.</p>
              {d.configured && <div className="space-y-2"><button type="button" className="re-btn !flex !w-auto px-4" disabled={busy || !d.can_run} onClick={write}>
                {busy ? <><Loader2 className="animate-spin" size={16} /> Writing it, up to two minutes</> : "Write it in my voice now"}</button>
              <RunPrice s={d} noun="summaries" inShell={IN_SHELL} /></div>}
            </div>
          )}
          {sum && !sum.ready && !busy && (d.configured
            ? <><RunPrice s={d} noun="summaries" inShell={IN_SHELL} /><p className="text-[12px] text-white/60">Once it's written, listening is free. If it can't be written, nothing is charged.</p></>
            : <p className="text-sm text-white/70">New summaries aren't switched on yet. Books under "Ready to hear" still play.</p>)}
          {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
          <p className="text-[12px] text-white/55">{d.caveat}</p>
        </div>
      </div>
      {sum?.ready && <div ref={words} className="scroll-mt-28 sm:scroll-mt-20">
        <Listen key={sum.id} book={book} sum={sum} autoplay={playing} onBack={onBack}
                             start={(start.summary ? start.summary === sum.id : start.minutes === sum.minutes) ? start.at : 0} onPlace={(p) => { keep({ ...p, summary: sum.id }).catch(() => {}); }} /></div>}
    </div>
  );
}

export default function BookZ() {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [genre, setGenre] = useState("");
  const [persona, setPersona] = useState("");   // a PersonaZ, a SkillZ coach or one of the server's topics: the shelves become its parts
  const [found, setFound] = useState(null);     // { q, books, note }
  const [finding, setFinding] = useState(false);
  const [open, setPage] = useState(null);       // the book on screen
  const [how, setHow] = useState(null);         // { mode: "read" | "listen", minutes } when the library asked for one
  const [tab, setTab] = useState("browse");
  const setOpen = useCallback((b, mode, minutes) => {
    // An iPhone only lets a page speak if speech began inside a press, and the words are still on their way.
    if (mode === "listen") synth?.speak(new SpeechSynthesisUtterance(" "));
    setHow(mode ? { mode, minutes } : null); setPage(b);
  }, []);

  const load = useCallback(() => api(URL).then((r) => { setD(r); setErr(""); }).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);
  // Here from the public page (/book?open=<key>): open the book they pressed before joining, once.
  const wanted = useRef(new URLSearchParams(window.location.search).get("open"));
  useEffect(() => { if (/^\/book(\?|$)/.test(peekLanding())) clearLanding(); }, []);
  useEffect(() => {
    if (!d || !wanted.current) return;
    const b = d.books.find((x) => x.key === wanted.current);
    wanted.current = null;
    if (b) setOpen(b);
  }, [d, setOpen]);

  // Here from a button for one persona's books ("Apps for you") or for a part of ProfileZ (BooksAbout).
  useEffect(() => onHandoff("bookz", (p) => {
    if (!p.persona && !p.genre) return;
    setPage(null); setTab("browse"); setGenre(p.genre || ""); setQ(""); setPersona(p.persona || "");
  }), []);

  const books = useMemo(() => (d ? [...d.books, ...d.found] : []), [d]);
  const hits = useMemo(() => filterBooks(books, genre, q), [books, genre, q]);
  const note = (b) => (d.ready[b.key] ? `${d.ready[b.key].join(", ")} min ready` : "");
  const back = () => { setOpen(null); load(); };
  // Opening or leaving a book swaps the whole screen: bring its top into view, not the page's, which is the app header
  // and the "what it is" card and leaves a phone looking at neither book nor shelf.
  const top = useRef(null);
  const was = useRef(null);
  useEffect(() => {
    if (was.current !== open) top.current?.scrollIntoView({ block: "start" });
    was.current = open;
  }, [open]);

  // Arriving on a shelf from another app: its button may be far along the row, so bring it into view.
  const shelves = useRef(null);
  useEffect(() => {
    const row = shelves.current, on = row?.querySelector("[aria-pressed=true]");
    if (on) row.scrollLeft = on.offsetLeft - row.offsetLeft - 16;
  }, [genre, d, open]);

  async function drop(m) {
    try { await api(`${URL}progress/`, { method: "DELETE", body: { book: m.book.key } }); await load(); } catch (e) { setErr(e.message); }
  }
  async function find(e) {
    e.preventDefault();
    const term = q.trim();
    if (term.length < 2) return;
    setFinding(true);
    try { setFound({ q: term, ...(await api(`${URL}find/?q=${encodeURIComponent(term)}`)) }); setGenre(""); }
    catch (x) { setFound({ q: term, books: [], note: x.message }); }
    setFinding(false);
  }

  if (!d) {
    return err ? <p role="alert" className="text-sm text-mcz-ember">{err} <button type="button" className="re-link" onClick={load}>Try again</button></p>
      : <p className="flex items-center gap-2 text-white/60"><Loader2 className="animate-spin" size={16} /> Loading the shelves…</p>;
  }
  if (open) {
    return (
      <div ref={top} className="scroll-mt-28 sm:scroll-mt-20">
        <BookPage key={open.key} d={d} first={open} how={how} mine={d.mine.find((m) => m.book.key === open.key)} onBack={back} onChange={load} />
      </div>
    );
  }

  const searched = found && found.q === q.trim();
  const list = searched ? found.books : hits;
  const topic = (d.topics || []).find((t) => t.key === persona);
  return (
    <div ref={top} className="scroll-mt-28 space-y-6 sm:scroll-mt-20">
      <header className="flex items-center gap-4">
        <IconImg icon="bookz.jpg" alt="" className="h-24 w-24 rounded-2xl shadow-neon sm:h-32 sm:w-32" />
        <div>
          <h2 className="sr-only">BookZ</h2>
          <p className="text-sm text-white/70">Any book in {d.lengths[0].minutes} to {d.lengths[d.lengths.length - 1].minutes} minutes, read to you.</p>
          <SpeakingIn surface="book" className="mt-1 !text-[13px]" />
          <Wording w={d.wording} />
        </div>
      </header>

      <div className="flex gap-2" role="group" aria-label="BookZ">
        {[["browse", "Browse"], ["library", `Library${d.mine.some((m) => m.saved) ? ` (${d.mine.filter((m) => m.saved).length})` : ""}`]].map(([k, label]) => (
          <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}
                  className={`min-h-[44px] flex-1 rounded-xl border-2 px-4 font-display font-extrabold transition sm:flex-none sm:px-8 ${tab === k ? "border-mcz-pink bg-mcz-pink/15 text-white" : "border-white/15 text-white/70 hover:border-white/40"}`}>{label}</button>
        ))}
      </div>
      {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}

      {tab === "library" ? <Library d={d} onOpen={setOpen} onDrop={drop} onBrowse={() => setTab("browse")} /> : <>

      <form onSubmit={find} role="search" className="flex gap-2" data-tour="bookz-search">
        <input className="neon-input min-w-0 flex-1" type="search" maxLength={120} aria-label="Search by title or author" placeholder="Title or author"
               value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="neon-btn-primary !w-auto px-4" disabled={finding || q.trim().length < 2}>
          {finding ? <Loader2 className="animate-spin" size={18} /> : <Search size={18} />} Search</button>
      </form>

      <label className="block max-w-sm text-sm text-white/70" data-tour="bookz-persona">Books by skill or subject
        <select className="neon-input mt-1 w-full" data-nomemo="true" value={persona} onChange={(e) => { setPersona(e.target.value); setGenre(""); setQ(""); }}>
          <option value="">Every book</option>
          <optgroup label="PersonaZ">{Object.entries(PERSONA_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}</optgroup>
          <optgroup label="SkillZ">{Object.entries(COACH_BOOKS).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}</optgroup>
          {[...new Set((d.topics || []).map((t) => t.group))].map((g) => (
            <optgroup key={g} label={g}>{d.topics.filter((t) => t.group === g).map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}</optgroup>
          ))}
        </select>
      </label>

      <div ref={shelves} className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Genre" data-tour="bookz-shelves">
        {["", ...d.genres].map((g) => (
          <button key={g || "all"} type="button" aria-pressed={genre === g} onClick={() => { setGenre(g); setPersona(""); if (searched) setQ(""); }}
                  className={`min-h-[40px] shrink-0 rounded-full border px-4 text-sm transition ${genre === g ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/20 text-white/75 hover:border-white/50"}`}>{g || "All"}</button>
        ))}
      </div>

      {q.trim() || genre ? (
        <section className="space-y-3">
          <h3 className="font-display text-lg font-extrabold text-white">{searched ? `Results for "${found.q}"` : genre || "On the shelves"}</h3>
          {searched && found.note && <p role="status" className="text-sm text-mcz-ember">{found.note}</p>}
          {!list.length && <p className="text-sm text-white/70">{searched ? "No book by that name. Check the spelling, or add the author." : "Not on the shelves. Press Search to look through every book."}</p>}
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-4">
            {list.map((b) => <li key={b.key}><Tile book={b} note={note(b)} onOpen={setOpen} /></li>)}
          </ul>
        </section>
      ) : persona ? (
        (topic ? topicShelves(topic, d.books) : (COACH_BOOKS[persona] ? coachShelves : personaShelves)(persona, d.books)).map(({ category, books: rows }) => (
          <section key={category} className="space-y-3">
            <h3 data-tour={shelfSpot(category)} className="font-display text-lg font-extrabold text-white">{category}</h3>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-4">
              {rows.map(({ book, skills }) => <li key={book.key}><Tile book={book} note={note(book)} onOpen={setOpen} />{skills.length > 0 && <p className="mt-1 text-[12px] leading-snug text-white/70">For {skills.join(", ")}</p>}</li>)}
            </ul>
          </section>
        ))
      ) : (
        <>
          <Shelf title="Keep listening" books={d.mine.filter((m) => m.at > 0).map((m) => m.book)} onOpen={setOpen}
                 note={(b) => { const m = d.mine.find((x) => x.book.key === b.key); return `${Math.round(m.at / Math.max(1, m.of) * 100)}% heard`; }} />
          {d.read_by && <Shelf title={`🎙️ In ${d.read_by.who}'s own voice, free`} books={books.filter((b) => d.read_by.books[b.key])} onOpen={setOpen}
                               note={(b) => `${d.read_by.books[b.key].join(", ")} min`} />}
          <Shelf title="Ready to hear, free" books={books.filter((b) => d.ready[b.key])} note={note} onOpen={setOpen} />
          {d.genres.map((g) => <Shelf key={g} title={g} books={d.books.filter((b) => b.genre === g)} note={note} onOpen={setOpen} onAll={() => { setGenre(g); setPersona(""); }} />)}
        </>
      )}
      </>}
      {user?.is_owner && !IN_SHELL && <HouseVoice />}
      <p className="text-[12px] text-white/50">Covers and book search from <a className="re-link" href="https://openlibrary.org" target="_blank" rel="noreferrer">Open Library</a>. {d.caveat}</p>
    </div>
  );
}
