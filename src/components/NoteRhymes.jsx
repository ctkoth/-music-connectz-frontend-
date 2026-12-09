// The Rhymes toggle under a SentenceZ note: what already rhymes in it, and new rhymes for a line ending.
// On the device from the same dictionary as the rhyme pad (src/rhymes.js): free, nothing sent, no AI.
import { useEffect, useMemo, useState } from "react";
import { analyze, findRhymes, noteRhymes } from "../rhymes.js";
import { loadDict } from "./RhymePad.jsx";

const KEY = "mcz_note_rhymes";
const chip = "rounded-full px-2.5 py-1 text-[13px] ring-1";

export default function NoteRhymes({ text, onPick }) {
  const [on, setOn] = useState(() => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } });
  const [dict, setDict] = useState(null);
  const [err, setErr] = useState("");
  const [chosen, setChosen] = useState("");

  useEffect(() => {
    if (!on || dict) return;
    setErr("");
    loadDict().then(setDict).catch(() => setErr("Couldn't load the rhyme dictionary. Check the connection and switch this off and on."));
  }, [on, dict]);
  const flip = () => { setOn(!on); try { localStorage.setItem(KEY, on ? "" : "1"); } catch { /* private window */ } };

  const have = useMemo(() => (on && dict ? noteRhymes(analyze(dict, text, "near")) : null), [on, dict, text]);
  const word = have?.ends.includes(chosen) ? chosen : have?.ends[0] || "";
  const found = useMemo(() => (dict && word ? findRhymes(dict, word, { limit: 24 }) : null), [dict, word]);
  const used = new Set((text.toLowerCase().match(/[a-z']+/g)) || []);

  return (
    <div className="space-y-2" data-tour="sentencez-note-rhymes">
      <button type="button" role="switch" aria-checked={on} onClick={flip}
              className={`${chip} ${on ? "bg-mcz-cyan/20 text-mcz-cyan ring-mcz-cyan/40" : "bg-white/5 text-white/70 ring-white/15"}`}>
        🎤 Rhymes {on ? "on" : "off"} · free
      </button>
      {on && (
        <div className="space-y-3 rounded-lg border border-white/10 bg-white/5 p-3">
          {err && <p className="text-xs text-mcz-ember">{err}</p>}
          {!dict && !err && <p className="text-xs text-white/55">Loading the rhyme dictionary…</p>}
          {have && (
            <>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-white">In your note</p>
                {have.sets.length ? have.sets.map((s, i) => <p key={i} className="text-sm text-white/75">{s.join(" · ")}</p>)
                  : <p className="text-xs text-white/50">Nothing rhymes yet.</p>}
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-white">New ideas</p>
                {!word && <p className="text-xs text-white/50">Write a line and ideas for its last word show here.</p>}
                {word && (
                  <>
                    <div className="flex flex-wrap items-center gap-1" aria-label="Rhyme with">
                      <span className="text-[11px] text-white/50">for</span>
                      {have.ends.slice(0, 5).map((w) => (
                        <button key={w} type="button" aria-pressed={w === word} onClick={() => setChosen(w)}
                                className={`${chip} ${w === word ? "text-mcz-gold ring-mcz-gold/50" : "text-white/60 ring-white/10"}`}>{w}</button>
                      ))}
                    </div>
                    {found && !found.known && <p className="text-xs text-white/50">“{word}” isn't in the dictionary. Pick another ending.</p>}
                    {found?.known && [["perfect", "Exact"], ["near", "Slant"], ["multi", "Multi"]].map(([k, label]) => {
                      const rows = found[k].filter((r) => !used.has(r.word.toLowerCase()));
                      return rows.length > 0 && (
                        <div key={k} className="flex flex-wrap items-center gap-1">
                          <span className="w-10 text-[11px] text-white/50">{label}</span>
                          {rows.map((r) => (
                            <button key={r.word} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onPick(r.word)}
                                    className={`${chip} bg-white/5 text-white/85 ring-white/10`}>{r.word}</button>
                          ))}
                        </div>
                      );
                    })}
                    <p className="text-[11px] text-white/45">Tap one to add it at your cursor.</p>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
