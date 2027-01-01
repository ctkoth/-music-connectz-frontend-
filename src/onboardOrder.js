// The first session's order, as pure decisions (runs in node). Corey, Dec 31 2026: Settings, ZodiacZ, PersonaZ, PersonalitieZ, SkillZ, PostZ, in that
// order. Notifications come once there is a post to hear back about, then the first score and the ratings. nextMove.js walks the same path.
import { FOCUS_COACHES } from "./focus.js";
import { personaKeyFor } from "./bookSkills.js";

// Persona → its default coach. Mirrors PERSONA_COACH in the server's personaz.py.
const PERSONA_COACH = { band: "songz" };

export const CORE = ["score", "post", "rate"];          // what the completion bonus asks for
export const ORDER = ["settings", "birthday", "profile", "type", "skills", "post", "notify", "score", "rate", "photo", "bio", "details", "seeking", "links",
  "heritage", "languages", "religion", "politics", "preferences", "substances", "health", "refer"];

/** Steps in ORDER; unknown keys keep their place at the end. */
export const ordered = (steps) => [...steps].sort((a, b) => (ORDER.indexOf(a.key) + 99) % 99 - (ORDER.indexOf(b.key) + 99) % 99);
/** The one step to show up front: the first not done and not skipped. */
export const nextStep = (steps) => ordered(steps).find((s) => !s.done && !s.skipped) || null;
export const coreDone = (steps) => CORE.every((k) => steps.find((s) => s.key === k)?.done);

/** Which coach a new member's first score opens: the one they tried before joining, else one they picked
 *  ("I'm here for…" seeds), else their persona's default, else SingZ. Only a real coach key is ever returned. */
export function firstCoach({ trialApp = "", seeds = [], personas = [] } = {}) {
  if (FOCUS_COACHES.includes(trialApp)) return trialApp;
  return seeds.find((k) => FOCUS_COACHES.includes(k)) 
    || (personas || []).map((p) => PERSONA_COACH[personaKeyFor(p?.key || p?.name || p)]).find(Boolean) || "singz";
}
