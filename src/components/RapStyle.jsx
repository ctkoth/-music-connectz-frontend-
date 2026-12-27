import { useState } from "react";
import { RAP_STYLES } from "../rapStyles.js";

// Pick a style, then see its four game tasks. One menu and one line until something is picked, so Record stays close.
export default function RapStyle({ value, onPick }) {
  const [task, setTask] = useState("");
  const s = RAP_STYLES[value];
  const how = s?.tasks.find(([n]) => n === task)?.[1];
  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-[12px]" data-tour="rapz-style">
      <label className="flex flex-wrap items-center gap-2 font-semibold text-white">
        Rap style
        <select data-memo="own" value={s ? value : ""} onChange={(e) => { setTask(""); if (e.target.value) onPick(e.target.value); }} className="neon-input !w-auto min-w-0 flex-1 !py-2 text-xs">
          <option value="" disabled>Pick a style</option>
          {Object.entries(RAP_STYLES).map(([k, v]) => <option key={k} value={k}>{k} {v.emoji}</option>)}
        </select>
      </label>
      {s && (
        <>
          <p className="text-white/70">Trains {s.train}.</p>
          <div className="flex flex-wrap gap-1.5">
            {s.tasks.map(([n]) => (
              <button key={n} type="button" aria-pressed={task === n} onClick={() => setTask(task === n ? "" : n)}
                      className={`pill ${task === n ? "text-mcz-gold ring-1 ring-mcz-gold" : ""}`}>{n}</button>
            ))}
          </div>
          {how && <p role="status" className="text-white">{how}</p>}
          <p className="text-white/60">You've got it when: {s.win} The coach scores your take as {value}. The tasks are free practice and aren't scored.</p>
        </>
      )}
    </div>
  );
}
