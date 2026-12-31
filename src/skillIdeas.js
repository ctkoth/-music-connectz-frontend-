import { PERSONA_SKILLS, findSkill, skillLabel, splitLabel } from "./personaSkills.js";
import { groupOfSkill } from "./skillGroupArt.js";

// "Goes with what you added": the next few skills to offer, from the ones already on the profile. Pure, so it runs under plain node.
// Three sources, in this order: a skill they already hold under another PersonaZ, the rest of the group they last tapped in, and the
// group that is used alongside it. It is a rule about the skill list, not a guess about the member, and it never adds anything itself.
export const ALONGSIDE = {
  "String Instruments": "Performance", "Keyboard Instruments": "Performance", "Percussion Instruments": "Performance",
  Rapping: "Performance", Singing: "Performance", Performance: "Release Craft",
  "Music DAWs": ["Production Techniques", "Engineering Skills"], "Production Techniques": "Music DAWs", "Engineering Skills": "Music DAWs",
  "Design Software": "Design Skills", "Design Skills": "Design Software", "Video Software": "Video Skills", "Video Skills": "Video Software",
  Languages: "Build Skills", "Build Skills": "Languages", Acting: "TV/Film Genres", "TV/Film Genres": "Acting", Content: "Acting",
  "Dance Styles": "Performance", "DJ Craft": "DJ Gear", "DJ Gear": "DJ Craft", "DJ Sets": "DJ Craft",
  Leadership: "Operations", Operations: "Leadership", Training: "Coaching", Coaching: "Training",
};
const general = (k) => k.startsWith("any_");   // "Any Rapping" is a catch-all, not an idea

/** { from: "Trap", keys: [...] }, or null when nothing has been added yet or nothing is left to offer. `others` is every PersonaZ held. */
export function skillIdeas(personaKey, skills, others = [], max = 6) {
  const tree = PERSONA_SKILLS[personaKey];
  const last = (skills || [])[(skills || []).length - 1];
  if (!tree) return null;
  const free = (k) => !general(k) && !findSkill(personaKey, skills, k);
  const all = Object.values(tree).flatMap((g) => Object.keys(g));
  const held = (others || []).filter((p) => p.key !== personaKey).flatMap((p) => (p.skills || []).map((s) => skillLabel(p.key, s.name || s)));
  const shared = all.filter((k) => free(k) && held.includes(skillLabel(personaKey, k)));
  const key = last && all.find((k) => skillLabel(personaKey, k) === skillLabel(personaKey, last.name));
  const group = key && groupOfSkill(tree, key);
  let same = [], beside = [];
  if (group) {
    const keys = Object.keys(tree[group]), i = keys.indexOf(key);
    same = [...keys.slice(i + 1), ...keys.slice(0, i)].filter(free);        // the ones listed next to it come first
    beside = [ALONGSIDE[group] || []].flat().flatMap((g) => Object.keys(tree[g] || {})).filter(free);
  }
  const half = Math.ceil(max / 2);
  const keys = [...new Set([...shared, ...same.slice(0, half), ...beside, ...same])].slice(0, max);
  if (!keys.length) return null;
  return { from: !key ? "" : general(key) ? group : splitLabel(skillLabel(personaKey, key)).name, keys };
}
