// 🎤 Rhyme pad: write lyrics with the rhymes marked and each line's syllables counted, and a rhyme finder beside it
// (perfect, near and multisyllabic). Everything happens on this device from the CMU Pronouncing Dictionary
// (src/rhymes.js, public/rhymes/words.txt); nothing is sent, nothing is charged, no AI runs.
//
// Families are marked with a coloured UNDERLINE and a letter, never by recolouring the words: identity is never colour
// alone (the letter matches the legend), and the words keep the text ink. Eight colours, the dataviz palette's dark steps,
// validated against this app's surface; a ninth family is underlined dotted with its letter rather than reusing a colour.
import { useEffect, useMemo, useRef, useState } from "react";
import { analyze, findRhymes, parseDict } from "../rhymes.js";
import { RHYME_COLORS, SECTIONS, fmtStyle, headerOf, labelOf, sectionsOf, tint } from "../lyricStyle.js";
import LyricStylePanel, { useLyricLook } from "./LyricStylePanel.jsx";

const PALETTE = RHYME_COLORS;
const LETTER = (i) => (i < 26 ? String.fromCharCode(65 + i) : `${i + 1}`);
const DRAFT_KEY = "mcz_rhyme_pad";
const OPEN_KEY = "mcz_rhyme_pad_open";
const DICT_URL = "/rhymes/words.txt";

let dictPromise = null;
export function loadDict() {
  dictPromise ||= fetch(DICT_URL).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.text(); })
    .then(parseDict).catch((e) => { dictPromise = null; throw e; });
  return dictPromise;
}
const read = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window: the pad still works */ } };

export default function RhymePad({ seed = null }) {
  const [open, setOpen] = useState(() => read(OPEN_KEY, "") === "1");
  const [dict, setDict] = useState(null);
  const [err, setErr] = useState("");
  const [text, setText] = useState(() => read(DRAFT_KEY, ""));
  const [mode, setMode] = useState("perfect");
  const [query, setQuery] = useState("");
  const [rare, setRare] = useState(false);
  const area = useRef(null);
  const box = useRef(null);
  const { prefs, look, canPick, setLook } = useLyricLook();

  useEffect(() => {
    if (!open || dict) return;
    loadDict().then(setDict).catch(() => setErr("Couldn't load the pronouncing dictionary. Check the connection and open the pad again."));
  }, [open, dict]);
  useEffect(() => { const t = setTimeout(() => write(DRAFT_KEY, text), 400); return () => clearTimeout(t); }, [text]);

  // "Check the rhymes" on a written piece hands its text here. Replacing what is already in the pad is asked first.
  const lastSeed = useRef(seed?.n || 0);
  useEffect(() => {
    if (!seed || seed.n === lastSeed.current) return;
    lastSeed.current = seed.n;
    if (text.trim() && text !== seed.text && !window.confirm("Replace what's in the rhyme pad with this piece?")) return;
    setText(seed.text); setOpen(true); write(OPEN_KEY, "1");
    setTimeout(() => { try { box.current?.scrollIntoView({ behavior: "smooth", block: "start" }); } catch { /* old browser */ } }, 50);
  }, [seed]); // eslint-disable-line react-hooks/exhaustive-deps

  // Header lines ("[Verse 1]") are labels, not lyrics: they are left out of the rhyme and syllable reading.
  const plain = useMemo(() => text.split("\n").map((l) => (headerOf(l) ? "" : l)).join("\n"), [text]);
  const a = useMemo(() => (dict ? analyze(dict, plain, mode) : null), [dict, plain, mode]);
  const parts = useMemo(() => sectionsOf(text.split("\n")), [text]);
  const [q, setQ] = useState("");
  useEffect(() => { const t = setTimeout(() => setQ(query.trim()), 250); return () => clearTimeout(t); }, [query]);
  const found = useMemo(() => (dict && q ? findRhymes(dict, q, { rare }) : null), [dict, q, rare]);

  const insert = (word) => {
    const el = area.current;
    const at = el ? el.selectionStart ?? text.length : text.length;
    const end = el ? el.selectionEnd ?? at : at;
    const before = text.slice(0, at);
    const pad = before && !/\s$/.test(before) ? " " : "";
    const next = `${before}${pad}${word}${text.slice(end)}`;
    setText(next);
    requestAnimationFrame(() => { if (el) { el.focus(); const c = at + pad.length + word.length; el.setSelectionRange(c, c); } });
  };

  if (!open) {
    return (
      <section ref={box} className="neon-frame space-y-2 p-4" data-tour="sentencez-rhymes">
        <h3 className="text-sm font-semibold text-white">🎤 Rhyme pad</h3>
        <p className="text-xs text-white/60">Write lyrics with the rhymes marked and every line's syllables counted, and find perfect, near and
          multisyllabic rhymes. Free, on this device — nothing is sent and no AI runs.</p>
        <button type="button" className="re-btn !w-auto px-4" onClick={() => { setOpen(true); write(OPEN_KEY, "1"); }}>
          Open the rhyme pad · free
        </button>
        <p className="text-[11px] text-white/45">Loads a pronouncing dictionary once (about 0.8 MB).</p>
      </section>
    );
  }

  return (
    <section ref={box} className="neon-frame space-y-3 p-4" data-tour="sentencez-rhymes">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-white">🎤 Rhyme pad</h3>
        <div className="flex gap-1" role="group" aria-label="What counts as a rhyme">
          {[["perfect", "Exact rhymes"], ["near", "Slant too"]].map(([k, l]) => (
            <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)}
                    className={`rounded-full px-2.5 py-1 text-[11px] ring-1 ${mode === k ? "bg-mcz-cyan/20 text-mcz-cyan ring-mcz-cyan/40" : "bg-white/5 text-white/60 ring-white/10"}`}>{l}</button>
          ))}
        </div>
      </div>
      {err && <p className="text-xs text-mcz-ember">{err}</p>}
      {!dict && !err && <p className="text-xs text-white/55">Loading the pronouncing dictionary…</p>}

      <LyricStylePanel prefs={prefs} look={look} canPick={canPick} onChange={setLook} />

      <textarea ref={area} className="neon-input min-h-48 w-full font-mono" style={{ fontSize: look.size }} value={text} onChange={(e) => setText(e.target.value)}
                placeholder="Write a verse. Rhymes get marked below as you go." aria-label="Rhyme pad" spellCheck={false} />

      {a && text.trim() && (
        <div className="space-y-2">
          {a.families.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-white/60" aria-label="Rhyme families">
              {a.families.map((f, i) => {
                const first = a.lines.flatMap((l) => l.words.filter((w) => w.family === i).map((w) => l.text.slice(w.start, w.end)))[0];
                return (
                  <span key={f.key} className="inline-flex items-center gap-1 rounded bg-white/5 px-1.5 py-0.5 text-white/80">
                    <span aria-hidden="true" className="inline-block h-1 w-3 rounded" style={i < PALETTE.length ? { background: look.rhymes[i] } : { borderTop: "2px dotted #ffffff80" }} />
                    {LETTER(i)} · {first} ×{f.count}
                  </span>
                );
              })}
            </div>
          )}
          <div className="overflow-x-auto rounded-lg border border-white/10 bg-black/25 p-2 font-mono leading-7" style={{ fontSize: look.size }}>
            {a.lines.map((l, li) => {
              const part = parts[li] || {};
              const col = part.section ? look.sections[part.section] : null;
              const raw = text.split("\n")[li] ?? "";
              return (
              <div key={li} className="flex gap-3 rounded-sm"
                   style={col ? { borderLeft: `4px solid ${col}`, background: tint(col, part.header ? 0.22 : 0.09), paddingLeft: 6 } : { paddingLeft: 10 }}>
                <span className="w-8 shrink-0 text-right text-[11px] text-white/40" title={l.guessed ? "Some words aren't in the dictionary — counted from spelling" : "Syllables"}>
                  {!part.header && l.text.trim() ? `${l.guessed ? "~" : ""}${l.syllables}` : ""}
                </span>
                {part.header ? (
                  <span className="min-w-0 font-semibold" style={{ color: col, ...fmtStyle(look.fmt, part.section) }}>{raw.trim()}</span>
                ) : (
                <span className="min-w-0 whitespace-pre-wrap break-words text-white/85" style={part.section ? fmtStyle(look.fmt, part.section) : undefined}>
                  {pieces(l).map((p, pi) => (p.w && p.w.family >= 0 ? (
                    <button key={pi} type="button" onClick={() => setQuery(p.text)} title={`Family ${LETTER(p.w.family)} — find rhymes for “${p.text}”`}
                            className="text-white" style={{ ...fmtStyle(look.fmt, `r${p.w.family}`), textDecoration: "underline", textDecorationThickness: "3px", textUnderlineOffset: "4px",
                              textDecorationColor: look.rhymes[p.w.family] || "#ffffff80", textDecorationStyle: p.w.family < PALETTE.length ? "solid" : "dotted" }}>
                      {p.text}<sup className="ml-px text-[9px] text-white/55">{LETTER(p.w.family)}</sup>
                    </button>
                  ) : p.w ? (
                    <button key={pi} type="button" onClick={() => setQuery(p.text)} title={p.w.guessed ? "Not in the dictionary — read from its spelling" : `Find rhymes for “${p.text}”`}
                            className={p.w.guessed ? "italic text-white/70" : ""}>{p.text}</button>
                  ) : <span key={pi}>{p.text}</span>))}
                </span>
                )}
              </div>
              );
            })}
          </div>
          {parts.some((x) => x.section) && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-white/60" aria-label="Parts of the song">
              {SECTIONS.filter((sx) => parts.some((x) => x.section === sx.key)).map((sx) => (
                <span key={sx.key} className="inline-flex items-center gap-1 rounded bg-white/5 px-1.5 py-0.5 text-white/80">
                  <span aria-hidden="true" className="inline-block h-3 w-1 rounded" style={{ background: look.sections[sx.key] }} />
                  {labelOf(sx.key)} ×{parts.filter((x) => x.section === sx.key && x.header).length}
                </span>
              ))}
            </div>
          )}
          <p className="text-[11px] leading-relaxed text-white/45">
            Numbers are syllables per line; <span className="italic">italic</span> words aren't in the dictionary, so their count (marked ~) and
            rhymes are read from spelling — a guess. Short words like "the" only count at the end of a line. Tap any word to find its rhymes.
            Put a line like [Verse 1], [Chorus], [Bridge], [Intro] or [Outro] before a part and it is coloured as that part.
          </p>
        </div>
      )}

      <div className="space-y-2 rounded-lg border border-white/10 bg-white/5 p-3" data-tour="sentencez-rhyme-finder">
        <div className="flex flex-wrap items-center gap-2">
          <input className="neon-input flex-1" placeholder="Find rhymes for a word or a phrase" value={query}
                 onChange={(e) => setQuery(e.target.value)} aria-label="Find rhymes for" />
          <label className="flex items-center gap-1 text-[11px] text-white/60">
            <input type="checkbox" checked={rare} onChange={(e) => setRare(e.target.checked)} /> Rarer words and names
          </label>
        </div>
        {found && found.unknown.length > 0 && (
          <p className="text-xs text-mcz-gold">“{found.unknown.join("”, “")}” isn't in the dictionary, so there's nothing to rhyme it on — try a word that
            sounds like it. (About {found.syllables} syllable{found.syllables === 1 ? "" : "s"}, counted from spelling.)</p>
        )}
        {found?.known && (
          <>
            <p className="text-[11px] text-white/50">{found.syllables} syllable{found.syllables === 1 ? "" : "s"} · common words first · tap one to put it in the pad</p>
            {[["perfect", "Perfect", "the same sounds from the stressed vowel on"], ["near", "Near", "same vowels, a close ending — slant"],
              ["multi", "Multi", "the same vowels over the last syllables, consonants free"]].map(([k, label, what]) => (
              <div key={k} className="space-y-1">
                <p className="text-xs text-white/70"><span className="font-semibold text-white">{label}</span> — {what} ({found[k].length})</p>
                {found[k].length ? (
                  <div className="flex flex-wrap gap-1">
                    {found[k].map((r) => (
                      <button key={r.word} type="button" onClick={() => insert(r.word)}
                              className={`rounded-full bg-white/5 px-2 py-0.5 text-[12px] ring-1 ring-white/10 hover:text-mcz-cyan ${r.level > 8 ? "text-white/50" : "text-white/85"}`}>
                        {r.word}
                      </button>
                    ))}
                  </div>
                ) : <p className="text-[11px] text-white/40">None{k === "multi" && found.syllables < 2 ? " — a multi needs two syllables or more" : ""}.</p>}
              </div>
            ))}
          </>
        )}
      </div>
      <p className="text-[10px] text-white/35">
        Pronunciations: CMU Pronouncing Dictionary; how common a word is: SCOWL — <a className="underline" href="/licenses/rhymes.txt" target="_blank" rel="noreferrer">licences</a>.
        Your draft stays on this device.
      </p>
    </section>
  );
}

/** A line cut into words (with their analysis) and the text between them. */
function pieces(line) {
  const out = [];
  let at = 0;
  for (const w of line.words) {
    if (w.start > at) out.push({ text: line.text.slice(at, w.start) });
    out.push({ text: line.text.slice(w.start, w.end), w });
    at = w.end;
  }
  if (at < line.text.length) out.push({ text: line.text.slice(at) });
  return out;
}
