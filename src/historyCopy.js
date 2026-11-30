// The words beside each history score, from the fields the server sent. The number, its scale and the server's reason for a missing
// score all come from the server. This only says, in plain words, what the number COUNTS: a consistency of 4 becomes "You had a
// coached take on 6 of the last 14 days", so nobody has to know that the score is days over fourteen. Pure, so it runs under plain
// node (historyCopy.test.mjs).

const LEVEL_WORD = { clear: "Clear", watch: "Watch", strain: "Strain" };

/** The line beside a history finding: what it counts. `labels` maps a range key to its name ("baritone" → "Baritone").
 *  With no number the server's own reason is all there is to say, and it is said as it came. */
export function historyDetail(key, f = {}, labels = {}) {
  const hasScore = f.score != null;
  if (key === "consistency" && hasScore && Number.isFinite(f.days) && Number.isFinite(f.of)) {
    return `You had a coached take on ${f.days} of the last ${f.of} days. A take on every one of them is a 10.`;
  }
  if (key === "voice_health" && hasScore && LEVEL_WORD[f.level]) {
    return f.why ? `${LEVEL_WORD[f.level]}: ${f.why}` : LEVEL_WORD[f.level];
  }
  if (key === "goal_match" && hasScore && Number.isFinite(f.matched) && Number.isFinite(f.of) && f.goal) {
    const goal = labels[f.goal] || f.goal;
    return `${f.matched} of ${f.of} takes read as ${goal}, the range you are working toward.`;
  }
  return f.why || "";
}
