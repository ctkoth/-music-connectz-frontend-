// What SentenceZ hands to Sentence ConnectZ's "Fix my lyrics": the member's words, the parts the coach marked weak
// (or, with none weak, the lowest one), the coach's one fix for each, and the devices the member ticked.
export function improvePayload(text, res, picked = []) {
  const dims = (res?.dimensions || []).filter((d) => FIXER[d.key]);
  let weak = dims.filter((d) => d.fixer);
  if (!weak.length && !picked.length) weak = [...dims].sort((a, b) => a.score - b.score).slice(0, 1);
  const goal = (res?.suggestions || []).filter((s) => picked.includes(s.key))
    .map((s) => `Work in ${s.name}, for example: ${s.try}`).join("\n");
  return {
    kind: "revise",
    text,
    factors: weak.map((d) => FIXER[d.key]),
    notes: Object.fromEntries(weak.map((d) => [FIXER[d.key], d.fix || ""])),
    goal,
  };
}

const FIXER = { rhyme: "rhymes", punchlines: "punchlines", story: "storybeats", imagery: "imagery", freshness: "freshangles" };
