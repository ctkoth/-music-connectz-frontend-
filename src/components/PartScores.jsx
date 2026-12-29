import { labelForSkill } from "../personaSkills.js";
import { sectionsOf, span } from "../postParts.js";
import { RatingNumber } from "./Rating.jsx";

/** "Verse 1 · 0:20 – 1:16" with everybody on it and their own score: each voice, each player, the beat. */
export function CoachParts({ parts, title = "Each part, scored on its own" }) {
  const sections = sectionsOf(parts);
  if (!sections.length) return null;
  return (
    <section className="space-y-2" aria-label={title} data-coach-sections>
      <h4 className="font-display text-base font-extrabold text-white">{title}</h4>
      <ul className="space-y-2">
        {sections.map((s) => (
          <li key={s.key} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <p className="text-[13px] font-bold text-white">{s.label} {s.time && <span className="font-normal tabular-nums text-white/55">{s.time}</span>}</p>
            <ul className="mt-1 space-y-1">
              {s.scores.map((x, i) => (
                <li key={i} className="text-[12px] text-white/75">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="min-w-0 break-words">
                      {x.who.length ? <b className="text-mcz-cyan">{x.who.join(", ")}</b> : x.job || "This part"}
                      {x.who.length > 0 && (x.skills.length > 0 || x.job) && <span className="text-white/55"> · {x.skills.length ? x.skills.map(labelForSkill).join(", ") : x.job}</span>}
                    </span>
                    <span className="shrink-0"><RatingNumber value={x.exact} size="sm" outOf /></span>
                  </span>
                  {x.why && <span className="block text-[11px] text-white/55">{x.why}</span>}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <p className="text-[11px] text-white/50">These never change the overall score, and it never changes them.</p>
    </section>
  );
}

/** Who made each part of a post, with which skillz, and what listeners rated that part. */
export function PartsCredited({ parts, author = "" }) {
  if (!Array.isArray(parts) || !parts.length) return null;
  return (
    <ul className="mt-2 space-y-1 text-[12px]" aria-label="Who made each part" data-parts-credited>
      {parts.map((p) => (
        <li key={p.id} className="flex items-baseline justify-between gap-2 rounded-lg bg-white/[0.04] px-2.5 py-1.5 text-white/70">
          <span className="min-w-0 break-words">
            <b className="text-white/90">{p.name}</b> {span(p) && <span className="tabular-nums text-white/50">{span(p)}</span>}
            {(p.credits?.length ? p.credits : author ? [author] : []).map((u) => (
              <span key={u} className="block"><span className="text-mcz-cyan">@{u}</span>
                {p.skills?.[u]?.length > 0 && <span className="text-white/55"> · {p.skills[u].map(labelForSkill).join(", ")}</span>}</span>
            ))}
          </span>
          <span className="shrink-0 text-white/50">
            {p.median != null ? <><RatingNumber value={p.median} size="sm" outOf /> from {p.raters}</> : "Not rated yet"}
          </span>
        </li>
      ))}
    </ul>
  );
}
