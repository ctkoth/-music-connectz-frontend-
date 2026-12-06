import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { api } from "../api.js";
import { usePersonalityAxes } from "../PersonalitieZ.jsx";
import { PERSONA_LABELS, PERSONA_SKILLS } from "../personaSkills.js";
import { addMix, addSelector, genderKeyOf, mixText, mixesOf, removeMix, removeSelector, selectorFor, selectorText,
  toggleGender, toggleMixLetter } from "../requirementz.js";

// The three CHOICES a poster can ask of whoever joins, beside the ranges: gender, PersonalitieZ letters and a skill
// type. They are the same control on every posting screen (RangeGates `requirements`), and they decide nothing: the
// options and the rules come from `/api/economy/requirementz/`, the axes from `/api/economy/personalityz/`, the skill
// tree from PersonaZ's own catalogue, and the server judges who is in. A failed fetch draws the part it could not get
// and nothing else; the ranges still work.

let cached = null;
let pending = null;
const load = () => {
  if (!pending) pending = api("/api/economy/requirementz/").then((d) => { cached = d; return d; }).catch(() => { pending = null; return null; });
  return pending;
};

export function useRequirementZ() {
  const [d, setD] = useState(cached);
  useEffect(() => {
    if (cached) return undefined;
    let on = true;
    load().then((x) => { if (on && x) setD(x); });
    return () => { on = false; };
  }, []);
  return d;
}

const chip = (on) => `rounded-full border px-3 py-1 text-[12px] font-semibold ${on
  ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/15 text-white/65 hover:border-white/40"}`;

function Row({ label, children, rule }) {
  return (
    <div className="space-y-1 px-3 pb-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="w-28 shrink-0 text-[11px] text-white/55">{label}</span>
        {children}
      </div>
      {rule && <p className="text-[10px] leading-relaxed text-white/50">{rule}</p>}
    </div>
  );
}

/** Any one of the genders picked. Nothing picked asks nothing. */
export function GenderRequirement({ value = {}, onChange }) {
  const d = useRequirementZ();
  const options = d?.genders?.options;
  if (!options?.length) return null;
  const picked = Array.isArray(value.gender) ? value.gender : [];
  return (
    <Row label="Gender" rule={picked.length ? d.genders.rule : ""}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Gender requirement">
        {options.map((o) => (
          <button key={o.key} type="button" aria-pressed={picked.includes(o.key)} className={chip(picked.includes(o.key))}
                  onClick={() => onChange(toggleGender(value, o.key))}>{o.label}</button>
        ))}
      </div>
    </Row>
  );
}

/** PersonalitieZ by letter or by mix: letters on different axes combine (E and J), another mix is an "or". */
export function PersonalityRequirement({ value = {}, onChange }) {
  const axes = usePersonalityAxes();
  const d = useRequirementZ();
  if (!axes.length) return null;
  const mixes = mixesOf(value);
  const max = d?.personality?.max_mixes || 8;
  const shown = mixes.length ? mixes : [{}];
  return (
    <div className="space-y-2 px-3 pb-2" data-tour="requirementz-personality">
      <p className="text-[11px] text-white/55">PersonalitieZ letters</p>
      {shown.map((mix, i) => (
        <div key={i} className="space-y-1 rounded-lg border border-white/10 p-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {i > 0 && <span className="text-[10px] font-semibold uppercase tracking-widest text-white/50">or</span>}
            {axes.map((a) => (
              <span key={a.key} className="inline-flex gap-1" role="group" aria-label={a.question}>
                {["left", "right"].map((side) => {
                  const s = a[side];
                  const on = mix[a.key] === s.code;
                  return (
                    <button key={s.code} type="button" title={`${s.label} — ${s.blurb}`} aria-pressed={on}
                            className={chip(on)} onClick={() => onChange(toggleMixLetter(value, i, a.key, s.code))}>
                      {s.code}
                    </button>
                  );
                })}
              </span>
            ))}
            {mixes.length > 0 && (
              <button type="button" aria-label="Remove this mix" className="ml-auto text-white/40 hover:text-white"
                      onClick={() => onChange(removeMix(value, i))}><X size={14} /></button>
            )}
          </div>
          <p className="text-[10px] text-white/50">Asks for: <b className="text-white/75">{mixText(mix, axes)}</b></p>
        </div>
      ))}
      {mixes.length > 0 && mixes.length < max && (
        <button type="button" className="text-[11px] text-mcz-cyan underline" onClick={() => onChange(addMix(value, max))}>
          + Or another mix
        </button>
      )}
      {mixes.length === 0 && <p className="text-[10px] text-white/50">Pick letters to ask for them. Leave them all alone and it asks nothing.</p>}
      {d?.personality?.rule && mixes.some((m) => Object.keys(m).length) && (
        <p className="text-[10px] leading-relaxed text-white/50">{d.personality.rule}</p>
      )}
    </div>
  );
}

/** A skill type, as wide as a persona (all its skillz), a skill group, or one skill: pick several. */
export function SkillRequirement({ value = {}, onChange }) {
  const d = useRequirementZ();
  const [persona, setPersona] = useState("");
  const [group, setGroup] = useState("");
  const [skill, setSkill] = useState("");
  const chosen = Array.isArray(value.skills) ? value.skills : [];
  const groups = persona ? Object.keys(PERSONA_SKILLS[persona] || {}) : [];
  const skills = persona && group ? PERSONA_SKILLS[persona][group] || {} : {};
  const sel = persona ? selectorFor(persona, group, skill) : null;
  const max = d?.skills?.max || 12;
  const add = () => { if (sel) { onChange(addSelector(value, sel, max)); setSkill(""); } };
  const sm = "neon-input !w-auto !py-1.5 text-[11px]";
  return (
    <div className="space-y-1.5 px-3 pb-2" data-tour="requirementz-skills">
      <p className="text-[11px] text-white/55">Skill type</p>
      {chosen.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {chosen.map((s, i) => (
            <span key={i} className="inline-flex items-center gap-1 rounded-full border border-mcz-cyan bg-mcz-cyan/15 py-1 pl-3 pr-1.5 text-[12px] text-white">
              {selectorText(s)}
              <button type="button" aria-label={`Remove ${selectorText(s)}`} className="text-white/60 hover:text-white"
                      onClick={() => onChange(removeSelector(value, i))}><X size={13} /></button>
            </span>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <select data-nomemo="true" aria-label="Persona" className={sm} value={persona}
                onChange={(e) => { setPersona(e.target.value); setGroup(""); setSkill(""); }}>
          <option value="">Persona…</option>
          {Object.keys(PERSONA_SKILLS).map((k) => <option key={k} value={k}>{PERSONA_LABELS[k] || k}</option>)}
        </select>
        {persona && (
          <select data-nomemo="true" aria-label="Skill group" className={sm} value={group}
                  onChange={(e) => { setGroup(e.target.value); setSkill(""); }}>
            <option value="">All skillz of this persona</option>
            {groups.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        )}
        {persona && group && (
          <select data-nomemo="true" aria-label="Skill" className={sm} value={skill} onChange={(e) => setSkill(e.target.value)}>
            <option value="">Any skill in {group}</option>
            {Object.entries(skills).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
        )}
        <button type="button" disabled={!sel || chosen.length >= max} onClick={add}
                className="rounded-full border border-white/15 px-3 py-1 text-[12px] font-semibold text-white/80 enabled:hover:border-white/40 disabled:opacity-40">
          + Add
        </button>
      </div>
      {sel && <p className="text-[10px] text-white/50">Adds: <b className="text-white/75">{selectorText(sel)}</b></p>}
      {chosen.length > 0 && d?.skills?.rule && <p className="text-[10px] leading-relaxed text-white/50">{d.skills.rule}</p>}
    </div>
  );
}

/** The member's own gender, set where the rest of the profile is. Optional: blank stays blank, and pressing the one on
 *  clears it. The server's sentence says what saying nothing, or hiding it, costs, before anything is chosen. */
export function GenderDeclare({ value, onChange }) {
  const d = useRequirementZ();
  const options = d?.genders?.options;
  if (!options?.length) return null;
  const mine = genderKeyOf(value);
  return (
    <div className="space-y-1.5" data-tour="profile-gender">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-white/60">Gender</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Your gender">
        {options.map((o) => (
          <button key={o.key} type="button" aria-pressed={mine === o.key} className={chip(mine === o.key)}
                  onClick={() => onChange(mine === o.key ? "" : o.key)}>{o.label}</button>
        ))}
      </div>
      <p className="text-[10px] leading-relaxed text-white/50">{d.genders.declare}</p>
    </div>
  );
}

/** Where YOU stand against each requirement a poster can set, in the server's own sentences. */
export function MyRequirementZ({ className = "" }) {
  const d = useRequirementZ();
  const mine = d?.mine;
  if (!mine) return null;
  const rows = [["Gender", mine.gender], ["PersonalitieZ", mine.personality], ["Skill type", mine.skills]];
  return (
    <div className={`space-y-1.5 rounded-xl border border-white/10 bg-white/[0.03] p-3 ${className}`} data-tour="requirementz-mine">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-white/60">RequirementZ — where you stand</p>
      {rows.map(([label, r]) => r && (
        <p key={label} className={`text-[12px] ${r.state === "shown" ? "text-white/65" : "text-mcz-gold"}`}>
          <b className="text-white/80">{label}:</b> {r.line}
        </p>
      ))}
    </div>
  );
}
