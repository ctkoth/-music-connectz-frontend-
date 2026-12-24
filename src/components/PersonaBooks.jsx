import { PERSONA_LABELS, PERSONA_SKILLS } from "../personaSkills.js";
import { personaKeyFor, shelfSpot } from "../bookSkills.js";
import { handOff } from "../handoff.js";

// A button for every genre of every PersonaZ, each landing on that shelf in BookZ: the member's own first, the rest one tap away.
function Genres({ persona }) {
  return (
    <div className="space-y-1">
      <p className="text-[12px] font-semibold text-white">{PERSONA_LABELS[persona]}</p>
      <div className="flex flex-wrap gap-1.5">
        {Object.keys(PERSONA_SKILLS[persona]).map((c) => (
          <button key={c} type="button" className="min-h-[36px] rounded-md bg-mcz-pink/10 px-2.5 py-1 text-[12px] font-semibold text-pink-200 hover:bg-mcz-pink/20"
                  aria-label={`${c} books for ${PERSONA_LABELS[persona]}`} onClick={() => handOff("bookz", shelfSpot(c), { persona })}>{c} books →</button>
        ))}
      </div>
    </div>
  );
}

export default function PersonaBooks({ names }) {
  const mine = [...new Set(names.map(personaKeyFor).filter(Boolean))];
  const rest = Object.keys(PERSONA_LABELS).filter((k) => !mine.includes(k));
  return (
    <div className="space-y-2 border-t border-white/10 pt-1.5" data-tour="home-persona-books">
      <p className="text-[11px] text-white/55">Learn it in BookZ: the short version of a book for each skill, read or heard.</p>
      {mine.map((k) => <Genres key={k} persona={k} />)}
      {rest.length > 0 && (
        <details>
          <summary className="min-h-[36px] cursor-pointer py-1.5 text-[12px] font-semibold text-mcz-cyan">{mine.length ? "Every other PersonaZ" : "Pick a PersonaZ"}</summary>
          <div className="space-y-2">{rest.map((k) => <Genres key={k} persona={k} />)}</div>
        </details>
      )}
    </div>
  );
}
