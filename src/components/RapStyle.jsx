import { useState } from "react";
import { RAP_STYLES } from "../rapStyles.js";
import { findSkill, skillsFor } from "../personaSkills.js";
import { skillArt } from "../skillArt.js";
import { STYLE_INFO } from "../styleInfo.js";

const LIST = Object.entries(RAP_STYLES).map(([name, s]) => {
  const label = `${name} ${s.emoji}`;
  const key = Object.keys(skillsFor("indieartist")).find((k) => findSkill("indieartist", [{ name: label }], k)) || "";
  return { name, ...s, key, art: key && skillArt("indieartist", key) };
});

// Tap a style's picture: what it sounds like, then its four game tasks. One row of pictures until something is picked, so Record stays close.
export default function RapStyle({ value, onPick }) {
  const [task, setTask] = useState("");
  const s = LIST.find((x) => x.name === value);
  const how = s?.tasks.find(([n]) => n === task)?.[1];
  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm" data-tour="rapz-style">
      <p className="font-semibold text-white">Tap your style</p>
      <div className="flex gap-2 overflow-x-auto pb-1" role="radiogroup" aria-label="Rap style">
        {LIST.map((x) => (
          <button key={x.name} type="button" role="radio" aria-checked={x === s} aria-label={x.name} onClick={() => { setTask(""); onPick(x.name); }}
            className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border-2 text-[11px] font-bold transition active:scale-95 ${
              x === s ? "border-mcz-cyan shadow-neon" : "border-white/10 opacity-80"}`}>
            {x.art ? <img src={x.art} alt="" loading="lazy" className="h-full w-full object-cover" /> : <><span className="text-2xl" aria-hidden="true">{x.emoji}</span>{x.name}</>}
          </button>
        ))}
      </div>
      {s && (
        <>
          <p className="text-base text-white" data-style-info={s.key}><span className={s.art ? "sr-only" : "font-bold"}>{s.name}. </span>{STYLE_INFO[s.key]}</p>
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
