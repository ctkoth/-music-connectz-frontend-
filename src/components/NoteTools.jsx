// Under a SentenceZ note: a line-by-line check, a writing challenge and a 5-minute sprint. On the device: free, no AI.
import { useEffect, useMemo, useState } from "react";
import { analyze } from "../rhymes.js";
import { loadDict } from "./RhymePad.jsx";
import { SECTIONS, nextChallenge, wordFacts } from "../noteTools.js";

const chip = "rounded-full bg-white/5 px-2.5 py-1 text-[13px] text-white/80 ring-1 ring-white/15";
const SPRINT = 300;

export default function NoteTools({ text }) {
  const [show, setShow] = useState(false);
  const [dict, setDict] = useState(null);
  const [err, setErr] = useState("");
  const [challenge, setChallenge] = useState("");
  const [sprint, setSprint] = useState(null);   // { end, from }
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!show || dict) return;
    setErr("");
    loadDict().then(setDict).catch(() => setErr("Couldn't load the dictionary. Close and open the line check again."));
  }, [show, dict]);
  useEffect(() => {
    if (!sprint) return undefined;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [sprint]);

  const facts = useMemo(() => wordFacts(text), [text]);
  const read = useMemo(() => (show && dict ? analyze(dict, text, "near") : null), [show, dict, text]);
  const lines = read ? read.lines.filter((l) => l.words.length && !SECTIONS.includes(l.text.trim())) : [];
  const max = Math.max(1, ...lines.map((l) => l.syllables));
  const left = sprint ? Math.max(0, Math.ceil((sprint.end - now) / 1000)) : 0;
  const added = sprint ? Math.max(0, facts.total - sprint.from) : 0;
  const start = () => { setNow(Date.now()); setSprint({ end: Date.now() + SPRINT * 1000, from: facts.total }); };

  return (
    <div className="space-y-2" data-tour="sentencez-note-tools">
      <div className="flex flex-wrap gap-1">
        <button type="button" className={chip} aria-expanded={show} onClick={() => setShow(!show)}>📊 Line check</button>
        <button type="button" className={chip} onClick={() => setChallenge(nextChallenge(challenge))}>🎲 Challenge me</button>
        <button type="button" className={chip} onClick={() => (sprint ? setSprint(null) : start())}>
          {sprint ? "✕ End sprint" : "⏱ 5-min sprint"}
        </button>
      </div>
      {challenge && <p className="rounded-lg border border-mcz-gold/40 p-2 text-sm text-white/85">{challenge}</p>}
      {sprint && (
        <p role="status" className="text-sm text-mcz-cyan">
          {left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} left` : "Time! 🔥"} · {added} new word{added === 1 ? "" : "s"}
        </p>
      )}
      {show && (
        <div className="space-y-2 rounded-lg border border-white/10 bg-white/5 p-3">
          {err && <p className="text-xs text-mcz-ember">{err}</p>}
          {!dict && !err && <p className="text-xs text-white/55">Loading…</p>}
          {read && !lines.length && <p className="text-xs text-white/55">Write a line to check it.</p>}
          {lines.map((l, i) => (
            <div key={i} className="flex items-center gap-2 text-[12px]">
              <span className="w-12 shrink-0 text-white/55">{l.guessed ? "~" : ""}{l.syllables} syl</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-white/80">{l.text}</span>
                <span aria-hidden="true" className="block h-1 rounded bg-mcz-cyan/60" style={{ width: `${(l.syllables / max) * 100}%` }} />
              </span>
            </div>
          ))}
          {read && lines.length > 0 && (
            <p className="text-[12px] text-white/65">
              {read.families.length} rhyme sound{read.families.length === 1 ? "" : "s"} · {facts.fresh}% different words
              {facts.repeats.length > 0 && ` · repeats: ${facts.repeats.map(([w, c]) => `${w} ×${c}`).join(", ")}`}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
