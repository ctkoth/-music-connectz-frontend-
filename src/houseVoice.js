// The words on the owner's voice card in BookZ. Pure, so node can test them; every number is the server's.
const n = (k, one, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;

/** Where the voice stands, in one or two sentences. */
export function houseLine(d) {
  if (!d.voice) return `Give a short clip of yourself talking and BookZ reads the ${d.who} summaries in it, made by AI. ${n(d.waiting, "summary is", "summaries are")} waiting.`;
  if (!d.voice.on) return `Switched off. ${n(d.ready, "reading is", "readings are")} kept, and members hear their own device's voice.`;
  const read = d.ready ? `${n(d.ready, "summary", "summaries")} read${d.hours >= 0.1 ? `, ${d.hours} hours of it` : ""}` : "Nothing read yet";
  const next = d.waiting ? `${d.waiting} waiting${d.why_not ? "" : ", and the reader looks every hour"}` : "none waiting";
  return `${read} · ${next}.${d.gave_up ? ` ${d.gave_up} wouldn't read right, so the device reads ${d.gave_up === 1 ? "it" : "them"}.` : ""}`;
}

/** Why the clip can't go up yet, or "". */
export function giveProblem({ file, mine, maxMb }) {
  if (!file) return "Pick a clip.";
  if (file.size > maxMb * 1024 * 1024) return `That file is over ${maxMb} MB.`;
  return mine ? "" : "Tick that it's your own voice.";
}
