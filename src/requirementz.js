// RequirementZ: what a POSTER asks of whoever joins.
//
// The ranges (skill rating, skill price, attractiveness, age, distance) and the minimum RankZ that a searcher keeps as
// their own STANDARDS are, on a post, a deal, a room, a battle or a lesson, the poster's REQUIREMENTZ: set once on the
// posting screen and enforced at the door by the server's `gates.py`. `RangeGates` draws both, and its `requirements`
// prop is the only difference, so a requirement cannot be one thing on the form and another at the door.
//
// This file is words and nothing else. Which ranges exist, who passes them and what a refusal says are the server's;
// what is here is the name, the line that says what a requirement costs the poster, and the note on how they behave,
// kept in one place so the posting screens cannot word the same rule five ways.

/** The member-facing name. Corey's, and spelled with its Z like every other name here. */
export const NAME = "RequirementZ";

/** The one line under the heading. The cost is stated BEFORE anything is set: each requirement narrows who can join. */
export const LEAD = "What you ask of whoever joins. Leave them blank and anyone can; every one you set narrows who can.";

/** The label on the RankZ select, for a poster and for a searcher. */
export const rankLabel = (requirements) => (requirements ? "Minimum RankZ to join" : "Minimum RankZ");

/** How the ranges behave, said once. It is the thing most likely to surprise somebody whose post gets three joiners
 *  instead of thirty, so it is on the control and not in a help page. A claim about the server, so it follows
 *  `gates.py`: no value is out, a hidden or missing RankZ badge fails a minimum, and attractiveness alone passes the
 *  members who opted out of being rated on it. */
export function exclusiveNote(requirements) {
  return requirements
    ? "Requirements are exclusive: set one and anybody with no value for it can't join — an unrated member fails a "
      + "rating requirement, someone with no price set fails a price one, and a member who hides their RankZ badge, or "
      + "has none yet, fails a RankZ minimum. The one exception is attractiveness: a member who opted out of being "
      + "rated on it is not left out by that requirement. Leave one blank to ask nothing of it."
    : "Ranges are exclusive: set one and anybody with no value for it is out — an unrated member fails a rating "
      + "range, someone with no price set fails a price range, and a member who hides their RankZ badge, or has none "
      + "yet, fails a RankZ minimum. The one exception is attractiveness: a member who opted out of being rated on it "
      + "is not left out by that range. Leave a range on Any to ask nothing of it.";
}

// ---------------------------------------------------------------------------------------------------------------
// The three CHOICES beside the ranges: gender, PersonalitieZ letters and a skill type. Pure helpers on a gates value,
// the shape the server stores (`apps/economy/gates.py`):
//   gender       ["woman", "nonbinary"]                      met by ANY one picked
//   personality  [{ie: "E", jp: "J"}, {ie: "I", jp: "P"}]    each mix is AND across axes, met by ANY mix
//   skills       [{persona}, {group, keys}, {skill}]         met by ANY one picked
// The server cleans and judges; these only build what is sent and word what is on screen.
import { PERSONA_LABELS, PERSONA_SKILLS } from "./personaSkills.js";

const without = (gates, key) => { const next = { ...(gates || {}) }; delete next[key]; return next; };
const withList = (gates, key, list) => (list.length ? { ...(gates || {}), [key]: list } : without(gates, key));

/** Pick or unpick one gender. Nothing picked is no requirement. */
export function toggleGender(gates, key) {
  const cur = Array.isArray(gates?.gender) ? gates.gender : [];
  return withList(gates, "gender", cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]);
}

/** The mixes on a gates value, blank ones included (a mix being built has nothing in it yet). */
export const mixesOf = (gates) => (Array.isArray(gates?.personality) ? gates.personality : []);

/** Is there anything in the PersonalitieZ requirement? A blank mix asks nothing. */
export const personalitySet = (gates) => mixesOf(gates).some((m) => m && Object.keys(m).length > 0);

/** Press a letter in one mix. Pressing the letter already on clears the axis: "hasn't said" has to be reachable. */
export function toggleMixLetter(gates, index, axisKey, letter) {
  const mixes = mixesOf(gates).map((m) => ({ ...m }));
  if (!mixes[index]) mixes[index] = {};
  if (mixes[index][axisKey] === letter) delete mixes[index][axisKey]; else mixes[index][axisKey] = letter;
  return { ...(gates || {}), personality: mixes };
}

/** Add another mix (an "or"), or the first. A blank one is held in state and never means "anybody": the server drops it. */
export function addMix(gates, max = 8) {
  const mixes = mixesOf(gates);
  if (mixes.length >= max) return gates;
  return { ...(gates || {}), personality: [...mixes, {}] };
}

export function removeMix(gates, index) {
  const mixes = mixesOf(gates).filter((_, i) => i !== index);
  return withList(gates, "personality", mixes);
}

/** A mix as the poster would say it, in axis order: "E and J", "all E", "INFP". */
export function mixText(mix, axes) {
  const letters = (axes || []).map((a) => mix?.[a.key]).filter(Boolean);
  if (!letters.length) return "any";
  return letters.length === 4 ? letters.join("") : letters.length === 1 ? `all ${letters[0]}` : letters.join(" and ");
}

// ---- Skill type: as wide as a persona, a skill group, or one skill.
/** The skill-type choice for a persona ("any skill of it"), a group of it, or one skill in a group. */
export function selectorFor(personaKey, category, skillKey) {
  const cats = PERSONA_SKILLS[personaKey];
  if (!cats) return null;
  if (!category) return { persona: personaKey, label: PERSONA_LABELS[personaKey] || personaKey };
  const skills = cats[category];
  if (!skills) return null;
  if (!skillKey) return { group: category, keys: Object.keys(skills) };
  return skills[skillKey] ? { skill: skillKey, label: skills[skillKey] } : null;
}

const idOf = (s) => (s.persona ? `persona:${s.persona}` : s.group ? `group:${s.group}` : `skill:${s.skill}`);

/** Add a skill-type choice; the same one twice is one. */
export function addSelector(gates, sel, max = 12) {
  const cur = Array.isArray(gates?.skills) ? gates.skills : [];
  if (!sel || cur.length >= max || cur.some((s) => idOf(s) === idOf(sel))) return gates;
  return withList(gates, "skills", [...cur, sel]);
}

export function removeSelector(gates, index) {
  const cur = Array.isArray(gates?.skills) ? gates.skills : [];
  return withList(gates, "skills", cur.filter((_, i) => i !== index));
}

/** A skill-type choice as a chip reads it. */
export const selectorText = (s) => (s.persona ? `${s.label || s.persona} · any skill`
  : s.group ? `${s.group} · any skill in it` : (s.label || s.skill));

/** A stored gender as one of the option keys ("Male" → "man"), or "". LABELLING ONLY: it picks which chip shows as
 *  on. Who meets a requirement is `gates.gender_key` on the server, which this mirrors. */
const GENDER_WORDS = { man: "man", male: "man", m: "man", woman: "woman", female: "woman", f: "woman",
  nonbinary: "nonbinary", nb: "nonbinary", enby: "nonbinary" };
export const genderKeyOf = (v) => GENDER_WORDS[String(v || "").toLowerCase().replace(/[^a-z]/g, "")] || "";
