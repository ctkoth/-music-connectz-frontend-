import { handOff } from "./handoff.js";

/** Open BookZ on a shelf ({ genre }) or on a PersonaZ, a SkillZ coach or a picker subject ({ persona }). Free: a summary says its price there. */
export const openBooks = (to) => handOff("bookz", to.persona ? "bookz-persona" : "bookz-shelves", to);
