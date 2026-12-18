import { MUSCLE_LABEL } from "../apps/ExercisePicker.jsx";

// Pick several muscles at once: each chip toggles; none picked means every muscle.
export const toggleMuscle = (cur, k) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]);

export default function MusclePick({ selected, onToggle, onClear }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Muscles">
      {Object.entries(MUSCLE_LABEL).map(([k, l]) => {
        const on = selected.includes(k);
        return (
          <button key={k} type="button" aria-pressed={on} onClick={() => onToggle(k)}
                  className={`pill !py-1 text-xs ${on ? "pill-on" : "hover:text-white"}`}>
            {on ? "✓ " : ""}{l}
          </button>
        );
      })}
      {selected.length > 0 && onClear && (
        <button type="button" className="text-[11px] text-mcz-cyan hover:underline" onClick={onClear}>All muscles</button>
      )}
    </div>
  );
}
