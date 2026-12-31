import SendTo from "../components/SendTo.jsx";
import CastPicker from "../components/CastPicker.jsx";
import InspirationRef from "../components/InspirationRef.jsx";
import SelectAllBar from "../components/SelectAllBar.jsx";
import PriorityDials, { usePriorityInfo } from "../components/PriorityDials.jsx";
import { useEffect, useMemo, useRef, useState } from "react";
import { playSound } from "../sound.js";
import { Download, Flag, Loader2, PenLine, Star } from "lucide-react";
import { api } from "../api.js";
import { goToSpot } from "../goto.js";
import { handOff, onHandoff } from "../handoff.js";
import ShareIt from "../components/ShareIt.jsx";
import { useCharLimit } from "../limits.js";
import { CUSTOM_ICONS, IconImg } from "../IconImg.jsx";
import { IN_SHELL } from "../standalone.js";
import SpeakingIn from "../components/SpeakingIn.jsx";
import { useWorkSave } from "../workSave.js";
import WorkSaveBar from "../components/WorkSaveBar.jsx";
import { readDevice } from "../workSaveCore.js";
import { savePiecePdf } from "../pieceDocument.js";
import SentenceInspiration from "../components/SentenceInspiration.jsx";
import UseIn from "../components/UseIn.jsx";
import RunPrice from "../components/RunPrice.jsx";
import HashtagCount, { hashtagBody } from "../components/HashtagCount.jsx";
import { hashtagNote } from "../hashtags.js";
import { useRemembered } from "../useRemembered.js";
import RunClock from "../components/RunClock.jsx";
import RhymePad from "../components/RhymePad.jsx";
import { CopyBlock } from "../components/CopyButton.jsx";
import { pieceText } from "../copyText.js";
import { LockLines, FeedbackBox } from "../components/LockLines.jsx";
import { lockedBody } from "../lyricLock.js";
import { budgetOf, runTimeoutMs, shellRoyaltyLine, unknownOutcome, unknownOutcomeNote } from "../aiRun.js";
import { briefCut, cutNote, nextTierBrief, pickKind, takeBody, takeFrom, takeKindFor, visibleKinds } from "../sentencez.js";

// Sentence ConnectZ — the IntelligenceZ writer. Everything it shows about
// price, kinds, whose voice a kind is written in, how much a brief may hold, and
// the royalty rule comes from /api/economy/sentencez/; this screen states it and
// decides none of it.
//
// It is also the whole of the standalone Sentence ConnectZ app
// (standalone/sentencez/, VITE_STANDALONE="sentencez") and a screen of the
// IntelligenceZ app. In any shell (IN_SHELL) it has no ProfileZ, PostZ,
// DistributeZ or MembershipZ to hand a member to, so every control that would go
// to one is simply not rendered — a door to a screen that is not there is the
// dead button this app already knows too well — and nothing offers a purchase,
// which Play's billing rules would not allow from inside the app.

// The brief is what the writer works FROM, so its limit is its own ladder and
// not the 400 a post gets (see catalog.WRITER_BRIEF_CHARS). The count is stated
// while somebody types; what the next tier takes is the server's number, and is
// only offered where there is a tier to move to.
function BriefCount({ s, value, cut = 0 }) {
  if (!s || s.brief_limit == null) return null;
  const used = (value || "").length;
  if (s.brief_unlimited) {
    return <p className="text-[11px] text-white/50">{used.toLocaleString()} characters · no limit on your plan</p>;
  }
  const near = used >= s.brief_limit * 0.9;
  const next = IN_SHELL ? null : nextTierBrief(s);
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className={used >= s.brief_limit ? "text-mcz-ember" : near ? "text-mcz-gold" : "text-white/50"}>
          {used.toLocaleString()} / {s.brief_limit.toLocaleString()}
          {used >= s.brief_limit && " · limit reached"}
        </span>
        {next && near && (
          <span className="text-mcz-cyan">
            {next.label} takes {next.chars == null ? "no limit" : next.chars.toLocaleString()}{" "}
            <button className="font-semibold underline" onClick={() => goToSpot("membershipz", "membershipz-plans")}>Upgrade</button>
          </span>
        )}
      </div>
      {/* A brief cut to the limit says how much, rather than quietly being shorter. */}
      {cut > 0 && <p role="status" className="text-[11px] text-mcz-ember">{cutNote(cut, s.brief_limit)}</p>}
    </div>
  );
}

// Says whose voice a kind is written in BEFORE it is written, because the same
// button produces a resume in nobody's style and a lyric in K-Oth's.
//
// The server's own `voice_note` is the sentence when it sends one — it is the
// side that knows what the prompt asks for. The fallback below is what the prompt
// does today (every heading and paragraph opens with an emoji, Music ConnectZ is
// the recurring example, APA 7 from only the sources listed with the rest marked
// [CITATION NEEDED]), for an API that does not serve it yet.
function VoiceNote({ kind }) {
  if (!kind) return null;
  const text = typeof kind.voice_note === "string" && kind.voice_note.trim()
    ? kind.voice_note
    : kind.voice === "koth"
    ? "Written in K-Oth's voice."
    : kind.voice === "academic"
      ? "Written in K-Oth's academic register: every heading and paragraph opens with an emoji, contractions and em dashes, and it cites in APA 7 only the sources you list — anything else is marked [CITATION NEEDED]."
      : kind.invents_nothing
        ? "Written plainly from only what you give it. Anything you leave out becomes a [BRACKETED] blank — it adds nothing you did not say."
        : "Written plainly, to what you ask for.";
  return <p className="text-xs text-white/55">{text}</p>;
}

// Play asks an app that generates content with AI to let a member flag it from
// inside the app. One tap, and the owner's moderation queue is where it lands.
function ReportOutput({ work }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("other");
  const [note, setNote] = useState("");
  const [done, setDone] = useState("");
  const [err, setErr] = useState("");
  if (done) return <p className="text-xs text-white/55">{done}</p>;
  if (!open) {
    return (
      <button className="inline-flex items-center gap-1 text-[11px] text-white/60 hover:text-white" onClick={() => setOpen(true)}>
        <Flag size={11} /> Report this output
      </button>
    );
  }
  const send = async () => {
    setErr("");
    try {
      await api("/api/economy/report/", { method: "POST", body: { item: `sentence:${work.id}`, reason, note } });
      setDone("Reported. It's in the owner's queue.");
    } catch (e) { setErr(e.message || "That didn't send."); }
  };
  return (
    <div className="space-y-2 rounded-lg border border-white/10 p-3 text-xs">
      <label className="block text-white/60" htmlFor={`rep-${work.id}`}>What is wrong with it?</label>
      <select data-nomemo="true" id={`rep-${work.id}`} className="neon-input" value={reason} onChange={(e) => setReason(e.target.value)}>
        <option value="harassment">Harassment</option>
        <option value="hate">Hate or abuse</option>
        <option value="nsfw">Adult content</option>
        <option value="other">Something else</option>
      </select>
      <input className="neon-input w-full" maxLength={280} placeholder="Anything we should know (optional)"
             value={note} onChange={(e) => setNote(e.target.value)} />
      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
      <div className="flex gap-3">
        <button className="re-btn !w-auto px-3" onClick={send}>Send report</button>
        <button className="text-white/50 hover:text-white" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  );
}

function download(name, text) {
  try {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch { /* the Copy button is still there */ }
}

// Fix my lyrics: which factors change. Nothing else in the song does, and the screen says so before
// Write. The factors and what each means are the server's; notes are what Inspiration heard.
function FixPicker({ factors, picked, notes, onChange, disabled }) {
  const toggle = (k) => onChange(picked.includes(k) ? picked.filter((x) => x !== k) : [...picked, k]);
  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-3" data-tour="sentencez-fixpick">
      <p className="text-sm text-white/80">Fix only these — every other line stays exactly as you wrote it:</p>
      <SelectAllBar all={factors.map((f) => f.key)} picked={picked} onChange={onChange} disabled={disabled} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="What to fix">
        {factors.map((f) => (
          <button key={f.key} type="button" disabled={disabled} aria-pressed={picked.includes(f.key)} title={f.core}
                  onClick={() => toggle(f.key)}
                  className={`rounded-full border px-3 py-1 text-xs ${picked.includes(f.key)
                    ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/15 text-white/60 hover:border-white/40"}`}>
            {f.emoji} {f.label}
          </button>
        ))}
      </div>
      {picked.filter((k) => notes?.[k]).map((k) => (
        <p key={k} className="text-[11px] text-white/50">
          {factors.find((f) => f.key === k)?.label}: the comparison heard “{notes[k]}”
        </p>
      ))}
      {!picked.length && <p className="text-[11px] text-mcz-gold">Pick at least one — only what you pick changes.</p>}
    </div>
  );
}

// What a revision changed, line by line, and how much of the song is untouched — the server's count.
function RevisionChanges({ r, note }) {
  const fixed = (r.changes || []).map((c) => c.after).filter(Boolean).join("\n");
  return (
    <CopyBlock text={fixed} className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-3 pt-10 text-sm">
      <p className="text-white/80">
        Kept <b>{r.kept_lines} of {r.total_lines}</b> of your lines word for word · {r.changes?.length || 0} fixed
        {r.locked_lines ? <> · <b>{r.locked_lines}</b> locked, untouched</> : null}
      </p>
      {(r.changes || []).map((c, i) => (
        <div key={i} className="rounded bg-white/5 p-2">
          <p className="text-[11px] text-mcz-cyan/80">{c.label}</p>
          <p className="text-white/50 line-through">{c.before}</p>
          <p className="text-white">{c.after}</p>
          {c.why && <p className="text-[11px] text-white/60">{c.why}</p>}
        </div>
      ))}
      {!r.changes?.length && <p className="text-white/60">Nothing needed fixing on what you picked — your lyrics came back as they were.</p>}
      {note && <p className="text-[11px] text-white/60">{note}</p>}
    </CopyBlock>
  );
}

// A coach result written up here: the facts the writer is given (the server's, shown before Write is pressed), the
// member's own angle on it, and the way back to the take. Nothing in it is typed by the screen: the facts came from
// the hand-off the server built, and the server reads them again when Write is pressed.
function TakeFacts({ take, angle, cut, angleMax, onAngle, onOpen, onClear, disabled }) {
  return (
    <div className="space-y-3" data-take-facts>
      <CopyBlock text={(take.facts || []).join("\n")} className="space-y-2 rounded-xl border border-mcz-cyan/35 bg-mcz-cyan/[0.06] p-3 pt-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-mcz-cyan">Written from this take</p>
          <div className="flex items-center gap-3 text-xs">
            {take.takeApp && <button type="button" className="text-white/75 underline" onClick={onOpen}>Open the take</button>}
            <button type="button" className="text-white/55 underline" onClick={onClear}>Clear</button>
          </div>
        </div>
        <p className="text-[11px] leading-relaxed text-white/55">The writer is given exactly these facts, from what the coach stored.</p>
        {take.facts.length > 0
          ? <ul className="space-y-1 text-sm text-white/85">{take.facts.map((f, i) => <li key={i}>· {f}</li>)}</ul>
          : <p className="text-sm text-white/65">The coach's record of this take is read when you press Write.</p>}
      </CopyBlock>
      <textarea className="neon-input min-h-20 w-full" aria-label="Your angle on this take (optional)" disabled={disabled}
                placeholder="Optional: the point you want to make, in your words"
                value={angle} onChange={(e) => onAngle(e.target.value)} />
      <p className="text-[11px] text-white/50">
        {angleMax ? `${angle.length} of ${angleMax} characters · ` : ""}Numbers in the piece come from the facts above or from your angle.
      </p>
      {cut > 0 && (
        <p role="status" className="text-[11px] text-mcz-gold">
          {cut.toLocaleString()} character{cut === 1 ? "" : "s"} didn't fit and {cut === 1 ? "was" : "were"} left off the end — the angle holds {Number(angleMax).toLocaleString()}.
        </p>
      )}
    </div>
  );
}

export default function SentenceConnectZ() {
  const cl = useCharLimit();
  const [s, setS] = useState(null);
  const [cast, setCast] = useState([]);
  const [err, setErr] = useState("");
  const [cutBy, setCutBy] = useState(0);
  // What the form held when it was last changed on this device (src/workSave.js): put back at once, so a reload keeps it.
  const [keptForm] = useState(() => readDevice("sentenceconnectz", "form")?.data || {});
  const [kind, setKind] = useState(() => (typeof keptForm.kind === "string" ? keptForm.kind : IN_SHELL ? "resume" : "lyrics"));
  const [topic, setTopic] = useState(() => String(keptForm.topic || ""));
  const [genre, setGenre] = useState(() => String(keptForm.genre || ""));
  const [tags, setTags] = useRemembered("promo-hashtags", "");
  const [platform, setPlatform] = useRemembered("hashtag-platform", "");
  const [majority, setMajority] = useState(2);
  const [minority, setMinority] = useState(1);
  const [busy, setBusy] = useState(false);
  const [work, setWork] = useState(null);
  const [draft, setDraft] = useState(() => String(keptForm.draft || ""));
  const [rhymeSeed, setRhymeSeed] = useState(null);   // "Check the rhymes" hands the draft to the rhyme pad
  const [royalty, setRoyalty] = useState(null);
  const [items, setItems] = useState(null);      // a fixer's ranked suggestions
  const [picked, setPicked] = useState([]);      // which of them the member is using
  const [hidden, setHidden] = useState(false);   // the suggestions, minimised
  const [fixFactors, setFixFactors] = useState(() => (Array.isArray(keptForm.fixFactors) ? keptForm.fixFactors.map(String) : []));   // Fix my lyrics: only these change
  const [goal, setGoal] = useState(() => String(keptForm.goal || ""));
  const [heldLines, setHeldLines] = useState(() => (Array.isArray(keptForm.locked) ? keptForm.locked.map(String) : []));   // lines the writer must not change
  const [feedback, setFeedback] = useState(() => String(keptForm.feedback || ""));                            // the member's direction to the writer                 // the inspiration's principles, applied to the member's own lyrics
  const [fixNotes, setFixNotes] = useState({});       // what Inspiration said about each, if it came from there
  const [fromTake, setFromTake] = useState(null);     // a coach result written up here: { takeId, takeApp, facts } — the server's
  const [angle, setAngle] = useState("");             // the member's own angle on that take: the only words they add
  const [angleCut, setAngleCut] = useState(0);        // how many characters of the angle were left off the end
  const timer = useRef(null);

  // The coach hands a weak score here with the writer for it already chosen, and
  // the genre it was scored in. The bars themselves aren't carried: the coach
  // never kept the member's words, so they paste the ones they want fixed.
  useEffect(() => (IN_SHELL ? undefined : onHandoff("sentenceconnectz", (p) => {
    if (p.kind) setKind(String(p.kind));
    if (p.kind === "revise") setGoal(String(p.goal || ""));
    if (Array.isArray(p.factors)) setFixFactors(p.factors.map(String));
    if (p.notes && typeof p.notes === "object") setFixNotes(p.notes);
    // WriteZ has the member's own words, so they arrive in the brief.
    if (p.text) setTopic(String(p.text));
    const g = p.style || p.genre;
    if (g) setGenre(String(g).slice(0, 60));
    // A coach result written up here: the request will name the take by its id and carry only the member's angle.
    const take = takeFrom(p);
    if (take) { setFromTake(take); setAngle(""); setAngleCut(0); }
  })), []);

  const load = () => api("/api/economy/sentencez/").then(setS).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const kinds = visibleKinds(s?.kinds || [], IN_SHELL);
  // Land on something the member can use. The standalone drops the persona-gated
  // agreements entirely (there is no ProfileZ to add the persona in), and an older
  // API may not know a kind this build asks for first.
  useEffect(() => {
    if (kinds.length && !kinds.some((k) => k.key === kind)) setKind(pickKind(kinds, kind));
  }, [s]); // eslint-disable-line react-hooks/exhaustive-deps
  // Take mode writes only the kinds a take can be written as, once the server has said which those are.
  useEffect(() => {
    if (fromTake) setKind((k) => takeKindFor(k, s?.take_kinds));
  }, [s, fromTake]);

  // The royalty is the server's number — on the piece when it sends one, else the
  // screen's GET. Never a figure typed here: with neither, no share is stated.
  const open = (w) => {
    const its = Array.isArray(w.items) ? w.items : null;
    setItems(its); setHidden(false);
    // Every suggestion starts selected: "suggest all", the member narrows down.
    setPicked(its ? its.map((i) => i.idx) : []);
    // A revision's draft is the whole song as fixed; its stored text is only the changed lines.
    setWork(w); setDraft(w.revision?.lyrics || w.text);
    const pct = w.royalty_pct ?? s?.royalty_pct;
    setRoyalty(pct == null ? null : { royalty_pct: pct, kept_share: w.kept_share ?? 1 });
  };

  useEffect(() => {
    // The royalty is for taking a piece into DistributeZ, CollabZ or BattleZ; the
    // standalone has none of them, so it neither asks nor states one.
    if (!work || IN_SHELL) return undefined;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      api(`/api/economy/sentencez/${work.id}/royalty/`, { method: "POST", body: { text: draft } })
        .then(setRoyalty).catch(() => {});
    }, 500);
    return () => clearTimeout(timer.current);
  }, [draft, work]);

  const prioInfo = usePriorityInfo();
  const [prio, setPrio] = useState(() => (keptForm.prio && typeof keptForm.prio === "object" ? keptForm.prio : {}));
  const dialsHere = !!prioInfo?.writing_kinds?.includes(kind);
  const [insp, setInsp] = useState(null);
  // StatZ keeps what is being written on the account too (src/workSave.js). Off in the standalone shell: that build sends
  // nothing it did not already send, and a draft is more than the writer's own answer.
  const kept = useMemo(() => ({ kind, topic, genre, goal, fixFactors, draft, prio, locked: heldLines, feedback }), [kind, topic, genre, goal, fixFactors, draft, prio, heldLines, feedback]);
  const nothingYet = !topic && !genre && !goal && !draft && !fixFactors.length && !feedback;
  const keeping = useWorkSave({
    app: "sentenceconnectz", wid: "form", active: !IN_SHELL, data: nothingYet ? null : kept,
    apply: (d) => {
      if (typeof d.kind === "string" && (s?.kinds || []).some((k) => k.key === d.kind)) setKind(d.kind);
      setTopic(String(d.topic || "")); setGenre(String(d.genre || "").slice(0, 60)); setGoal(String(d.goal || ""));
      setFixFactors(Array.isArray(d.fixFactors) ? d.fixFactors.map(String) : []);
      setDraft(String(d.draft || ""));
      setHeldLines(Array.isArray(d.locked) ? d.locked.map(String) : []); setFeedback(String(d.feedback || ""));
      if (d.prio && typeof d.prio === "object") setPrio(d.prio);
    },
  });
  const inspHere = !!prioInfo?.reference?.writer_kinds?.includes(kind);

  async function write() {
    setErr(""); setBusy(true);
    // A coach result is written from the server's record of the take: the request names it and carries the member's
    // angle, and nothing else about the take. Priorities and inspiration are not read on that path, so they are not sent.
    const body = fromTake
      ? takeBody({ takeId: fromTake.takeId, kind, angle, takeKinds: s?.take_kinds, angleMax: s?.take_angle_max })
      : { kind, topic, genre };
    if (!fromTake) {
      if (dialsHere && Object.keys(prio).length) body.priorities = prio;
      if (inspHere && insp) body.reference = insp.url;
      if (kind === "lyrics") Object.assign(body, { majority, minority });
      if (kind === "revise") Object.assign(body, { factors: fixFactors, notes: fixNotes, ...(goal ? { goal } : {}), locked: lockedBody(heldLines, topic) });
      if (feedback.trim()) body.feedback = feedback.trim();
      if (cast.length) body.character_ids = cast;
    }
    if (current?.hashtags) Object.assign(body, hashtagBody(tags, platform));
    let w;
    try {
      // The wait has to outlast the server's: api.js stops at 30s, a write takes
      // up to a minute or more, and the server goes on to charge and save a piece
      // the browser has already given up on.
      w = await api("/api/economy/sentencez/", { method: "POST", body, timeoutMs: runTimeoutMs(s?.budget_seconds) });
    } catch (e) {
      playSound("build_fail");
      // Silence is not "nothing was charged": the write may have finished.
      if (unknownOutcome(e)) { load(); setErr(unknownOutcomeNote(e, "Your recent pieces")); }
      else { if (e.status === 402) load(); setErr(e.message); }
      setBusy(false);
      return;
    }
    playSound("build_done");
    open(w);
    load();
    setBusy(false);
    // Said, not hidden: the writer can miscount, and the text is what it is.
    if (w?.hashtags && w.hashtags.got !== w.hashtags.asked) {
      setErr(`You asked for ${w.hashtags.asked} hashtag${w.hashtags.asked === 1 ? "" : "s"}; the writer gave ${w.hashtags.got}. Add or cut to taste.`);
    }
  }

  // The draft is the lines the member has ticked, in the order they are shown.
  // Using fewer lines keeps less of the original, and the royalty (the server's
  // number, re-read as the draft changes) scales with it.
  const pickLines = (next) => {
    setPicked(next);
    setDraft((items || []).filter((i) => next.includes(i.idx)).map((i) => i.line).join("\n"));
  };
  const toggle = (idx) => pickLines(picked.includes(idx) ? picked.filter((i) => i !== idx) : [...picked, idx]);
  async function rate(idx, stars) {
    try {
      const r = await api(`/api/economy/sentencez/${work.id}/punchline/${idx}/rate/`, { method: "POST", body: { stars } });
      setItems(r.items);
    } catch (e) { setErr(e.message); }
  }

  const current = kinds.find((k) => k.key === kind);
  // Take mode offers only the kinds a take can be written as.
  const chipKinds = fromTake ? kinds.filter((k) => (s?.take_kinds || []).includes(k.key)) : kinds;
  // The angle is kept as the member types it, cut to the server's limit with the cut said (never a silent truncation).
  const takeAngle = (v) => { const { kept, cut } = briefCut(v, s?.take_angle_max); setAngle(kept); setAngleCut(cut); };
  const clearTake = () => { setFromTake(null); setAngle(""); setAngleCut(0); };
  const openTake = () => { if (fromTake?.takeApp) goToSpot(fromTake.takeApp, `${fromTake.takeApp}-progress`); };
  const locked = current && current.allowed === false;
  const max = s?.rhyme_max ?? 4;
  const limited = s && s.brief_limit != null && !s.brief_unlimited;
  // A brief held to the limit says how much was left off. The textarea takes the
  // whole paste (no maxLength, which cut it before any handler could see it) and
  // this is where it is trimmed.
  const takeBrief = (v) => {
    const { kept, cut } = limited ? briefCut(v, s.brief_limit) : { kept: v, cut: 0 };
    setTopic(kept);
    setCutBy(cut);
  };
  // The royalty line is about taking a piece to the music platform, so a shell
  // says it only where a member could plausibly do that.
  const royaltyLine = s?.royalty_rule && (!IN_SHELL || kind === "lyrics")
    ? (IN_SHELL ? shellRoyaltyLine("lyric", s.royalty_rule) : s.royalty_rule) : "";
  // What a PostZ post holds, said next to the button that sends a draft there.
  const postTooLong = !!work && cl.ready && !cl.unlimited && draft.length > cl.limit;

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-4">
        <IconImg icon="sentencez.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24" />
        <div>
          <h2 className="sr-only">Sentence ConnectZ</h2>
          <p className="text-sm text-white/60">Resumes, cover letters, lyrics, poems, bios, captions, posts and essays — written by AI from what you tell it.</p>
        </div>
      </header>

      {s && !s.configured && (
        <p className="rounded-lg bg-white/5 px-3 py-2 text-sm text-mcz-gold">The writer isn't switched on yet.</p>
      )}

      <div className="neon-frame space-y-4 p-4" data-tour="sentencez-write">
        <WorkSaveBar work={keeping} what="writing" />
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-10" role="group" aria-label="What to write">
          {chipKinds.map((k) => (
            <button
              key={k.key}
              aria-pressed={kind === k.key}
              type="button" title={k.label} aria-label={`${k.label}${k.allowed ? "" : ", locked"}`}
              onClick={() => setKind(k.key)}
              className={`relative aspect-square overflow-hidden rounded-2xl bg-white/[0.03] transition active:scale-95 ${kind === k.key
                ? "ring-[3px] ring-mcz-cyan" : "ring-1 ring-white/15 hover:ring-mcz-cyan/60"} ${k.allowed ? "" : "opacity-60"}`}
            >
              {/* The picture spells the kind's name. A kind the server adds before it has a picture shows its emoji and name. */}
              {CUSTOM_ICONS[`sentencez_${k.key}.png`]
                ? <IconImg icon={`sentencez_${k.key}.png`} link={false} alt="" className="h-full w-full object-cover" />
                : <span className="flex h-full flex-col items-center justify-center p-1 text-center text-[11px] font-semibold text-white"><span aria-hidden="true" className="text-3xl">{k.emoji}</span>{k.label}</span>}
              {!k.allowed && <span aria-hidden="true" className="absolute right-1 top-1 text-sm">🔒</span>}
            </button>
          ))}
        </div>

        {locked ? (
          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-white/70">
            {current.label}s are written for members with the {current.needs.join(" or ")} PersonaZ.{" "}
            <button className="re-link" onClick={() => goToSpot("profilez", "personas")}>Add one in ProfileZ</button>
          </div>
        ) : (
          <>
            <VoiceNote kind={current} />
            {!IN_SHELL && current?.takes_voice && <SpeakingIn surface="writer" />}
            {!IN_SHELL && (current?.fixer || ["lyrics", "poem"].includes(kind)) && (
              <SentenceInspiration info={s} kind={kind} label={current?.label || kind}
                onDirection={(d) => takeBrief(`${topic}${topic ? "\n\n" : ""}Inspiration direction (how a song I admire does this; use none of its words): ${d}`)}
                onRewrite={(d) => {
                  // The box becomes the member's lyrics again: the direction rides as the edit's goal, not in the text.
                  setGoal(d); setKind("revise");
                  takeBrief(topic.split("\n\nInspiration direction")[0].replace(/^Inspiration direction[\s\S]*/, ""));
                }} />
            )}
            {kind === "revise" && goal && (
              <p className="rounded-lg border border-mcz-cyan/30 bg-mcz-cyan/5 px-3 py-2 text-xs text-white/80">
                <span className="font-semibold text-mcz-cyan">🎯 Rewriting toward:</span> {goal}{" "}
                <button type="button" className="text-white/55 underline" onClick={() => setGoal("")}>remove</button>
              </p>
            )}
            {kind === "revise" && (
              <FixPicker factors={current?.factors || []} picked={fixFactors} notes={fixNotes}
                         onChange={setFixFactors} disabled={busy} />
            )}
            {fromTake ? (
              <TakeFacts take={fromTake} angle={angle} cut={angleCut} angleMax={s?.take_angle_max} disabled={busy}
                         onAngle={takeAngle} onOpen={openTake} onClear={clearTake} />
            ) : (
              <>
                <CastPicker characters={s?.characters} max={s?.characters_max} value={cast} onChange={setCast} disabled={busy} what="the piece" />
                <textarea
                  className="neon-input min-h-28 w-full"
                  aria-label={kind === "revise" ? "Your lyrics" : "What to write about"}
                  placeholder={current?.hint || "What should it say?"}
                  value={topic}
                  onChange={(e) => takeBrief(e.target.value)}
                />
                <BriefCount s={s} value={topic} cut={cutBy} />
                {kind === "revise" && <LockLines text={topic} locked={heldLines} onChange={setHeldLines} max={s?.lock_max} disabled={busy} />}
                <FeedbackBox value={feedback} onChange={setFeedback} max={s?.feedback_max} disabled={busy} />
                <input className="neon-input w-full" maxLength={60} aria-label={current?.style_label || "Genre / style (optional)"}
                  placeholder={current?.style_label || "Genre / style (optional)"}
                  value={genre} onChange={(e) => setGenre(e.target.value)} />
              </>
            )}
            {current?.hashtags && <HashtagCount value={tags} onChange={setTags} max={s?.hashtag_max || 30}
                platforms={s?.hashtag_platforms} platform={platform} onPlatform={setPlatform} />}

            {kind === "lyrics" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm text-white/70">
                  Majority rhyme — syllables at the end of most lines that must rhyme
                  <input type="number" min={0} max={max} className="neon-input mt-1 w-full"
                    value={majority} onChange={(e) => setMajority(Math.max(0, Math.min(max, Number(e.target.value) || 0)))} />
                </label>
                <label className="text-sm text-white/70">
                  Minority rhyme — syllables that rhyme on the remaining lines
                  <input type="number" min={0} max={max} className="neon-input mt-1 w-full"
                    value={minority} onChange={(e) => setMinority(Math.max(0, Math.min(max, Number(e.target.value) || 0)))} />
                </label>
              </div>
            )}

            {dialsHere && !fromTake && <PriorityDials medium="writing" value={prio} onChange={setPrio} disabled={busy} />}
            {inspHere && !fromTake && <InspirationRef value={insp} onChange={setInsp} disabled={busy} />}

            <div className="flex flex-wrap items-center gap-3">
              {/* Live only once the price is known and the run can be paid for: with
                  no answer from the server there is no price to have stated. */}
              <button className="neon-btn-primary !w-auto px-5"
                      disabled={busy || (!fromTake && !topic.trim()) || !s || !s.configured || !s.can_run || (kind === "revise" && !fixFactors.length && !goal)} onClick={write}>
                {busy ? <Loader2 className="animate-spin" size={16} /> : <PenLine size={16} />} Write it
              </button>
              <RunPrice s={s} noun="writes" inShell={IN_SHELL} failed={!s && !!err} onRetry={load} />
              <span className="text-[11px] text-white/55">A run that comes back empty isn't charged.</span>
              <RunClock running={busy} budgetSeconds={budgetOf(s)} what="Writing" />
            </div>
            {royaltyLine && <p className="text-xs text-white/50">{royaltyLine}</p>}
            {!IN_SHELL && (
              <div className="flex flex-wrap items-center gap-2" data-tour="sentenceconnectz-save">
                <button type="button" className="re-btn !w-auto px-4" disabled={nothingYet} onClick={keeping.saveNow}>💾 Save now · free</button>
                <p className="text-xs text-white/60" role="status">{keeping.status.text || "Your words, locks and feedback are kept on this device as you type, and on your account a moment later."}</p>
              </div>
            )}
          </>
        )}
        {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
      </div>

      {work && (
        <div key={work.id} className="mcz-reveal neon-frame space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">{work.label}</h3>
            {!IN_SHELL && royalty && (
              <span className="text-xs text-white/60">
                If used in DistributeZ, CollabZ or BattleZ: <span className="text-mcz-ember">−{royalty.royalty_pct}%</span> to K-Oth
                <span className="text-white/55"> ({Math.round(royalty.kept_share * 100)}% {work.kind === "revise" ? "of the song is the writer's fixes" : "of the original kept"})</span>
              </span>
            )}
          </div>
          <p className="text-[11px] text-white/60">Written by AI. Check it before you use it.</p>
          {hashtagNote(work.hashtags) && <p className="text-[11px] text-white/60">{hashtagNote(work.hashtags)}</p>}
          {work.open_in && (
            <button type="button" className="re-link w-fit text-xs" onClick={() => goToSpot(work.open_in.tab, work.open_in.target)}>
              Open the take it was written from →
            </button>
          )}
          {work.legal_note && <p className="rounded-lg bg-mcz-gold/10 px-3 py-2 text-xs text-mcz-gold">{work.legal_note}</p>}
          {work.note && <p className="rounded-lg bg-mcz-gold/10 px-3 py-2 text-xs text-mcz-gold">{work.note}</p>}
          {work.revision && <RevisionChanges r={work.revision} note={work.revise_note} />}
          {items && (
            <div className="space-y-2" data-tour="sentencez-fixes">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-white/50">{work.rank_note}</p>
                <button className="re-link text-[11px]" onClick={() => setHidden((h) => !h)}>
                  {hidden ? `Show the ${items.length} suggestions` : "Minimise"}
                </button>
              </div>
              {!hidden && (
                <SelectAllBar all={items.map((i) => i.idx)} picked={picked} onChange={pickLines} allLabel="Use every line" />
              )}
              {!hidden && items.map((it) => (
                <CopyBlock key={it.idx} text={it.line} className="space-y-1 rounded-xl border border-white/10 bg-black/20 p-3 pt-10 text-sm">
                  <label className="flex items-start gap-2">
                    <input type="checkbox" className="mt-1" checked={picked.includes(it.idx)} onChange={() => toggle(it.idx)}
                           aria-label={`Use: ${it.line}`} />
                    <span className="font-semibold text-white">{it.line}</span>
                  </label>
                  <p className="text-[11px] text-mcz-cyan/80">
                    {it.technique_label}{it.where ? ` · ${it.where}` : ""}
                    {" · "}
                    {it.community
                      ? <span className="text-emerald-300">members rate this kind {it.community.avg}★ ({it.community.n} ratings)</span>
                      : <span className="text-white/60">no member ratings for this kind yet — rate it to help rank them</span>}
                  </p>
                  {it.why && <p className="text-[12px] text-white/70">{it.why}</p>}
                  <div className="flex items-center gap-1" role="group" aria-label="Rate this suggestion">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" onClick={() => rate(it.idx, n)} aria-label={`${n} star${n === 1 ? "" : "s"}`}
                              className={(it.my_stars || 0) >= n ? "text-mcz-gold" : "text-white/25 hover:text-white/60"}>
                        <Star size={14} fill={(it.my_stars || 0) >= n ? "currentColor" : "none"} />
                      </button>
                    ))}
                  </div>
                </CopyBlock>
              ))}
              {!hidden && <p className="text-[11px] text-white/60">
                Tick the ones you will use — the box below holds exactly those. Using them anywhere that earns pays
                K-Oth's royalty on the part you keep, shown under the box before you attach anything.
              </p>}
            </div>
          )}
          <CopyBlock text={draft}>
            <textarea className="neon-input min-h-64 w-full pt-10 font-mono text-sm" aria-label={`${work.label}, editable`}
                      value={draft} onChange={(e) => setDraft(e.target.value)} />
          </CopyBlock>
          <div className="flex flex-wrap items-center gap-3">
            <button className="re-btn !w-auto px-4" onClick={() => { if (!savePiecePdf({ title: work.label, text: draft })) setErr("Allow pop-ups for this site, then press Save as PDF again."); }}>
              📄 Save as PDF
            </button>
            <button className="re-btn !w-auto px-4" onClick={() => download(`${work.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.txt`, draft)}>
              <Download size={14} /> Save as text
            </button>
            <button className="re-btn !w-auto px-4" disabled={!draft.trim()}
                    onClick={() => setRhymeSeed((x) => ({ text: draft, n: (x?.n || 0) + 1 }))}>
              🎤 Check the rhymes · free
            </button>
            {!IN_SHELL && (
              // The draft goes WITH the jump: a bare jump opened an empty composer.
              <button className="re-link" onClick={() => handOff("postz", "composer", { title: work.label, description: draft })}>
                Post it in PostZ
              </button>
            )}
            {!IN_SHELL && postTooLong && (
              <span className="text-[11px] text-mcz-gold">
                Your posts hold {cl.limit.toLocaleString()} characters; this draft is {draft.length.toLocaleString()} — you'll trim it in the composer.
              </span>
            )}
          </div>
          {!IN_SHELL && royalty && <UseIn source="sentence" sourceId={work.id} pct={royalty.royalty_pct} text={draft} />}
          <ReportOutput work={work} />
          {!IN_SHELL && <ShareIt kind="sentence" refId={work.id} />}
          {!IN_SHELL && <SendTo from="sentenceconnectz" kind="text" item={{ title: work.label || "", text: draft }} />}
        </div>
      )}

      <RhymePad seed={rhymeSeed} />

      {s?.works?.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-white/70">Your recent pieces</h3>
          {s.works.map((w) => (
            <CopyBlock key={w.id} text={pieceText(w)} className="">
              <button onClick={() => open(w)}
                className="block w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 pr-12 text-left text-sm hover:border-white/30">
                <span className="text-white/80">{w.label}</span>
                <span className="text-white/55"> — {w.topic.slice(0, 80)}</span>
              </button>
            </CopyBlock>
          ))}
        </div>
      )}
    </div>
  );
}
