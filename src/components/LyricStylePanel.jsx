// Font size for everyone; the colour of each part of the song and of each rhyme family for Premium and StatZ.
// One saved look (on this device) shared by the rhyme pad and SentenceZ, so a pick made in one is in the other.
import { useMemo, useState } from "react";
import { useAuth } from "../auth/AuthContext.jsx";
import { goToSpot } from "../goto.js";
import { SECTIONS, SIZE, canPickColors, cleanColor, cleanFmt, cleanPrefs, cleanSize, effective, isCustom } from "../lyricStyle.js";

const STYLE_KEY = "mcz_lyric_style";
const LETTER = (i) => (i < 26 ? String.fromCharCode(65 + i) : `${i + 1}`);
const read = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window: the look still works this visit */ } };

export function useLyricLook() {
  const { user } = useAuth();
  const tier = user?.tier || "free";
  const [prefs, setPrefs] = useState(() => { try { return cleanPrefs(JSON.parse(read(STYLE_KEY, "{}"))); } catch { return cleanPrefs({}); } });
  const look = useMemo(() => effective(prefs, tier), [prefs, tier]);
  const setLook = (next) => { const p = cleanPrefs(next); setPrefs(p); write(STYLE_KEY, JSON.stringify(p)); };
  return { prefs, look, canPick: canPickColors(tier), setLook };
}

const FREE_NOTE = "Everyone gets the colours and the font size. Premium and StatZ choose each colour and make any part bold or italic.";

export default function LyricStylePanel({ prefs, look, canPick, onChange }) {
  const standalone = !!import.meta.env.VITE_STANDALONE;
  const setSize = (n) => onChange({ ...prefs, size: cleanSize(n) });
  const setSection = (k, v) => onChange({ ...prefs, sections: { ...prefs.sections, [k]: cleanColor(v, prefs.sections[k]) } });
  const setRhyme = (i, v) => onChange({ ...prefs, rhymes: prefs.rhymes.map((c, j) => (j === i ? cleanColor(v, c) : c)) });
  const flip = (key, ch) => {
    const cur = prefs.fmt[key] || "";
    const next = cur.includes(ch) ? cur.replace(ch, "") : cur + ch;
    onChange({ ...prefs, fmt: cleanFmt({ ...prefs.fmt, [key]: next }) });
  };
  const swatch = (value, onPick, label, key) => (
    <div key={label} className={`flex items-center gap-1.5 text-[11px] ${canPick ? "text-white/80" : "text-white/45"}`}>
      <input type="color" value={value} disabled={!canPick} onChange={(e) => onPick(e.target.value)} aria-label={`${label} colour`}
             className="h-6 w-8 cursor-pointer rounded border border-white/20 bg-transparent p-0 disabled:cursor-not-allowed" />
      {label}
      {[["b", "B", "font-extrabold"], ["i", "I", "italic"]].map(([ch, face, cls]) => (
        <button key={ch} type="button" disabled={!canPick} aria-pressed={(look.fmt[key] || "").includes(ch)} aria-label={`${label} ${ch === "b" ? "bold" : "italic"}`}
                onClick={() => flip(key, ch)}
                className={`h-6 w-6 rounded text-xs ${cls} ${(look.fmt[key] || "").includes(ch) ? "bg-mcz-cyan/30 text-mcz-cyan" : "bg-white/5 text-white/70"} disabled:cursor-not-allowed`}>{face}</button>
      ))}
    </div>
  );
  return (
    <details className="rounded-lg border border-white/10 bg-white/5 p-3" data-tour="sentencez-rhyme-style">
      <summary className="cursor-pointer text-xs font-semibold text-white/85">🎨 Font size, colours, bold &amp; italic · free on this device</summary>
      <div className="mt-3 space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-white/70">
          <span className="font-semibold text-white">Font size</span>
          <button type="button" className="re-btn !w-auto px-2.5 py-1" aria-label="Smaller text" disabled={prefs.size <= SIZE.min} onClick={() => setSize(prefs.size - SIZE.step)}>A−</button>
          <input type="range" min={SIZE.min} max={SIZE.max} step={SIZE.step} value={prefs.size} onChange={(e) => setSize(e.target.value)} aria-label="Font size" className="w-32" />
          <button type="button" className="re-btn !w-auto px-2.5 py-1" aria-label="Larger text" disabled={prefs.size >= SIZE.max} onClick={() => setSize(prefs.size + SIZE.step)}>A+</button>
          <span>{prefs.size} px</span>
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-white">Parts of the song</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">{SECTIONS.map((s) => swatch(look.sections[s.key], (v) => setSection(s.key, v), s.label, s.key))}</div>
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-white">Rhymes (the pad also gives each family a letter, so colour is never the only clue)</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">{look.rhymes.map((c, i) => swatch(c, (v) => setRhyme(i, v), `Rhyme ${LETTER(i)}`, `r${i}`))}</div>
        </div>
        {!canPick ? (
          <p className="text-[11px] text-white/55">{FREE_NOTE}{!standalone && (
            <> <button type="button" className="font-semibold underline" onClick={() => goToSpot("membershipz", "membershipz-plans")}>See Premium</button></>)}
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/55">
            <span>Saved on this device. If your plan lapses your picks are kept and the defaults show until it is back.</span>
            {isCustom(prefs) && <button type="button" className="underline" onClick={() => onChange({ ...prefs, sections: {}, rhymes: [], fmt: {} })}>Back to the default colours</button>}
          </div>
        )}
      </div>
    </details>
  );
}
