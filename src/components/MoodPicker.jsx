// One mood picker: the quick row first, the rest of the fifty grouped behind "More".
// Used for a listener's reaction (one, `selected` = [key]) and an artist's declared song moods (up to `max`).
import { useState } from "react";
import { groupMoods, quickMoods } from "../moodPick.js";

export default function MoodPicker({ cat, selected = [], onPick, disabled, counts }) {
  const [more, setMore] = useState(false);
  if (!cat || !Array.isArray(cat.list) || !cat.list.length) return null;
  const btn = (m) => (
    <button key={m.key} type="button" disabled={disabled} aria-pressed={selected.includes(m.key)} title={m.label}
            onClick={() => onPick(m.key)}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[12px] ${selected.includes(m.key) ? "bg-mcz-cyan/25 text-white" : "bg-white/5 text-white/80"}`}>
      <span className="text-base leading-none">{m.emoji}</span> {m.label}{counts && counts[m.key] > 0 ? ` ${counts[m.key]}` : ""}
    </button>
  );
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {quickMoods(cat.list, cat.quick).map(btn)}
        <button type="button" className="text-[12px] text-mcz-cyan underline" onClick={() => setMore((v) => !v)}>
          {more ? "Fewer" : "More moods"}
        </button>
      </div>
      {more && (
        <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl bg-black/30 p-2">
          {groupMoods(cat.list).map((g) => (
            <div key={g.group}>
              <div className="text-[11px] uppercase tracking-wide text-white/45">{g.group}</div>
              <div className="flex flex-wrap gap-2">{g.moods.map(btn)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
