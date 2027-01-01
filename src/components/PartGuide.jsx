// What to do about one scored part. A weak one says the exercise and takes you to the tool that trains it; a strong one
// offers the same tool to keep it sharp. The parts, which are weak, the exercises and the doors are all the server's
// (apps/economy/scorecard.py `guide`); this only draws them.
//
// `doors={false}` keeps the directions and drops the buttons: the logged-out trial page loads without the app, so a
// button there would go nowhere.
import { goToSpot } from "../goto.js";
import { shellHas } from "../standalone.js";

/** The button to the tool that trains a part. Nothing when this app or shell has no such tool. */
export function DoorButton({ door, doors = true }) {
  if (!doors || !door?.tab || !shellHas(door.tab)) return null;
  return (
    <button type="button" title={door.note || door.label} onClick={() => goToSpot(door.tab, door.target)}
            className="inline-flex items-center gap-1 rounded-full border border-mcz-cyan/50 bg-mcz-cyan/10 px-2.5 py-1 text-[11px] font-bold text-mcz-cyan transition hover:bg-mcz-cyan/20"
            data-drill-door>
      {door.label} →
    </button>
  );
}

/** `listed` is a part the "Work on" section below already spells out step by step, so its row names the exercise
 *  without repeating the steps. */
export default function PartGuide({ part, doors = true, listed = false }) {
  if (!part) return null;
  if (!part.weak) {
    if (!doors || !part.door?.tab || !shellHas(part.door.tab)) return null;
    return (
      <div className="mt-2 flex flex-wrap items-center gap-2" data-part-guide="strong">
        <span className="text-[11px] text-white/55">Keep it sharp:</span>
        <DoorButton door={part.door} />
      </div>
    );
  }
  const how = part.how;
  return (
    <div className="mt-2 space-y-1.5 rounded-lg border border-dashed border-mcz-cyan/35 bg-black/25 p-2" data-part-guide="weak">
      {how && (
        <p className="text-[12px] font-bold text-mcz-cyan">
          Do this · {how.title} <span className="font-normal text-white/55">· {how.minutes} min</span>
        </p>
      )}
      {how && !listed && (
        <ol className="list-decimal space-y-0.5 pl-4 text-[12px] leading-relaxed text-white/80">
          {how.steps.map((s, i) => <li key={i}>{s}</li>)}
        </ol>
      )}
      <DoorButton door={part.door} doors={doors} />
    </div>
  );
}
