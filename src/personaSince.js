// Since when somebody has been a PersonaZ (runs in node). It is their own answer, kept beside the skills' own dates and never written over
// them: when a skill says something else, the screen offers to bring it into line and the member decides.
import { periodsOf, skillYears, skillYearsDecimal } from "./personaSkills.js";

/** One open stint, or none: the only shape a new start date can replace without rewriting breaks and stop dates. */
const simple = (s) => { const p = periodsOf(s); return p.length <= 1 && !p[0]?.end; };

// Whole calendar years, so the day before an anniversary is not rounded up to it; part of a year only while there is less than one.
const lasted = (s, now) => skillYears(s, now) || skillYearsDecimal(s, now);

/** Years as this persona: their own answer, else their longest skill. null when neither has a date. */
export function personaYears(persona, now = Date.now()) {
  const own = persona?.start ? lasted({ start: persona.start }, now) : null;
  if (own != null) return own;
  const years = (persona?.skills || []).map((s) => lasted(s, now)).filter((y) => y != null);
  return years.length ? Math.max(...years) : null;
}

/** The skills a persona's start could fix: `early` say they began before it, `undated` say nothing. */
export function outOfLine(persona) {
  if (!persona?.start) return { early: [], undated: [] };
  const mine = (persona.skills || []).filter(simple);
  return { early: mine.filter((s) => periodsOf(s)[0]?.start < persona.start), undated: mine.filter((s) => !periodsOf(s).length) };
}

/** The persona with those skills started when it did. Prices, genres and every other skill stay as they are. */
export function bringInLine(persona) {
  const { early, undated } = outOfLine(persona);
  const names = new Set([...early, ...undated].map((s) => s.name));
  const stint = { start: persona.start, ...(persona.precision === "year" ? { precision: "year" } : {}) };
  return { ...persona, skills: persona.skills.map((s) => { if (!names.has(s.name)) return s; const { start: _old, ...keep } = s; return { ...keep, periods: [stint] }; }) };
}

/** The persona with a new start, or with none when `date` is empty. */
export function setSince(persona, date, precision) {
  const { start: _s, precision: _p, ...rest } = persona;
  return date ? { ...rest, start: date, ...(precision === "year" ? { precision: "year" } : {}) } : rest;
}
