// The range gates, in one control, used everywhere they apply: the ranges and a minimum RankZ, and, for a
// poster, gender, PersonalitieZ letters and a skill type.
//
// Search, CollabZ, VenueZ and BattleZ all gate on the same ranges, and the
// server evaluates them from one spec. This is the matching half on the client
// so a host can't be shown a different set of ranges than the door enforces.
//
// The ranges are EXCLUSIVE and the control says so out loud: set one and a
// member with no value for that metric is out. That is not a footnote — it is
// the single thing most likely to surprise somebody whose battle gets three
// entries instead of thirty.
import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { ClassToggles, RankMinimum } from "./components/ClassZ.jsx";
import { gatesSet } from "./gatesQuery.js";
import { DistanceChips, RangeSlider } from "./components/RangeControls.jsx";
import { STEPS } from "./rangeSteps.js";
import { GenderRequirement, PersonalityRequirement, SkillRequirement } from "./components/RequirementPickers.jsx";
import { LEAD, NAME, exclusiveNote, rankLabel } from "./requirementz.js";

// Keys and labels mirror apps/economy/gates.py — GATE_KEYS, and describe().
const outOfTen = (v) => `${v}/10`;
const RANGES = [
  { key: "exp", label: "⏳ Skill experience", say: (v) => `${v} yr${v === 1 ? "" : "s"}`, note: "From a skill's start year to today." },
  { key: "skill", label: "⭐ Skill rating", say: outOfTen, note: "What their work with a skill was rated." },
  { key: "price", label: "💵 Skill price", say: (v) => `$${v / 100}`, note: "Their cheapest skill, per hour." },
  { key: "attract", label: "🔥 Attractiveness", say: outOfTen, note: "A member who opted out of being rated is not left out by it." },
  { key: "age", label: "🎂 Age", say: String, note: "" },
  { key: "rating", label: "🏅 Overall rating", say: outOfTen, note: "How members rated the person, not one skill." },
];

/** `value` and `onChange` speak the server's shape: {key: [min, max]}, km max-only. */
// `keys` limits which ranges a screen shows. VybeZ already has its own age and distance boxes, so it
// asks for the other three and RankZ; a gated post or deal shows all of them.
// `classes={false}` hides the one-tap classes (ThuroZ, SeXi) where a screen has no use for them.
// `requirements` is the poster's side: what a post, deal, room, battle or lesson asks of whoever joins. It is headed
// RequirementZ (`title` becomes the line beside it) and says what each one costs the poster in reach. Without it
// the same control is a member's own STANDARDS, for what they see and who reaches them. Same ranges, same server rule.
export default function RangeGates({ value = {}, onChange, title = "Who can join", keys = null, classes = true, requirements = false }) {
  const [open, setOpen] = useState(false);

  const kmMax = Array.isArray(value.km) ? value.km[1] : null;
  const active = gatesSet(value);

  function set(key, pair) {
    const next = { ...value };
    if (pair) next[key] = pair; else delete next[key];
    onChange(next);
  }

  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.02]" data-requirementz={requirements ? "" : undefined}>
      <button className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
              onClick={() => setOpen(!open)} type="button" aria-expanded={open}>
        <span className="min-w-0 text-[11px] font-semibold uppercase tracking-widest text-white/60">
          {requirements
            ? <>{NAME}<span className="ml-2 font-normal normal-case tracking-normal text-white/50">{title}</span></>
            : title}
          {active > 0 && <span className="ml-2 text-mcz-ember">{active} set</span>}
        </span>
        {open ? <ChevronUp size={14} className="shrink-0 text-white/30" /> : <ChevronDown size={14} className="shrink-0 text-white/30" />}
      </button>

      {/* What it is and what it costs, before anything is set. Only on the poster's side: a searcher is setting a bar
          for themselves and loses nothing by it. */}
      {requirements && <p className="px-3 pb-2 text-[10px] leading-relaxed text-white/50" data-requirementz-lead>{LEAD}</p>}

      {/* One tap, always in view: the classes are the simple way to set a bar, so they are
          not folded away with the number boxes. */}
      {classes && <ClassToggles value={value} onChange={onChange} />}

      {/* A minimum RankZ is the other one-tap bar: each rung as the floor, always in view, never folded away. */}
      {(!keys || keys.includes("rank")) && <RankMinimum value={value} onChange={onChange} label={rankLabel(requirements)} />}

      {/* The poster's three CHOICES, always in view like the other one-tap bars: gender, PersonalitieZ letters and a
          skill type (a persona, a group or one skill, several at once). A searcher's standards do not carry them. */}
      {requirements && (!keys || keys.includes("gender")) && <GenderRequirement value={value} onChange={onChange} />}
      {requirements && (!keys || keys.includes("personality")) && <PersonalityRequirement value={value} onChange={onChange} />}
      {requirements && (!keys || keys.includes("skills")) && <SkillRequirement value={value} onChange={onChange} />}

      {open && (
        <div className="space-y-2 px-3 pb-3">
          {/* Said once, plainly, at the top — this is the behaviour that
              surprises people, not the numbers. */}
          <p className="text-[10px] leading-relaxed text-white/50">{exclusiveNote(requirements)}</p>

          {requirements && value.skills?.length > 0 && (!keys || keys.includes("exp")) && (
            <p className="text-[10px] text-mcz-cyan">Experience and skill rating count only the skill types you picked.</p>
          )}

          {(!keys || keys.includes("km")) && (
            <div className="space-y-1.5 py-1">
              <p className="text-[13px] font-semibold text-white/85">📍 Distance</p>
              <DistanceChips km={kmMax} onChange={(v) => set("km", v == null ? null : [null, v])} />
              <p className="text-[11px] text-white/45">Needs both of you sharing location.</p>
            </div>
          )}
          {RANGES.filter((r) => !keys || keys.includes(r.key)).map((r) => (
            <RangeSlider key={r.key} label={r.label} steps={STEPS[r.key]} say={r.say} note={r.note}
                         value={Array.isArray(value[r.key]) ? value[r.key] : null} onChange={(pair) => set(r.key, pair)} />
          ))}
          {active > 0 && (
            <button type="button" className="min-h-[36px] text-xs text-mcz-cyan underline" onClick={() => onChange({})}>Clear all</button>
          )}
        </div>
      )}
    </div>
  );
}
