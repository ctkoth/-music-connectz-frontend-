import { useState } from "react";
import { genreGroupsFor, genreTitle, personaGenreLabel } from "../personaGenres.js";

export const GENRES_MAX = 20; // the server's ceiling (personaz.SKILL_GENRES_MAX)

// Tap as many as apply. A <select> could only add one per opening, and on a phone it reads as
// a pick-one radio list.
export default function GenreMulti({ personaKey, value = [], onChange, label }) {
  const [open, setOpen] = useState(false);
  const title = genreTitle(personaKey);
  const full = value.length >= GENRES_MAX;
  const toggle = (g) => onChange(value.includes(g) ? value.filter((x) => x !== g) : [...value, g]);
  return (
    <div className="w-full text-[11px] text-white/60">
      <div className="flex flex-wrap items-center gap-1.5">
        {value.map((g) => (
          <button key={g} type="button" className="pill !py-0.5" onClick={() => toggle(g)} aria-label={`Remove ${g}`}>
            {personaGenreLabel(g)} <span className="text-white/55">✕</span>
          </button>
        ))}
        <button type="button" aria-expanded={open} aria-label={`${title} for ${label}`} onClick={() => setOpen(!open)}
          className="rounded-full border border-mcz-cyan/50 px-3 py-1 text-mcz-cyan">
          {open ? "Done" : `+ ${title.toLowerCase()}`}
        </button>
      </div>
      {open && (
        <div className="mt-2 space-y-2 rounded-lg border border-white/10 bg-black/30 p-2">
          <p>Tap all that apply ({value.length} of {GENRES_MAX}), then Save.</p>
          {genreGroupsFor(personaKey).map((grp) => (
            <div key={grp.key}>
              <p className="mb-1 font-bold text-white/70">{grp.emoji} {grp.label}</p>
              <div className="flex flex-wrap gap-1.5">
                {grp.genres.map(([name, emoji]) => {
                  const on = value.includes(name);
                  return (
                    <button key={name} type="button" aria-pressed={on} disabled={!on && full} onClick={() => toggle(name)}
                      className={`rounded-full border px-2.5 py-1 disabled:opacity-40 ${on ? "border-mcz-cyan bg-mcz-cyan/20 text-white" : "border-white/15"}`}>
                      {name} {emoji}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
