// The door to each weak part a sentence names, drawn beside that sentence: "Train your breath →" beside the coach's line
// about breath, "Pitch drill →" beside a fix that names pitch. The parts and their doors are the server's (`card.guide`);
// namedFlaws only finds the word. Nothing draws when no weak part is named, or when no door can open here.
import { namedFlaws } from "../flawDoors.js";
import { shellHas } from "../standalone.js";
import { DoorButton } from "./PartGuide.jsx";

export default function FlawDoors({ text, parts, center = false }) {
  const flaws = namedFlaws(text, parts).filter((p) => shellHas(p.door.tab));
  if (flaws.length === 0) return null;
  // Two parts can share one tool; one button for it is enough.
  const byDoor = [...new Map(flaws.map((p) => [`${p.door.tab}:${p.door.target}`, p.door])).entries()];
  return (
    <div className={`mt-1.5 flex flex-wrap gap-1.5 ${center ? "justify-center" : ""}`} data-flaw-doors>
      {byDoor.map(([key, door]) => <DoorButton key={key} door={door} />)}
    </div>
  );
}
