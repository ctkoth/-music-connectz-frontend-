import { useEffect, useState } from "react";
import { api } from "../api.js";
import { PERSONA_SKILLS, findSkill, skillsFor, splitLabel } from "../personaSkills.js";
import { personaList } from "../personaShape.js";
import { skillArt } from "../skillArt.js";
import { STYLE_INFO } from "../styleInfo.js";
import { playSound } from "../sound.js";
import { forgetMySkills } from "./SkillTagger.jsx";

// What the coach heard, as its picture: "Heard: Trap". It comes from the server's own list (skillheard.py) and is never part of a score.
// The picture spells the skill, so the name is written only when there isn't one. `mine` offers to put it on the profile, once, when
// they hold a PersonaZ it belongs under and it isn't there yet.
export default function HeardSkill({ skill, mine = false, saw = false }) {
  const [me, setMe] = useState(null);
  const [state, setState] = useState("");
  const key = skill?.key;
  useEffect(() => {
    if (!mine || !key) return undefined;
    let on = true;
    api("/api/auth/me/").then((d) => { if (on) setMe(personaList(d?.personas)); }).catch(() => {});
    return () => { on = false; };
  }, [mine, key]);
  if (!key || !skill.label) return null;
  const holders = Object.keys(PERSONA_SKILLS).filter((p) => skillsFor(p)[key] === skill.label);
  // Styles share a name with music (Jazz) and with each other (Drama), so what was SEEN wears the picture of the art that is watched.
  const home = (saw && ["dancer", "mime", "actor"].find((p) => holders.includes(p))) || holders[0];
  const art = home && skillArt(home, key);
  const { name } = splitLabel(skill.label);
  const held = (me || []).filter((p) => p?.key && skillsFor(p.key)[key] === skill.label);
  const canAdd = held.length > 0 && !held.some((p) => findSkill(p.key, p.skills, key));
  async function add() {
    setState("busy");
    try {
      const fresh = personaList((await api("/api/auth/me/")).personas);   // read again, so a change made elsewhere is not written over
      const at = fresh.findIndex((p) => p?.key === held[0].key);
      if (at < 0) throw new Error("That PersonaZ is no longer on your profile.");
      if (!findSkill(held[0].key, fresh[at].skills, key)) {
        const personas = fresh.map((p, i) => (i === at ? { ...p, skills: [...(p.skills || []), { name: key }] } : p));
        await api("/api/auth/me/", { method: "PATCH", body: { personas } });
      }
      forgetMySkills(); playSound("saved"); setState("done");
    } catch (e) { setState(e.message || "Not saved. Try again."); }
  }
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-mcz-gold/40 bg-mcz-gold/[0.07] p-2.5 text-left" data-tour="heard-skill" data-heard={key}>
      {art && <img src={art} alt={name} className="h-20 w-20 shrink-0 rounded-xl" />}
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-widest text-mcz-gold">{saw ? "👀 The coach saw" : "🎧 The coach heard"}{art ? "" : `: ${skill.label}`}</p>
        {skill.why && <p className="text-[13px] leading-snug text-white/80">{skill.why}</p>}
        {STYLE_INFO[key] && <p className="mt-1 text-[12px] leading-snug text-white/60">{name}: {STYLE_INFO[key]}</p>}
        {state === "done" ? <p role="status" className="mt-1 text-sm font-bold text-emerald-300">On your SkillZ ✓</p>
          : canAdd && <button type="button" className="re-btn mt-1.5 min-h-[40px] !w-auto px-4 text-sm font-bold" disabled={state === "busy"} onClick={add}>+ Add to my SkillZ</button>}
        {state && state !== "done" && state !== "busy" && <p role="status" className="text-xs text-mcz-ember">{state}</p>}
      </div>
    </div>
  );
}
