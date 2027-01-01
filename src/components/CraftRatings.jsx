// DirectZ's craft rating, shown to the member who asked for it: the overall, the five scores behind it, any options they
// added, and what to keep and change. A video with no rating says why and that it wasn't charged.
import { RatingRow } from "./Rating.jsx";
import ReportAI from "./ReportAI.jsx";
import { PROMPTZ } from "../resources.js";
import { asList } from "../shape.js";
import { askedForCraft } from "../craftRatings.js";

function Notes({ title, items }) {
  const list = asList(items);
  if (!list.length) return null;
  return (
    <div>
      <p className="font-semibold text-white">{title}</p>
      <ul className="list-disc space-y-1 pl-4">{list.map((t) => <li key={t} className="break-words">{t}</li>)}</ul>
    </div>
  );
}

function Scores({ scores, labels }) {
  const rows = Object.entries(labels || {}).filter(([k]) => scores?.[k] != null);
  if (!rows.length) return null;
  return <div className="grid gap-2 sm:grid-cols-2">{rows.map(([k, label]) => <RatingRow key={k} value={scores[k]} label={label} size="sm" />)}</div>;
}

export default function CraftRatings({ works, latest }) {
  const rated = asList(works).filter(askedForCraft);
  if (!rated.length) return null;
  return (
    <section className="neon-frame space-y-2 p-4" data-tour="directz-craft">
      <h3 className="text-sm font-bold">Your craft ratings</h3>
      <p className="text-[11px] text-white/60">What the AI saw in your videos. Reading them again is free.</p>
      {rated.map((w) => {
        const c = w.craft || {};
        return (
          <details key={`${w.id}-${w.id === latest}`} open={w.id === latest} className="rounded-xl border border-white/10 bg-black/30 p-3">
            <summary className="min-h-[32px] cursor-pointer break-words text-sm font-semibold">
              {w.title} <span className="text-white/60">· {c.score != null ? `${c.score}/10` : "no rating"}</span>
            </summary>
            {c.score == null ? (
              <p className="pt-2 text-xs text-white/70">No rating: {w.rating_note}. You weren&apos;t charged for it, and your video is posted.</p>
            ) : (
              <div className="space-y-3 pt-2 text-xs text-white/70">
                <RatingRow value={c.score} label="Overall" detail={c.verdict} />
                <Scores scores={c.scores} labels={w.craft_scores} />
                {c.extras && <p className="font-semibold text-white">Your extras <span className="font-normal text-white/60">(not part of the overall)</span></p>}
                <Scores scores={c.extras} labels={w.craft_extras} />
                <Notes title="What works" items={c.strengths} />
                <Notes title="What to change next time" items={c.fixes} />
                <p className="text-white/55">{c.cost_cents ? `Charged −${c.cost_cents} ${PROMPTZ}.` : "Covered by a free PromptZ."}</p>
                <ReportAI app="directz" id={w.id} said={[c.verdict, c.strengths, c.fixes]} />
              </div>
            )}
          </details>
        );
      })}
    </section>
  );
}
