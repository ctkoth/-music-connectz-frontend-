// The words around the Genre menu's Auto-detect option. Pure, tested under plain node.
export const AUTO = "__auto";

/** The option as the menu shows it: what it heard sits on it once it has heard something. */
export function autoLabel({ kind, genre } = {}) {
  if (kind === "listening") return "✨ Auto-detect: listening…";
  return kind === "set" && genre ? `✨ Auto-detect: ${genre}` : "✨ Auto-detect";
}

/** What happened, in one line. `fallback` is the genre that goes if nothing was heard, so it is never sent unsaid. */
export function autoLine({ kind, genre, text } = {}, fallback = "") {
  if (kind === "listening") return "Listening for the genre…";
  if (kind === "set") return `Heard ${genre}.`;
  const why = kind === "unsure" ? "Couldn't tell the genre." : kind === "failed" ? text || "Couldn't detect the genre." : "";
  return why && fallback ? `${why} It goes as ${fallback} unless you pick one.` : why;
}
