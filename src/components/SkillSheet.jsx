// Your skills and the gear behind them — the character sheet. Each skill is a stat (its listener rating and the time you have
// put in), the gear tied to it is the loadout, and where a stat is missing the next step is a button that lands on the control.
// It decides nothing: every number, the sentence beside a missing one and where the button goes are `/api/economy/equipmentz/`
// (equipmentz.py). Gear adds nothing to any stat — the screen says so — so what you see is only ever what listeners rated and
// what you dated yourself. `compact` is the ProfileZ strip: the top few and a way into EquipmentZ.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { asDict, asList } from "../shape.js";
import { goToSpot } from "../goto.js";
import { yearsText } from "../wishes.js";

export default function SkillSheet({ data, compact = false }) {
  const [own, setOwn] = useState(null);
  useEffect(() => {
    if (data) return undefined;
    let live = true;
    api("/api/economy/equipmentz/").then((r) => live && setOwn(asDict(r))).catch(() => {});
    return () => { live = false; };
  }, [data]);
  const d = data || own;
  const rows = asList(d?.by_skill);
  if (!d || rows.length === 0) return null;
  const shown = compact ? rows.slice(0, 4) : rows;
  return (
    <section className="space-y-2" data-tour="skill-sheet" aria-label="Your skills and gear">
      <p className="text-sm font-bold">🧙 Your skills and their gear</p>
      <ul className="space-y-2">
        {shown.map((r) => (
          <li key={r.skill} className="re-card space-y-1">
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <b className="break-words">{r.skill}</b>
              <span className="text-[12px] text-mcz-cyan">{r.rating == null ? "not rated yet" : `rating ${r.rating} · ${r.count} rated`}</span>
              <span className="text-[12px] text-white/60">{r.approximate && r.years != null ? "about " : ""}{yearsText(r.years)}</span>
            </p>
            <p className="text-[11px] text-white/60">
              {r.gear.length ? `🎒 ${r.gear.join(" · ")}` : "No gear tied to it yet."}
            </p>
            {r.cta && (
              <p className="text-[11px]">
                <button type="button" className="re-link" onClick={() => goToSpot(r.cta.tab, r.cta.target)}>{r.cta.label} →</button>
                {r.cta.why && <span className="text-white/45"> {r.cta.why}</span>}
              </p>
            )}
          </li>
        ))}
      </ul>
      {compact ? (
        <button type="button" className="re-link text-[11px]" onClick={() => goToSpot("equipmentz", "equipmentz-list")}>Tie your gear to these skills in EquipmentZ →</button>
      ) : (
        <p className="text-[10px] text-white/40">{d.skills_note}</p>
      )}
    </section>
  );
}
