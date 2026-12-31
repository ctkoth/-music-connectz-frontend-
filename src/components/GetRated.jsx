import { handOff } from "../handoff.js";
import { goToSpot } from "../goto.js";
import { splitLabel, skillLabel } from "../personaSkills.js";
import { skillArt } from "../skillArt.js";
import AppIcon from "./AppIcon.jsx";

// Ghostwriter skills are words on a page, so SentenceZ's coach is the one that can read them. Tap a skill and it opens there, and the score
// comes back under that skill. Punch-ins are how a take is recorded, which the page cannot show, so it is left out.
const ON_THE_PAGE = ["any_writing", "bars", "hooks", "toplines", "storytelling", "concept_development"];

// Dancer styles go to DanceZ, which watches a video and names the style it saw, so the score comes back under that style.
const DANCES = ["hip_hop", "ballet", "contemporary", "jazz", "latin", "street_jazz", "popping", "locking", "freestyle", "tap"];
// Designer skills a picture can show go to DesignZ. Software is left out: a picture does not say what it was made in.
const DESIGNS = ["any_design_skill", "graphic_design", "cover_art_design", "composition", "color_theory", "typography", "brand_identity", "ui_ux", "visual_storytelling", "icon_design"];
// Actor, Actress and Mime go to the coach that watches a scene. TV/Film genres and social posts are not a way of performing.
const ACTS = ["any_acting", "scene_work", "character_development", "monologues", "improv", "stage_acting", "screen_acting", "emotional_range"];
const MIMES = ["any_mime", "lipsync", "selfie", "drama", "comedy", "pantomime", "character_movement"];
const ACTING = { app: "actz", keys: ACTS, title: "Get rated by the acting coach", line: "Tap a skill, then film a scene. The price shows before you press.",
  open: () => goToSpot("actz", "actz-take") };
const COACHES = {
  actor: ACTING, actress: ACTING,
  mime: { app: "mimez", keys: MIMES, title: "Get rated by the mime coach", line: "Tap a skill, then film it. The price shows before you press.",
    open: () => goToSpot("mimez", "mimez-take") },
  designer: { app: "designz", keys: DESIGNS, title: "Get rated by the design coach", line: "Tap a skill, then pick your design. The price shows before you press.",
    open: (s) => handOff("designz", "design-coach", { rate_skill: s.name }) },
  ghostwriter: { app: "sentencez", keys: ON_THE_PAGE, title: "Get rated by the writing coach", line: "Tap a skill, then pick your lyrics. The price shows before you press.",
    open: (s) => handOff("sentencez", "", { skill: s.name }) },
  dancer: { app: "dancez", keys: DANCES, title: "Get rated by the dance coach", line: "Tap a style, then film it. The price shows before you press.",
    open: () => goToSpot("dancez", "dancez-take") },
};

export default function GetRated({ persona = "ghostwriter", skills, proof }) {
  const coach = COACHES[persona];
  const list = coach ? skills.filter((s) => coach.keys.some((k) => skillLabel(persona, k) === skillLabel(persona, s.name))) : [];
  if (!list.length) return null;
  return (
    <div className="rounded-2xl border border-mcz-gold/50 bg-mcz-gold/[0.07] p-3" data-tour="get-rated">
      <div className="mb-2 flex items-center gap-3">
        <AppIcon app={coach.app} className="h-14 w-14 shrink-0" />
        <p className="text-sm font-bold text-white">{coach.title} <span className="block text-xs font-normal text-white/65">{coach.line}</span></p>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {list.map((s) => {
          const { name, emoji } = splitLabel(skillLabel(persona, s.name)), art = skillArt(persona, s.name);
          const best = (proof[s.name]?.takes || []).find((t) => t.app === coach.app)?.best;
          return (
            <button key={s.name} type="button" aria-label={`Get ${name} rated${best != null ? `, best so far ${best} out of 10` : ""}`} onClick={() => coach.open(s)}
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
