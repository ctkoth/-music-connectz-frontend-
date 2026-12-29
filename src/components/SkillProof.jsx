import { Link } from "react-router-dom";
import { MONEY } from "../resources.js";
import { RatingNumber, RatingStars } from "./Rating.jsx";
import { PERSONA_LABELS, labelForSkill, rateUnitWord } from "../personaSkills.js";
import { experienceLine, ratingDetail, workShown } from "../skillsUsed.js";
import { goToSpot } from "../goto.js";

// What a skill stands on, always in this order: since when → the work → how it was rated → the price.
// Every line is the server's (`skill_ratings`), already cut to what this viewer may open. The price is
// the member's own number and is never worked out from the rating beside it.

const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** The work behind one skill: posts, coach takes, workouts. */
export function SkillWork({ s }) {
  const { shown, more } = workShown(s);
  const takes = s.takes || [];
  if (!shown.length && !takes.length && !s.sessions) {
    return <p className="text-[12px] text-white/55">{s.rating != null ? "The rated work isn't open to you." : "No work credited to this yet."}</p>;
  }
  return (
    <ul className="space-y-1 text-[12px]">
      {shown.map((w) => (
        <li key={w.item_key || w.id} className="flex items-baseline justify-between gap-2">
          {/* New tab: this opens over a profile, or beside unsaved edits. */}
          <a href={w.url} target="_blank" rel="noreferrer" className="min-w-0 truncate text-mcz-cyan hover:underline">🎧 {w.title || `Post ${w.id}`}</a>
          <span className="shrink-0 text-white/60"><RatingNumber value={w.rating} size="sm" outOf /> from {w.count}</span>
        </li>
      ))}
      {more > 0 && <li className="text-white/50">+{plural(more, "more post")}</li>}
      {takes.map((t) => (
        <li key={t.app} className="flex items-baseline justify-between gap-2 text-white/75">
          <span className="min-w-0 truncate">👑 {t.label} coach · {plural(t.count, "take")}</span>
          <span className="shrink-0 text-white/60">best <RatingNumber value={t.best} size="sm" outOf /></span>
        </li>
      ))}
      {s.sessions > 0 && <li className="text-white/75">🏋️ {plural(s.sessions, "BodieZ workout")}</li>}
    </ul>
  );
}

function Card({ s }) {
  const rated = s.rating != null;
  return (
    <li className="mcz-reveal rounded-xl border border-white/10 bg-white/[0.04] p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[15px] font-bold text-white">{labelForSkill(s.skill)}</p>
          {s.learned && <p className="text-[12px] text-white/65">⏳ {experienceLine(s).replace(/^Started/, "Since")}</p>}
        </div>
        {rated && <RatingNumber value={s.rating} size="lg" outOf />}
      </div>
      {rated && (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3">
          <RatingStars value={s.rating} size="sm" />
          <span className="text-[11px] text-white/55">{ratingDetail(s)}</span>
        </div>
      )}
      <div className="mt-2"><SkillWork s={s} /></div>
      {(!rated || s.rate_cents > 0) && (
        <p className="mt-2 flex justify-between text-[12px] text-white/55">
          <span>{rated ? "" : "Not rated yet"}</span>
          {s.rate_cents > 0 && <b className="text-mcz-gold">{MONEY} ${(s.rate_cents / 100).toFixed(s.rate_cents % 100 ? 2 : 0)} {rateUnitWord(s.rate_unit)}</b>}
        </p>
      )}
    </li>
  );
}

/** The skills section of a profile. `mine` adds the way to edit; a stranger with nothing to see gets nothing. */
export default function SkillProof({ skills, mine = false, inApp = true }) {
  if (!Array.isArray(skills) || (!skills.length && !mine)) return null;
  const groups = new Map();
  for (const s of skills) groups.set(s.persona, [...(groups.get(s.persona) || []), s]);
  return (
    <section aria-label="SkillZ and ratings" data-tour="skill-ratings" className="space-y-3 rounded-2xl border border-mcz-gold/30 bg-mcz-gold/[0.04] p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-lg font-extrabold text-mcz-gold">⭐ SkillZ &amp; ratings</h3>
        {mine && inApp && <button type="button" className="min-h-[32px] text-xs text-mcz-cyan" onClick={() => goToSpot("personaz", "personaz-skills")}>Edit in PersonaZ</button>}
      </div>
      {!skills.length && <p className="text-[13px] text-white/65">Pick your skills in PersonaZ. Credit them on posts, coach takes and workouts, and the ratings show here.</p>}
      {[...groups].map(([persona, rows]) => (
        <div key={persona || "credits"}>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-widest text-white/55">{PERSONA_LABELS[persona] || persona || "Credited on collabs"}</p>
          <ul className="grid gap-2 sm:grid-cols-2">{rows.map((s) => <Card key={s.skill} s={s} />)}</ul>
        </div>
      ))}
    </section>
  );
}

/** The skills a post used, named on the post. The author opens to their ratings. */
export function SkillsCredited({ skills, author = "" }) {
  const list = (Array.isArray(skills) ? skills : []).filter((k) => typeof k === "string" && k);
  if (!list.length) return null;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-white/60" data-skills-credited>
      Skills used:
      {list.map((k) => (author
        ? <Link key={k} to={`/u/${encodeURIComponent(author)}`} className="pill !py-0.5 !text-[11px] !text-mcz-cyan">{labelForSkill(k)}</Link>
        : <span key={k} className="pill !py-0.5 !text-[11px]">{labelForSkill(k)}</span>))}
    </p>
  );
}
