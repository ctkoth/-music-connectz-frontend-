// "Your next move": the one answer to "what do I do?". Four starter moves in order, one shown at a time, each ticked off only
// by something the server holds. Once those are done it becomes today's quests: Lilith's own daily rewards
// (lilith_engage.py), so every 🍥 named here is one the server really pays. Pure, so it runs under plain node.
export function moves({ progress, personality, coach = "singz", coachName = "SingZ" }) {
  const need = progress?.ratings_needed || 3;
  const rated = progress?.ratings || 0;
  return [
    { key: "score", app: coach, title: "Get a score", line: `Record 10 seconds in ${coachName}.`, cta: "Start", tab: coach, target: "bosstake-mic", done: !!progress?.score },
    { key: "type", app: "personalitiez", title: "Unlock your badge", line: "Four taps. Find your PersonalitieZ.", cta: "Play", tab: "profilez", target: "personalitiez", done: /^[A-Z]{4}$/.test(personality || "") },
    { key: "post", app: "postz", title: "Drop a post", line: "Show people what you've got.", cta: "Post", tab: "postz", target: "composer", done: !!progress?.post },
    { key: "rate", app: "ratez", title: `Rate ${need} tracks`, line: `${rated} of ${need} done. +1 ⚡ each.`, cta: "Rate", tab: "postz", target: "feed", done: rated >= need },
  ];
}

/** Today's quests from the server's list. One that no longer fits under the day's ceiling pays nothing, so it is not offered. */
export function questMoves(engage) {
  const left = Number.isFinite(engage?.left) ? engage.left : 0;
  return (Array.isArray(engage?.quests) ? engage.quests : [])
    .filter((q) => q?.key && q.label && q.open_in?.tab && (q.earned || q.done >= q.goal || q.spinaz <= left))
    .map((q) => ({
      key: `q:${q.key}`, app: q.open_in.tab, title: q.label, cta: "Go", tab: q.open_in.tab, target: q.open_in.target,
      line: q.goal > 1 ? `${q.done} of ${q.goal} so far.` : "Paid within the hour.", spinaz: q.spinaz, done: !!q.earned || q.done >= q.goal,
    }));
}

export const startersDone = (state) => !!state.progress && moves(state).every((m) => m.done);

/** What to show: the first move not done; then today's quests; then a fresh take. Null until the server has answered. */
export function nextMove(state) {
  if (!state.progress) return null;
  const starters = moves(state);
  const daily = starters.every((m) => m.done) ? questMoves(state.engage) : [];
  const all = daily.length ? daily : starters;
  const cleared = all.every((m) => m.done);
  const move = all.find((m) => !m.done)
    || { ...starters[0], key: "again", title: "Beat your last score", line: `Send ${state.coachName || "SingZ"} another take.`, cta: "Go" };
  return { move, all, daily: daily.length > 0, cleared, done: all.filter((m) => m.done).length, total: all.length };
}

/** The moves finished since the last look, for the "done" banner. The first look has nothing to compare with, so it is quiet. */
export const justDone = (before, all) => (before ? all.filter((m) => m.done && before[m.key] === false) : []);
export const doneMap = (all) => Object.fromEntries(all.map((m) => [m.key, m.done]));
