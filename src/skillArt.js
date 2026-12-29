// Corey's art for single skills (public/skill-art/<skill key>.jpg, 384px). Every picture spells its skill's name, so where it is drawn
// big the name is not written beside it. A skill not listed keeps its emoji and name: add the file, then the key here.
import { skillLabel, skillsFor } from "./personaSkills.js";

export const DRAWN_SKILLS = new Set([
  "alternative_rap", "boom_bap", "chopper", "cloud_rap", "club_rap", "conscious_rap", "crunk", "pop_rap", "trap",
]);
/** A skill is stored under its key ("trap") or its label ("Trap 🏚️"); either finds the picture, or null. */
export function skillArt(personaKey, stored) {
  const all = skillsFor(personaKey);
  const label = skillLabel(personaKey, stored);
  const key = Object.keys(all).find((k) => all[k] === label);
  return DRAWN_SKILLS.has(key) ? `/skill-art/${key}.jpg` : null;
}
