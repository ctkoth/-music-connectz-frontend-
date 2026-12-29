// "Your next move": the home screen's one answer to "what do I do?". Four moves in order, one shown at a time, each
// ticked off only by something the server holds. Pure, so it runs under plain node.
export function moves({ progress, personality, coach = "singz", coachName = "SingZ" }) {
  const need = progress?.ratings_needed || 3;
  const rated = progress?.ratings || 0;
  return [
    { key: "score", emoji: "🎤", title: "Get a score", line: `Record 10 seconds in ${coachName}.`, cta: "Start", tab: coach, target: "bosstake-mic", done: !!progress?.score },
    { key: "type", emoji: "🧭", title: "Unlock your badge", line: "Four taps. Find your PersonalitieZ.", cta: "Play", tab: "profilez", target: "personalitiez", done: /^[A-Z]{4}$/.test(personality || "") },
    { key: "post", emoji: "📣", title: "Drop a post", line: "Show people what you've got.", cta: "Post", tab: "postz", target: "composer", done: !!progress?.post },
    { key: "rate", emoji: "⭐", title: `Rate ${need} tracks`, line: `${rated} of ${need} done. +1 ⚡ each.`, cta: "Rate", tab: "postz", target: "feed", done: rated >= need },
  ];
}

/** What the card shows: the first move not done, or a fresh take once all are. Null until the server has answered. */
export function nextMove(state) {
  if (!state.progress) return null;
  const all = moves(state);
  const done = all.filter((m) => m.done).length;
  const move = all.find((m) => !m.done)
    || { ...all[0], key: "again", title: "Beat your last score", line: `Send ${state.coachName || "SingZ"} another take.`, cta: "Go" };
  return { move, done, total: all.length, steps: all.map((m) => m.done) };
}
