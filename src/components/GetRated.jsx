import { handOff } from "../handoff.js";
import { splitLabel, skillLabel } from "../personaSkills.js";
import { skillArt } from "../skillArt.js";
import AppIcon from "./AppIcon.jsx";

// Ghostwriter skills are words on a page, so SentenceZ's coach is the one that can read them. Tap a skill and it opens there, and the score
// comes back under that skill. Punch-ins are how a take is recorded, which the page cannot show, so it is left out.
const ON_THE_PAGE = ["any_writing", "bars", "hooks", "toplines", "storytelling", "concept_development"];

export default function GetRated({ skills, proof }) {
  const key = (s) => ON_THE_PAGE.find((k) => skillLabel("ghostwriter", k) === skillLabel("ghostwriter", s.name));
  const list = skills.filter(key);
  if (!list.length) return null;
  return (
    <div className="rounded-2xl border border-mcz-gold/50 bg-mcz-gold/[0.07] p-3" data-tour="get-rated">
      <div className="mb-2 flex items-center gap-3">
        <AppIcon app="sentencez" className="h-14 w-14 shrink-0" />
        <p className="text-sm font-bold text-white">Get rated by the writing coach <span className="block text-xs font-normal text-white/65">Tap a skill, then pick your lyrics. The price shows before you press.</span></p>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {list.map((s) => {
          const { name, emoji } = splitLabel(skillLabel("ghostwriter", s.name)), art = skillArt("ghostwriter", s.name);
          const best = (proof[s.name]?.takes || []).find((t) => t.app === "sentencez")?.best;
          return (
            <button key={s.name} type="button" aria-label={`Get ${name} rated${best != null ? `, best so far ${best} out of 10` : ""}`} onClick={() => handOff("sentencez", "", { skill: s.name })}
              className="flex w-24 shrink-0 flex-col items-center rounded-xl border border-white/15 bg-black/40 p-1 transition active:scale-95">
              {art ? <img src={art} alt="" className="aspect-square w-full rounded-lg object-cover" /> : <span className="flex h-20 flex-col items-center justify-center text-xs"><span className="text-3xl">{emoji}</span>{name}</span>}
              <b className="py-1 text-sm text-mcz-gold">{best != null ? `${best}/10` : "Rate it"}</b>
            </button>
          );
        })}
      </div>
    </div>
  );
}
