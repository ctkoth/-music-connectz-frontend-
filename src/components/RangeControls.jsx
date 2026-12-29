import { DISTANCES, distanceText, movePair, pairText, stopOf, toKmStored, usesMiles } from "../rangeSteps.js";

/** Two handles on one track. `value` is the stored [min, max] or null; `say` words one end. */
export function RangeSlider({ label, steps, value, onChange, say = String, note = "" }) {
  const at = [stopOf(steps, value?.[0], 0), stopOf(steps, value?.[1], 1)];
  const last = steps.length - 1;
  const text = pairText(value, say);
  return (
    <div className="py-1">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-semibold text-white/85">{label}</span>
        <span className={`text-[13px] font-bold ${value ? "text-mcz-cyan" : "text-white/45"}`}>{text}</span>
      </div>
      <div className="mcz-range2">
        <span className="mcz-range2-track" aria-hidden />
        <span className="mcz-range2-fill" aria-hidden style={{ left: `${(at[0] / last) * 100}%`, right: `${100 - (at[1] / last) * 100}%` }} />
        {[0, 1].map((side) => (
          <input key={side} type="range" min="0" max={last} step="1" value={at[side]}
                 aria-label={`${label}, ${side ? "at most" : "at least"}`} aria-valuetext={value?.[side] == null ? "no limit" : say(value[side])}
                 // Both handles at the far right: the left one must stay on top or neither can be moved.
                 style={{ zIndex: side === 0 && at[0] > last / 2 ? 3 : 2 }}
                 onChange={(e) => onChange(movePair(steps, value, side, Number(e.target.value)))} />
        ))}
      </div>
      {note && <p className="text-[11px] text-white/45">{note}</p>}
    </div>
  );
}

/** "How far?" in one tap. `km` is the stored maximum, null for any distance. */
export function DistanceChips({ km, onChange, disabled = false }) {
  const miles = usesMiles();
  const now = km == null || km === "" ? "" : distanceText(km, miles);
  const chips = DISTANCES.map((d) => [toKmStored(d, miles), `${d} ${miles ? "mi" : "km"}`]);
  // A distance set before these chips, or on a phone in the other unit, is still shown as what it is.
  if (now && !chips.some(([, t]) => t === now)) chips.push([Number(km), now]);
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Maximum distance">
      {[[null, "Any distance"], ...chips].map(([v, t]) => {
        const on = v == null ? !now : t === now;
        return (
          <button key={t} type="button" disabled={disabled} aria-pressed={on} onClick={() => onChange(v)}
                  className={`min-h-[36px] rounded-full border px-3 text-xs disabled:opacity-40 ${on ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/15 text-white/65"}`}>{t}</button>
        );
      })}
    </div>
  );
}
