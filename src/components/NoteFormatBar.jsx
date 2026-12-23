// SentenceZ: font family, text colour, and find & replace. Free at every tier (they are ordinary writing tools); on the device.
import { useMemo, useState } from "react";
import { BASE_SIZE, FONTS, SIZES, TEXT_COLORS, cleanSize, findMatches, stepSize } from "../noteFormat.js";
import { blocksOf } from "../lyricDecor.js";

function allMatches(editor, query, opts) {
  const out = [];
  for (const b of blocksOf(editor.state.doc)) {
    for (const m of findMatches(b.text, query, opts)) out.push({ from: b.pos + 1 + m.start, to: b.pos + 1 + m.end });
  }
  return out;
}

export default function NoteFormatBar({ editor }) {
  const [said, setSaid] = useState("");
  const [find, setFind] = useState("");
  const [rep, setRep] = useState("");
  const [open, setOpen] = useState(false);
  const [matchCase, setMatchCase] = useState(false);
  const [whole, setWhole] = useState(false);
  const [at, setAt] = useState(-1);
  const [, tick] = useState(0);
  const opts = useMemo(() => ({ matchCase, whole }), [matchCase, whole]);
  if (!editor) return null;
  const matches = open && find ? allMatches(editor, find, opts) : [];
  const keep = (e) => e.preventDefault();

  const go = (i) => {
    if (!matches.length) return;
    const k = ((i % matches.length) + matches.length) % matches.length;
    setAt(k);
    editor.chain().focus().setTextSelection(matches[k]).scrollIntoView().run();
  };
  const replaceOne = () => {
    if (!matches.length) return;
    const k = at >= 0 && at < matches.length ? at : 0;
    const m = matches[k];
    editor.chain().focus().insertContentAt({ from: m.from, to: m.to }, rep).run();
    tick((n) => n + 1);
    setSaid(`Replaced 1. ${Math.max(0, matches.length - 1)} left.`);
  };
  const replaceAll = () => {
    if (!matches.length) return;
    const n = matches.length;
    // last to first, so earlier positions stay true as the text changes length
    editor.chain().focus().command(({ tr }) => { for (const m of [...matches].reverse()) tr.insertText(rep, m.from, m.to); return true; }).run();
    setAt(-1); tick((x) => x + 1);
    setSaid(`Replaced ${n}. Undo brings them all back.`);
  };

  return (
    <div className="space-y-2" data-tour="sentencez-format">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Font and colour">
        <select aria-label="Font" data-nomemo="true" className="neon-input !w-auto !py-1 text-sm" defaultValue=""
                onChange={(e) => { const v = e.target.value; if (v === "") editor.chain().focus().clearNoteFont().run(); else editor.chain().focus().setNoteFont(v).run(); }}>
          <option value="">Font…</option>
          {FONTS.map((f) => <option key={f.key} value={f.key} style={{ fontFamily: f.css }}>{f.label}</option>)}
        </select>
        <div className="flex items-center gap-1" role="group" aria-label="Text size">
          <button type="button" title="Smaller text" aria-label="Smaller text" onMouseDown={keep} className="h-8 rounded border border-white/20 px-2 text-xs text-white/85"
                  onClick={() => editor.chain().focus().setNoteSize(stepSize(editor.getAttributes("noteStyle").size, -1)).run()}>A−</button>
          <select aria-label="Text size" data-nomemo="true" className="neon-input !w-auto !py-1 text-sm" value={cleanSize(editor.getAttributes("noteStyle").size) || ""}
                  onChange={(e) => { const v = e.target.value; if (v === "") editor.chain().focus().clearNoteSize().run(); else editor.chain().focus().setNoteSize(Number(v)).run(); tick((n) => n + 1); }}>
            <option value="">Size ({BASE_SIZE})</option>
            {SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <button type="button" title="Bigger text" aria-label="Bigger text" onMouseDown={keep} className="h-8 rounded border border-white/20 px-2 text-sm font-bold text-white/85"
                  onClick={() => editor.chain().focus().setNoteSize(stepSize(editor.getAttributes("noteStyle").size, 1)).run()}>A+</button>
        </div>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Text colour">
          {TEXT_COLORS.map((c) => (
            <button key={c.color} type="button" title={c.label} aria-label={`${c.label} text`} onMouseDown={keep}
                    onClick={() => editor.chain().focus().setNoteColor(c.color).run()}
                    className="h-6 w-6 rounded-full border border-white/30" style={{ background: c.color }} />
          ))}
          <button type="button" title="Back to the normal colour" aria-label="Normal text colour" onMouseDown={keep}
                  onClick={() => editor.chain().focus().clearNoteColor().run()}
                  className="h-6 rounded-full border border-white/30 px-2 text-[11px] text-white/75">Normal</button>
        </div>
        <button type="button" aria-pressed={open} onClick={() => setOpen(!open)}
                className={`rounded-full px-2.5 py-1 text-[12px] ring-1 ${open ? "bg-mcz-cyan/20 text-mcz-cyan ring-mcz-cyan/40" : "bg-white/5 text-white/75 ring-white/15"}`}>🔎 Find &amp; replace</button>
      </div>
      <p className="text-[11px] text-white/50">Font, size and colour apply to the text you have selected (or what you type next). Free, on this device; they travel into the Word file.</p>
      {open && (
        <div className="space-y-2 rounded-lg border border-white/10 bg-white/5 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <input className="neon-input flex-1" placeholder="Find" aria-label="Find" value={find} onChange={(e) => { setFind(e.target.value); setAt(-1); }} />
            <input className="neon-input flex-1" placeholder="Replace with" aria-label="Replace with" value={rep} onChange={(e) => setRep(e.target.value)} />
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-white/70">
            <label className="flex items-center gap-1"><input type="checkbox" checked={matchCase} onChange={(e) => { setMatchCase(e.target.checked); setAt(-1); }} /> Match case</label>
            <label className="flex items-center gap-1"><input type="checkbox" checked={whole} onChange={(e) => { setWhole(e.target.checked); setAt(-1); }} /> Whole words</label>
            <span aria-live="polite">{find ? `${matches.length} found${at >= 0 && matches.length ? ` · on ${at + 1}` : ""}` : "Type to search"}</span>
          </div>
          {said && <p role="status" className="text-xs text-emerald-300">{said}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="re-btn !w-auto px-3 py-1 text-xs" disabled={!matches.length} onMouseDown={keep} onClick={() => go(at + 1)}>Next</button>
            <button type="button" className="re-btn !w-auto px-3 py-1 text-xs" disabled={!matches.length} onMouseDown={keep} onClick={() => go(at - 1)}>Previous</button>
            <button type="button" className="re-btn !w-auto px-3 py-1 text-xs" disabled={!matches.length} onMouseDown={keep} onClick={replaceOne}>Replace</button>
            <button type="button" className="re-btn !w-auto px-3 py-1 text-xs" disabled={!matches.length} onMouseDown={keep} onClick={replaceAll}>Replace all ({matches.length})</button>
          </div>
        </div>
      )}
    </div>
  );
}
