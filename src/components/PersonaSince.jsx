import { bringInLine, outOfLine, personaYears, setSince } from "../personaSince.js";
import { labelForSkill, periodsOf } from "../personaSkills.js";
import { playSound } from "../sound.js";
import SkillDateInput from "./SkillDateInput.jsx";

const INPUT = "neon-input !w-36 min-h-[44px] !px-2 !py-1 text-center text-base font-bold";
const LINK = "min-h-[44px] px-1 text-xs text-white/70 underline";

// How long they have been this PersonaZ, and each skill's own start beside it. Every date is right here to change: one wrong skill date used
// to set the years on the card with nothing on screen saying which.
export default function PersonaSince({ persona, label, onChange, onSkillDate }) {
  const years = personaYears(persona);
  const { early, undated } = outOfLine(persona);
  const year = persona.start?.slice(0, 4);
  const n = early.length + undated.length;
  const oldest = [...persona.skills].sort((a, b) => (periodsOf(a)[0]?.start || "9") < (periodsOf(b)[0]?.start || "9") ? -1 : 1);
  return (
    <div className="space-y-2 rounded-2xl border border-mcz-cyan/40 bg-black/40 p-3" data-tour="persona-since">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="min-w-0 flex-1 text-sm font-bold">⏳ {label} since</p>
        <p className="text-xl font-extrabold text-mcz-gold">{years == null ? "" : `${years} year${years === 1 ? "" : "s"}`}</p>
      </div>
      <SkillDateInput key={persona.key} start={persona.start || ""} precision={persona.start ? persona.precision || "" : "year"} max={new Date().toISOString().slice(0, 10)}
        label={`${label} since`} onChange={(d, p) => onChange(setSince(persona, d, p))} inputClass={INPUT} buttonClass={LINK} />
      {!persona.start && years != null && <p className="text-xs text-white/65">Counted from your longest skill. Type your year and it's yours.</p>}
      {n > 0 && (
        <button type="button" className="re-btn min-h-[44px] w-full text-sm" onClick={() => { playSound("saved"); onChange(bringInLine(persona)); }}>
          {[early.length && `${early.length} skill${early.length === 1 ? " says" : "s say"} earlier`, undated.length && `${undated.length} ${undated.length === 1 ? "has" : "have"} no date`].filter(Boolean).join(", ")}. Set to {year}
        </button>
      )}
      {persona.skills.length > 0 && (
        <details>
          <summary className="flex min-h-[44px] cursor-pointer items-center text-sm text-mcz-cyan">Each skill's start date ▾</summary>
          <ul className="space-y-1">
            {oldest.map((s) => {
              const p = periodsOf(s), breaks = p.length > 1 || !!p[0]?.end, name = labelForSkill(s.name);
              return (
                <li key={s.name} className="flex flex-wrap items-center justify-between gap-x-2 border-t border-white/10 py-1 text-sm">
                  <span>{name}</span>
                  {breaks ? <span className="text-xs text-white/60">{p.map((x) => `${x.start.slice(0, 4)} to ${x.end ? x.end.slice(0, 4) : "now"}`).join(", ")} · change it in ProfileZ</span>
                    : <SkillDateInput key={`${persona.key}${s.name}${p[0]?.start === persona.start}`} start={p[0]?.start || ""} precision={p[0] ? p[0].precision || "" : "year"} max={new Date().toISOString().slice(0, 10)}
                        label={`Started ${name}`} onChange={(d, prec) => onSkillDate(s.name, d, prec)} inputClass={INPUT} buttonClass={LINK} />}
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </div>
  );
}
