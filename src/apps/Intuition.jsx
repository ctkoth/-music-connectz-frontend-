// Intuition 💭 — DawZ's Logic-style DAW. Same engine, session and windows as every DAW in src/daw/;
// what makes it Intuition is the SONGWRITER: a key, a progression from the library and a stack of
// instruments become a chord bed, Smart Tempo sets the BPM from your taps, the Smart Drummer
// (shared with FormulaWon) and the bass and keys Session Players play under it, with the loop library and a step sequencer beside it, as Logic has. Then Tracks, Mixer and bounce.
import Workspace from "../daw/Workspace.jsx";

export const INTUITION = {
  app: "intuition",
  name: "Intuition",
  emoji: "💭",
  icon: "intuition.png",
  tagline: "A songwriter's DAW — chords in any key, stacked instruments, a drummer, bass and keys players, then record over it.",
  windows: ["song", "players", "drummer", "loops", "rack", "edit", "mix"],
  windowNames: { edit: "Tracks", mix: "Mixer", rack: "Step Sequencer", players: "Session Players" },
  editMode: "grid",
  audioMidi: true,
};

export default function Intuition() {
  return <Workspace workflow={INTUITION} />;
}
