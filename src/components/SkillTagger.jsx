import { useEffect, useState } from "react";
import { api } from "../api.js";
import { goToSpot } from "../goto.js";
import { shellHas } from "../standalone.js";
import { labelForSkill } from "../personaSkills.js";
import { flatSkills } from "../skillsUsed.js";

// "Which of your skills was this?" on a workout or a coach take. Tap to credit, tap again to take it off;
// each tap saves. Only skills on the member's profile are offered, the server's own rule.

let mySkills = null;        // one read shared by every row on a long list; dropped when it fails
const loadSkills = () => (mySkills ||= api("/api/economy/ratez/skills/").catch((e) => { mySkills = null; throw e; }));
/** PersonaZ saved: the next tagger reads the new list. */
export const forgetMySkills = () => { mySkills = null; };

export default function SkillTagger({ value, save, persona = "", note = "" }) {
  const [on, setOn] = useState(value || []);
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { setOn(value || []); }, [value]);
  useEffect(() => {
    if (!open || data) return;
    loadSkills().then(setData).catch((e) => setErr(e.message || "Couldn't load your skills."));
  }, [open, data]);

  // A workout offers the Weightlifter's skills first, then everything else the member has.
  const all = data ? [...flatSkills({ personas: data.personas.filter((p) => p.key === persona) }),
    ...flatSkills({ personas: data.personas.filter((p) => p.key !== persona) })].map((s) => s.skill) : [];
  const choices = [...new Set([...on, ...all])];

  async function tap(k) {
    if (busy) return;
    const was = on;
    const next = on.includes(k) ? on.filter((x) => x !== k) : [...on, k];
    setOn(next); setBusy(true); setErr("");
    try { const r = await save(next); if (Array.isArray(r?.skills_used)) setOn(r.skills_used); }
    catch (e) { setOn(was); setErr(e.message || "Couldn't save that."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-1.5 text-[11px]" data-skill-tagger>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-white/60">Skill:</span>
        {!open && on.map((k) => <span key={k} className="pill !py-0.5 !text-[11px] !text-mcz-cyan">{labelForSkill(k)}</span>)}
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
                className="min-h-[32px] rounded-full border border-mcz-cyan/40 px-2.5 text-mcz-cyan">
          {open ? "Done" : on.length ? "Change" : "+ Credit a skill"}
        </button>
      </div>
      {open && (
        <div className="mcz-tab-enter space-y-1.5">
          <div className="flex flex-wrap gap-1.5">
            {choices.map((k) => (
              <button key={k} type="button" aria-pressed={on.includes(k)} disabled={busy} onClick={() => tap(k)}
                      className={`min-h-[36px] rounded-full border px-3 text-xs ${on.includes(k) ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/15 text-white/70"}`}>
                {on.includes(k) ? "✓ " : ""}{labelForSkill(k)}
              </button>
            ))}
            {shellHas("personaz") && data && (
              <button type="button" className="min-h-[36px] px-1 text-xs text-mcz-cyan underline"
                      onClick={() => goToSpot("personaz", persona ? `personaz-${persona}` : "personaz-skills")}>
                {all.length ? "Add another in PersonaZ" : "Add your skills in PersonaZ first"}
              </button>
            )}
          </div>
          {!data && !err && <p className="text-white/50">Loading your skills…</p>}
          {note && <p className="text-white/50">{note}</p>}
        </div>
      )}
      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
    </div>
  );
}

/** The tagger on one coach take: the fresh result and its history row. */
export const TakeSkills = ({ id, value }) => (
  <SkillTagger value={value} save={(skills_used) => api(`/api/economy/takescorez/${id}/skills/`, { method: "POST", body: { skills_used } })}
               note="Your profile shows this coach's best score under the skill." />
);
