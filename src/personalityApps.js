// Suggestions from a DECLARED PersonalitieZ (the four-slot code in the order I/E, N/S, T/F, J/P; "-" is "hasn't said"). Each is a way in with its
// reason, never a verdict: neither side of an axis is better, nothing is inferred from activity, nothing here touches a rating, price or rank,
// and a member who has said nothing on an axis gets nothing for it. Every key is a real tab (personalityApps.test.mjs).
const BY_LETTER = {
  E: [["battlez", "You think out loud: a battle or a freestyle is a conversation with an audience"], ["collabz", "Make something with somebody, not in a room alone"]],
  I: [["journalz", "Room to think before you share: a private diary that only you open"], ["sentencez", "A notebook for the words you are not ready to post"]],
  N: [["sentenceconnectz", "Start from the big idea and have it drafted into lyrics, a poem or a bio"], ["mangaz", "Turn an idea into pages"]],
  S: [["bodiez", "Concrete and countable: log what you did, set by set"], ["tunerz", "Something you can hear and fix right now"]],
  T: [["budgetz", "See the numbers and how they move"], ["mixez", "Train your ear against a measured answer"]],
  F: [["sentencez", "Write what it felt like, in your own words"], ["postz", "Share it with the people it will matter to"]],
  J: [["lilith", "A plan with daily and weekly routines that tick themselves"], ["budgetz", "Goals with a target and a share left to go"]],
  P: [["battlez", "Freestyle: no plan, just the moment"], ["dawz", "Open a session and see where the sound goes"]],
};
export const PERSONALITY_TABS = [...new Set(Object.values(BY_LETTER).flat().map((x) => x[0]))];

// Lilith is a planner, so she is offered to a declared J and never to a declared P (Corey, Dec 31 2026). P can still open her.
export const lastLetter = (code) => { const c = String(code || "").toUpperCase()[3]; return c === "J" || c === "P" ? c : ""; };
/** The one next move a declared last letter points to: Lilith for J, a freestyle for P. Null when it isn't said. */
export function nextForLastLetter(code) {
  const l = lastLetter(code);
  return l ? { tab: BY_LETTER[l][0][0], why: BY_LETTER[l][0][1], letter: l } : null;
}

export function personalityApps(code, max = 8) {
  const letters = String(code || "").toUpperCase().slice(0, 4).split("").filter((c) => BY_LETTER[c]);
  const out = []; const seen = new Set();
  // One from each declared axis first, so every letter the member gave is heard before any gets a second.
  for (let round = 0; round < 2; round++) {
    for (const c of letters) {
      const [tab, why] = BY_LETTER[c][round] || [];
      if (tab && !seen.has(tab) && out.length < max) { seen.add(tab); out.push({ tab, why, letter: c }); }
    }
  }
  const i = out.findIndex((x) => x.tab === "lilith");
  if (i > 0) out.unshift(...out.splice(i, 1));
  return out;
}
