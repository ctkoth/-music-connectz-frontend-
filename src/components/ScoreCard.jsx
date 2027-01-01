// The card a member reads after a take. The number is the most prominent thing on it, then the badge it has
// earned, then what is working, then what to do about what is not. Every number, badge, sentence and exercise on
// it is the server's (apps/economy/scorecard.py): the rung and the one above, the strengths, the work and its
// exercise, and the reason the number leans on strengths. This file only draws them, so a rule changed on the
// server shows here without a release.
import { useState } from "react";
import { goToSpot } from "../goto.js";
import { shellHas } from "../standalone.js";
import { RatingNumber, RatingRing } from "./Rating.jsx";
import PostTake from "./PostTake.jsx";
import FlawDoors from "./FlawDoors.jsx";
import { DoorButton } from "./PartGuide.jsx";
import { ScoreBreakdown } from "./Radar.jsx";
import { RUNG_CLASS, rungStates, tierArt, tierClass } from "../scoreCard.js";
import { useRankReveal } from "../useRankReveal.js";

/** A take that has a card leads with it. A reference listen never does: nothing in it is advice to the listener,
 *  so it keeps the lists it always had. */
export const hasCardFirst = (r) => !!r?.card && !r.reference;

/** The badge a number has earned: its art when the file loads, its emoji when it does not, and its name beside it.
 *  Nothing when the number has earned no rung yet; the next-rung line says what is short. */
export function TierBadge({ tier, mark = false, flashAt = null }) {
  const [noArt, setNoArt] = useState(false);
  if (!tier) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${tierClass(tier.key)} ${flashAt != null ? "mcz-badge-flash" : ""}`}
          style={flashAt != null ? { animationDelay: `${flashAt}ms` } : undefined}>
      {noArt
        ? <span aria-hidden>{tier.emoji}</span>
        : <img src={tierArt(tier.key, mark)} alt="" aria-hidden onError={() => setNoArt(true)}
               className={mark ? "h-4 w-auto" : "h-9 w-auto"} />}
      <span>{tier.name}</span>
    </span>
  );
}

// The rung above, and how far off it is. At the top of the ladder there is none to name.
function NextRung({ next, tier }) {
  if (!next) return tier ? <p className="text-[11px] text-white/60">Top of the ladder.</p> : null;
  return (
    <p className="text-[11px] text-white/60">
      Next: <b className="text-white/80">{next.emoji} {next.name}</b> at {next.at}
      {next.gap != null && <> — {next.gap} to go</>}
    </p>
  );
}

// One rung's art: its full badge, or the numeral crop in a line of text. The emoji stands in if the file does not load.
function RungArt({ rung, mark = false }) {
  const [noArt, setNoArt] = useState(false);
  if (noArt) return <span aria-hidden className="text-xl leading-none">{rung.emoji}</span>;
  return (
    <img src={tierArt(rung.key, mark)} alt="" aria-hidden onError={() => setNoArt(true)}
         className={mark ? "h-5 w-auto" : "h-14 w-14 object-contain"} />
  );
}

/** The whole RankZ ladder: every rung the server sent, with its threshold, so a member sees what Perfect asks for as well as
 *  where they stand. The rung earned is lit, the ones below it are passed, the next one is outlined and the rest
 *  wait. Compact is the row version: the numeral crops and the thresholds, nothing else. */
export function TierLadder({ ladder = [], earned = null, next = null, compact = false, legend = false, reveal = null }) {
  // A legend has no number to place, so every rung reads as the badge it is, at full strength.
  const rungs = rungStates(ladder, earned, next).map((r) => (legend ? { ...r, state: "passed" } : r));
  if (!rungs.length) return null;
  return (
    <div className={`grid items-end ${compact ? "gap-1" : "gap-2"}`} data-badgez-ladder
         style={{ gridTemplateColumns: `repeat(${rungs.length}, minmax(0, 1fr))` }}>
      {rungs.map((r) => {
        // `reveal` is the plan for a fresh result: the rungs up to the one earned come up in turn, and the earned one glows
        // once. A rung the plan does not name (the ones still ahead) is simply drawn, untouched.
        const at = reveal?.delays?.[r.key];
        const glows = reveal && r.key === reveal.earned;
        return (
          <div key={r.key} className={`relative flex flex-col items-center text-center ${at != null ? "mcz-rung-in" : ""}`}
               style={at != null ? { animationDelay: `${at}ms` } : undefined} title={`${r.name}, at ${Number(r.at).toFixed(1)}`}>
            {glows && <span aria-hidden="true" className="mcz-rung-glow" style={{ animationDelay: `${reveal.glowAt}ms` }} />}
            <div className={`relative flex items-center justify-center transition-transform duration-500 ${RUNG_CLASS[r.state]}`}>
              <RungArt rung={r} mark={compact} />
            </div>
            {!compact && (
              <span className={`mt-1 text-[10px] font-bold ${r.state === "locked" ? "text-white/40" : "text-white/85"}`}>{r.name}</span>
            )}
            <span className={`${compact ? "text-[9px]" : "text-[12px]"} font-extrabold tabular-nums ${r.state === "earned" ? "text-white" : "text-white/55"}`}>
              {Number(r.at).toFixed(1)}
            </span>
            {!compact && r.state === "next" && <span className="text-[9px] font-semibold uppercase tracking-wider text-white/50">next</span>}
            {!compact && r.state === "earned" && <span className="text-[9px] font-bold uppercase tracking-wider text-fuchsia-200">your badge</span>}
          </div>
        );
      })}
    </div>
  );
}

/** The score, drawn the way every rating is drawn, with its badge beside it.
 *  `ring` is the big figure of a coach result: the ring, the badge, the next rung, and the reason the number leans on
 *  strengths. Otherwise it is the large figure of a history row, with its badge under it. */
export function ScoreHero({ card, value, exact, ring = false }) {
  const tier = card?.overall?.tier ?? null;
  const next = card?.overall?.next ?? null;
  // The big ring is the fresh result: its rank is revealed once, with a flash and (if the member turned sound on) the
  // badge sound. A history row is not new and gets neither.
  const reveal = useRankReveal(card, ring);
  if (ring) {
    return (
      <div className="flex flex-col items-center gap-2 text-center">
        <RatingRing value={value} exact={exact} size={208} />
        <TierBadge tier={tier} flashAt={reveal ? reveal.glowAt : null} />
        {card?.ladder?.length > 0 && (
          <div className="w-full max-w-xs space-y-1.5 pt-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/55">RankZ</p>
            <TierLadder ladder={card.ladder} earned={tier?.key} next={next?.key} reveal={reveal} />
          </div>
        )}
        {card && <NextRung next={next} tier={tier} />}
        {card?.weighting && <p className="max-w-xs text-[11px] leading-relaxed text-white/50">{card.weighting}</p>}
      </div>
    );
  }
  return (
    <div className="flex flex-col items-start gap-1">
      <RatingNumber value={value} exact={exact} size="lg" outOf />
      {card?.ladder?.length > 0
        ? <TierLadder ladder={card.ladder} earned={tier?.key} next={next?.key} compact />
        : <TierBadge tier={tier} mark />}
    </div>
  );
}

// One part to work on: what it is, how far it is from solid, the exercise for it, why it helps, and the door to it.
function WorkItem({ item, doors }) {
  const door = item.door;
  const openable = doors && !!door?.tab && shellHas(door.tab);
  return (
    <div className="space-y-1.5 rounded-xl border border-dashed border-mcz-cyan/35 bg-black/25 p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[12px] font-semibold text-white/85">
          {item.label} <span className="text-white/45">{item.value}/10</span>
        </span>
        {item.minutes > 0 && (
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/70">{item.minutes} min</span>
        )}
      </div>
      {item.title && <p className="text-[13px] font-bold text-mcz-cyan">{item.title}</p>}
      {item.steps?.length > 0 && (
        <ol className="list-decimal space-y-1 pl-4 text-[12px] leading-relaxed text-white/80">
          {item.steps.map((s, i) => <li key={i}>{s}</li>)}
        </ol>
      )}
      {item.why && <p className="text-[11px] leading-relaxed text-white/55">{item.why}</p>}
      {item.memory && (
        <p className="rounded-lg bg-fuchsia-400/10 px-2 py-1.5 text-[11px] leading-relaxed text-fuchsia-200/90">
          <span className="font-semibold">Memory aid · </span>{item.memory}
        </p>
      )}
      {openable && (
        <button type="button" title={door.note || door.label} onClick={() => goToSpot(door.tab, door.target)}
                className="mt-0.5 inline-flex items-center gap-1 rounded-full border border-mcz-cyan/50 bg-mcz-cyan/10 px-3 py-1.5 text-[12px] font-bold text-mcz-cyan transition hover:bg-mcz-cyan/20"
                data-drill-door>
          {door.label} →
        </button>
      )}
    </div>
  );
}

/** What if: the same number worked out again with one part higher, biggest move first. SongZ only — the server sends it
 *  when the parts really do make the number, so nothing here is a guess and nothing is worked out on the device. */
function WhatIf({ whatIf }) {
  if (!whatIf?.rows?.length) return null;
  return (
    <div className="space-y-2 rounded-xl border border-amber-300/30 bg-amber-300/[0.05] p-3" data-what-if>
      <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-200/90">What if</p>
      <ul className="space-y-2">
        {whatIf.rows.map((r) => (
          <li key={r.key} className="flex items-center justify-between gap-3 text-[12px] leading-snug text-white/80">
            <span className="min-w-0">
              <b className="text-white">{r.label}</b> went from {r.from} to {r.to}
              {r.title && <span className="block text-[11px] text-white/55">Try: {r.title}</span>}
            </span>
            <span className="shrink-0 text-right tabular-nums">
              <span className="text-white/50">{whatIf.now} → </span><b className="text-[15px] text-amber-200">{r.overall}</b>
            </span>
          </li>
        ))}
      </ul>
      {whatIf.note && <p className="text-[11px] leading-relaxed text-white/55">{whatIf.note}</p>}
    </div>
  );
}

/** What is working, then what to work on, each with its exercise. The coach's own lines ride beside them, and the
 *  coach's own drills sit behind a disclosure so the card stays short. */
export function ScoreDetails({ card, appKey, practice = [], postId = null, doors = true }) {
  const [posting, setPosting] = useState(false);
  if (!card) return null;
  const strengths = card.strengths || [];
  const work = card.work || [];
  // The drill for each strong part, to keep it sharp (the server's `guide`; an older server sends none).
  const guide = Object.fromEntries((card.guide || []).map((g) => [g.key, g]));
  const sharpen = [...new Map(strengths.map((s) => guide[s.key]?.door).filter(Boolean)
    .map((d) => [`${d.tab}:${d.target}`, d])).entries()];
  return (
    <div className="space-y-3">
      {/* The take's own numbers as a radar and a list. Nothing renders for an older server that sends no parts. */}
      <ScoreBreakdown parts={card.parts} />
      {/* One tap from the numbers to a post: the same panel as "Post it" below, opened right here so nobody hunts for it. Free; the
          panel says what goes in the post and what is left out before anything is made. */}
      {postId && appKey && (
        <div className="space-y-1.5" data-score-post>
          <button type="button" onClick={() => setPosting((v) => !v)} aria-expanded={posting}
                  className="neon-btn inline-flex !w-auto items-center gap-2 px-3 py-1.5 text-xs">
            📮 Post this score <span className="font-semibold text-emerald-300">· free</span>
          </button>
          {posting && <PostTake appKey={appKey} take={{ id: postId }} onClose={() => setPosting(false)} />}
        </div>
      )}
      {card.feedback && (
        <p className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[13px] font-semibold leading-snug text-white/90" data-score-feedback>
          {card.feedback}
        </p>
      )}
      <div className="space-y-1.5 rounded-xl border border-emerald-300/25 bg-emerald-300/[0.04] p-3">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-300/80">What's working</p>
        {strengths.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {strengths.map((s) => (
              <span key={s.key} className="rounded-full bg-emerald-300/15 px-2.5 py-0.5 text-[12px] font-semibold text-emerald-200">
                {s.label} {s.value}
              </span>
            ))}
          </div>
        ) : card.best ? (
          <p className="text-[12px] text-white/75">
            Nothing has reached 7 yet. Your best part so far is <b className="text-white">{card.best.label} {card.best.value}</b>.
          </p>
        ) : null}
        {(card.praise || []).map((line, i) => (
          <p key={i} className="text-[12px] leading-relaxed text-white/75">“{line}”</p>
        ))}
        {doors && sharpen.some(([, d]) => shellHas(d.tab)) && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5" data-sharpen>
            <span className="text-[11px] text-white/55">Keep it sharp:</span>
            {sharpen.map(([k, d]) => <DoorButton key={k} door={d} />)}
          </div>
        )}
      </div>

      {work.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-mcz-cyan/80">
            {card.polish ? "Polish · your lowest strength" : "Work on"}
          </p>
          {work.map((w) => <WorkItem key={w.key} item={w} doors={doors} />)}
        </div>
      )}

      <WhatIf whatIf={card.what_if} />

      {(card.fixes || []).length > 0 && (
        <ul className="space-y-1 text-[12px] leading-relaxed text-white/65">
          {card.fixes.map((f, i) => (
            <li key={i}>
              · {f}
              {doors && <FlawDoors text={f} parts={card.guide} />}
            </li>
          ))}
        </ul>
      )}

      {practice.length > 0 && (
        <details className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
          <summary className="cursor-pointer text-[11px] font-semibold uppercase tracking-widest text-white/60">The coach's own drill</summary>
          <div className="mt-2 space-y-2">
            {practice.map((p, i) => (
              <div key={i} className="space-y-1 text-[12px] leading-relaxed text-white/75">
                <p><span className="font-semibold text-mcz-cyan">What · </span>{p.what}</p>
                {p.why && <p><span className="font-semibold text-mcz-cyan">Why · </span>{p.why}</p>}
                {p.how && <p><span className="font-semibold text-mcz-cyan">How · </span>{p.how}</p>}
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
