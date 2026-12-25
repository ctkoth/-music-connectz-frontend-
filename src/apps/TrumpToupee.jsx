// Trump Toupee 🤵🏼‍♂️ — DawZ's Bitwig-style DAW. Same engine, session and windows as every DAW in src/daw/;
// what it adds is only what the engine really has: edit, mix and bounce, MIDI, and automation lanes you draw
// on any track (StatZ's), and a clip launcher: a grid of loops in the session's key and tempo, scenes that launch a row, one clip a
// column, everything landing on the bar, or a clip of the member's own, or a take recorded into the pad (launcher.js). Modulators (lfo.js),
// chains inside chains (plugins.js) and clips that stay notes (noteClip.js) are the engine's, so every DAW has them. Oscillators and
// envelopes to patch together are NOT built — a DAW's description is a claim about the code.
import Workspace from "../daw/Workspace.jsx";

export const TRUMP_TOUPEE = {
  app: "trumptoupee",
  name: "Trump Toupee",
  emoji: "🤵🏼‍♂️",
  icon: "trump_toupee.png",
  tagline: "Modern and flashy — record, edit, MIDI, mix and bounce, with a clip launcher, effects that move by themselves, chains inside chains, and clips that stay notes.",
  windows: ["edit", "mix", "perform"],
  windowNames: { perform: "Launcher" },
  launcher: true,
  modulators: true,
  editMode: "grid",
};

export default function TrumpToupee() {
  return <Workspace workflow={TRUMP_TOUPEE} />;
}
