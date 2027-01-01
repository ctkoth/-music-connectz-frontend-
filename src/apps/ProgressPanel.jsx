// The coach's memory, per instrument.
//
// Until `TakeScore` shipped, every score this app produced was handed to the
// browser and dropped, and `instruments._HISTORY_CAVEAT` had to tell members
// that Consistency, Voice Health and Goal Match "come from your history" while
// there was no history. This is where that history is read back.
//
// The one rule this screen must not break: **it never fills an empty slot with
// a number.** Every finding the server sends carries either a value or a `why`
// explaining what is missing, and this renders the `why` verbatim. A fake
// score at the moment somebody is deciding whether any of this is real is the
// substance rule's worst case — and unlike a fake price, nobody can catch it.
//
// It computes nothing else either. The strain level, the thresholds, the
// bridge and the three history scores are all the server's; a client that
// worked out its own "you're straining" would be a second opinion nobody
// asked for, on the one judgement in this app that a subscription cannot
// override.
import { useEffect, useState } from "react";
import { AlertTriangle, Loader2, TrendingDown, TrendingUp } from "lucide-react";
import { api } from "../api.js";
import { asDict, asList } from "../shape.js";
import { goToSpot } from "../goto.js";
import { shellHas } from "../standalone.js";
import RecentTakes, { OtherWork } from "../components/RecentTakes.jsx";
import LeftOutTakes from "../components/LeftOutTakes.jsx";
import CoachingBoard from "../components/CoachingBoard.jsx";
import WhyCard from "../components/WhyCard.jsx";
import ScaleCard from "../components/ScaleCard.jsx";
import { RatingRow } from "../components/Rating.jsx";
import { historyDetail } from "../historyCopy.js";
import { DoorButton } from "../components/PartGuide.jsx";

/** A history finding: the number large, with "/10" when there is one, and beside it what the number COUNTS
 *  (historyCopy). With no number the server's reason is the detail, and it shows "—", never a 0 standing in
 *  for "not measured". */
function Finding({ label, score, detail }) {
  return <RatingRow value={score} label={label} detail={detail} size="lg" outOf={score != null} />;
}

const STRAIN_STYLE = {
  clear: "border-emerald-400/25 bg-emerald-400/5 text-emerald-300",
  watch: "border-amber-400/30 bg-amber-400/5 text-amber-300",
  strain: "border-mcz-ember/35 bg-mcz-ember/10 text-mcz-ember",
  unmeasured: "border-white/10 bg-white/5 text-white/50",
};

export default function ProgressPanel({ appKey }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  // The first page is the newest ten. "Show all" asks the server for the rest; it is
  // remembered across reloads of the panel (goal saves, declares) so the list does not
  // snap shut under somebody who is reading it.
  const [all, setAll] = useState(false);

  const load = () => api(`/api/${appKey}/progress/${all ? "?takes=all" : ""}`)
    .then((d) => { setData(d); setErr(""); })
    .catch((e) => setErr(e.message || "Couldn't load your progress."));
  useEffect(() => { load(); }, [appKey, all]); // eslint-disable-line react-hooks/exhaustive-deps

  async function declare(patch) {
    setSaving(true);
    try { setData(await api(`/api/${appKey}/goal/`, { method: "POST", body: patch })); setErr(""); }
    catch (e) { setErr(e.message || "That didn't save."); }
    finally { setSaving(false); }
  }

  if (!data && !err) {
    return <p className="flex items-center gap-2 text-white/55">
      <Loader2 className="animate-spin" size={14} /> Loading your history…</p>;
  }
  // A failed fetch renders the reason rather than an empty progress screen —
  // an empty one reads as "you have done nothing", which is a different and
  // much worse claim than "this didn't load".
  if (err) return <p className="text-[12px] text-mcz-ember">{err}</p>;

  const declared = asDict(data.declared);
  const ranges = asList(data.ranges);
  const strain = asDict(data.strain);
  const weakest = asDict(data.weakest);
  const bridge = asDict(data.bridge);
  const detected = asDict(data.detected);
  const hist = asDict(data.history_scores);
  const trend = asDict(data.trend);
  const takes = asList(data.takes);
  // What each score in this panel means, served by the server beside the numbers (scorehelp.DESCRIBE).
  const describe = asDict(data.describe);
  const rangeLabels = Object.fromEntries(ranges.map((r) => [r.key, r.label]));
  const consistency = asDict(hist.consistency);
  const voice = asDict(hist.voice_health);
  const goal = asDict(hist.goal_match);

  return (
    <section className="space-y-4" data-tour={`${appKey}-progress`}>
      <WhyCard />
      <CoachingBoard appKey={appKey} coaching={data.coaching} recap={data.recap} />
      <header className="flex items-baseline gap-2">
        <h3 className="font-display text-lg font-bold">Your history</h3>
        <span className="text-[12px] text-white/55">
          {data.total_takes} coached take{data.total_takes === 1 ? "" : "s"}
        </span>
      </header>

      {/* Recovery first. It is a safety rule rather than a feature — no tier
          lifts it — so it sits above everything a member came here to read. */}
      {strain.level && strain.level !== "clear" && (
        <p className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[12px] ${STRAIN_STYLE[strain.level] || STRAIN_STYLE.unmeasured}`}>
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          <span>{strain.why}
            {strain.door && <span className="mt-1.5 block"><DoorButton door={strain.door} /></span>}
          </span>
        </p>
      )}

      {/* One card per row on a phone: the sentence saying what each number counts needs the width, and two columns
          squeezed it to nine lines. Three across from the small-tablet width up, where it fits. */}
      <div className="grid gap-2 sm:grid-cols-3">
        <Finding label="Consistency" score={consistency.score} detail={historyDetail("consistency", consistency)} />
        <Finding label="Voice health" score={voice.score} detail={historyDetail("voice_health", voice)} />
        <Finding label="Goal match" score={goal.score} detail={historyDetail("goal_match", goal, rangeLabels)} />
      </div>
      {/* The only one of the three with a door: no goal set is fixable from
          here, and a score that says "—" without saying how to fill it is the
          read-only surface the cross-pollination rule calls unfinished. */}
      {hist.goal_match?.open_in?.tab && shellHas(hist.goal_match.open_in.tab) && (
        <button onClick={() => goToSpot(hist.goal_match.open_in.tab, hist.goal_match.open_in.target)}
                className="text-[12px] text-mcz-cyan hover:underline">
          Set a goal range →
        </button>
      )}

      {/* Showing up is the fix for a thin habit, so the door is the recorder. */}
      {consistency.door && shellHas(consistency.door.tab) && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-white/60">To raise Consistency:</span>
          <DoorButton door={consistency.door} />
        </div>
      )}

      <ScaleCard scale={asDict(data.scale)} ladder={asList(data.ladder)} />

      {/* What the coach HEARD against what you SAID. Kept side by side rather
          than merged: collapsing them is how a goal quietly becomes a finding
          about you. */}
      {ranges.length > 0 && (
        <div className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-3" data-tour={`${appKey}:goal`}>
          <p className="text-[11px] uppercase tracking-wide text-white/55">Range</p>
          <p className="text-[12px] text-white/70">
            {detected.range
              ? <>Your takes read as <b>{bridge.from_label || detected.range}</b>
                  {detected.low && detected.high && <span className="text-white/60"> ({detected.low}–{detected.high})</span>}</>
              : <span className="text-white/60">{detected.why}</span>}
          </p>
          {bridge.why && <p className="text-[12px] text-white/50">{bridge.why}</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-[11px] text-white/60">
              What you are now
              <select value={declared.confirmed_range || ""} disabled={saving}
                      onChange={(e) => declare({ confirmed_range: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-2 py-1.5 text-sm text-white">
                <option value="">Haven't said</option>
                {ranges.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
              </select>
            </label>
            <label className="text-[11px] text-white/60">
              What you're working towards
              <select value={declared.goal_range || ""} disabled={saving}
                      onChange={(e) => declare({ goal_range: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-2 py-1.5 text-sm text-white">
                <option value="">Haven't said</option>
                {ranges.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
              </select>
            </label>
          </div>
          <p className="text-[11px] text-white/50">
            Set a goal and every take is scored against it without picking one each time.
          </p>
        </div>
      )}

      {/* Fatigue sensitivity moves the strain threshold and NOTHING else — and
          says so as a RESULT. It used to say "this only changes when the app
          eases you off the hard settings", which names the mechanism and leaves
          the member to guess what picking each option costs them. The sentences
          come from the server (takescorez.strain_rule), built from the rule's own
          numbers, so what is promised here is what the rule does. */}
      {strain.level !== "unmeasured" && (() => {
        const rule = data.strain_rule || {};
        const options = asList(data.sensitivities);
        const current = options.find((o) => o.key === (declared.fatigue_sensitivity || "normal"));
        return (
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-white/80" htmlFor="fatigue-sens">
              How quickly you feel it
            </label>
            <p className="text-[11px] leading-relaxed text-white/55">
              {rule.summary || "This only changes when the app eases you off the hard settings. It never moves a score."}
            </p>
            <select id="fatigue-sens" data-nomemo="true" value={declared.fatigue_sensitivity || ""} disabled={saving}
                    onChange={(e) => declare({ fatigue_sensitivity: e.target.value })}
                    className="w-full rounded-lg border border-white/10 bg-black/30 px-2 py-1.5 text-sm text-white sm:w-80">
              {options.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.lows_needed ? `${o.label} — holds back after ${o.lows_needed}` : o.label}
                </option>
              ))}
            </select>
            {current?.result && <p className="text-[12px] leading-relaxed text-white/75">{current.result}</p>}
            {strain.why && <p className="text-[11px] leading-relaxed text-white/60"><b className="text-white/75">Right now:</b> {strain.why}</p>}
            {rule.never && <p className="text-[11px] leading-relaxed text-white/55">{rule.never}</p>}
          </div>
        );
      })()}

      {/* The weak spot, and the way to work on it. Two weeks of takes, not one
          — one take's worst score is a bad day. */}
      <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
        <p className="text-[11px] uppercase tracking-wide text-white/55">Weakest lately</p>
        {weakest.key ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm">
                <b>{weakest.label}</b>
                <span className="text-white/60"> · average {weakest.average} / 10 across {weakest.takes} takes</span>
              </p>
              <DoorButton door={weakest.door} />
            </div>
            {describe[weakest.key] && <p className="mt-1 text-[12px] leading-snug text-white/60">{describe[weakest.key]}</p>}
          </>
        ) : <p className="text-[12px] text-white/60">{weakest.why}</p>}
      </div>

      <div className="rounded-xl border border-white/10 bg-black/20 p-3">
        <p className="mb-1.5 text-[11px] uppercase tracking-wide text-white/55">Movement</p>
        {trend.rows?.length ? <p className="mb-1.5 text-[12px] text-white/50">Your older takes against your newer ones, part by part.</p> : null}
        {trend.rows?.length ? (
          <ul className="space-y-1">
            {asList(trend.rows).map((r) => (
              <li key={r.key} className="flex items-center gap-2 text-[12px]">
                <span className="w-28 shrink-0 truncate text-white/70">{r.label}</span>
                <span className={r.change > 0 ? "text-emerald-300" : r.change < 0 ? "text-mcz-ember" : "text-white/55"}>
                  {r.change > 0 ? <TrendingUp size={12} className="inline" /> :
                   r.change < 0 ? <TrendingDown size={12} className="inline" /> : null}
                  {" "}{r.was} → {r.now}
                </span>
                {/* Both counts travel with it: a dimension that moved from one
                    take to one take has not moved. */}
                <span className="text-white/30">({r.was_n} older {r.was_n === 1 ? "take" : "takes"}, {r.now_n} newer)</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-[12px] text-white/60">{trend.why}</p>}
      </div>

      <RecentTakes takes={takes} dimensions={asList(data.dimensions)} describe={describe} appKey={appKey}
                   platforms={asList(data.hashtag_platforms)} total={data.total_takes} showingAll={all} onShowAll={() => setAll(true)}
                   onChanged={load} />
      {Array.isArray(data.other_takes)
        ? <OtherWork items={data.other_takes} dimensions={asList(data.dimensions)} describe={describe} appKey={appKey} platforms={asList(data.hashtag_platforms)} onChanged={load} />
        : <LeftOutTakes appKey={appKey} items={asList(data.left_out)} note={data.left_out_note} onChanged={load} />}
    </section>
  );
}
