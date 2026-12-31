// What a persona's card says on the PersonaZ roster, laid out like a hero collection. Every figure is real and nothing here is a
// level: the years are the member's own dates, the stars are the median of the ratings their skills already have, and a card with
// neither says so. Pure, so node can test it.
import { labelForSkill, skillYearsDecimal } from "./personaSkills.js";
import { personaYears } from "./personaSince.js";
import { splitMark } from "./appIcons.js";

const median = (xs) => {
  const a = [...xs].sort((x, y) => x - y), m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
};

/** proof: {skill name: {rating}} from /ratez/skills/. */
export function cardOf(persona, proof = {}, now = Date.now()) {
  const skills = persona?.skills || [];
  const rows = skills.map((s) => ({ name: s.name, years: skillYearsDecimal(s, now), rating: proof[s.name]?.rating ?? null }));
  const dated = rows.filter((r) => r.years != null).length;
  const years = personaYears(persona, now);
  // A coach's number stands beside the members' rating, named as the coach's, and is never mixed into it.
  const heard = skills.flatMap((s) => proof[s.name]?.takes || []).map((t) => t.best).filter((x) => x != null);
  const rated = rows.filter((r) => r.rating != null);
  // The one skill shown in the corner: the best rated, else the longest held, else the first.
  const top = [...rows].sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1) || (b.years ?? -1) - (a.years ?? -1))[0];
  const label = top ? splitMark(labelForSkill(top.name)) : null;
  return {
    skills: rows.length,
    years,
    ...(heard.length ? { coach: Math.round(Math.max(...heard) * 10) / 10 } : {}),
    rating: rated.length ? Math.round(median(rated.map((r) => r.rating)) * 10) / 10 : null,
    top: label && { name: label.text, mark: label.mark },
    // The red dot: one thing this card is waiting for, said in words.
    todo: !rows.length ? "Pick your skills" : dated < rows.length ? "Add when you started" : "",
  };
}

/** Yours, the longest-played first; the rest in the list's own order. */
export function roster(all, mine, proof, now = Date.now()) {
  const held = new Map((mine || []).map((p) => [p.key, p]));
  const yours = all.filter(([k]) => held.has(k)).map((row) => ({ row, card: cardOf(held.get(row[0]), proof, now) }));
  yours.sort((a, b) => (b.card.years ?? -1) - (a.card.years ?? -1) || b.card.skills - a.card.skills);
  return { yours, rest: all.filter(([k]) => !held.has(k)).map((row) => ({ row, card: null })) };
}
