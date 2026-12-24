// One lift's progress (bodiez_lifts.py): a line over the member's finished sessions — estimated one-rep max, top set or
// volume for a weighted lift, best reps for a bodyweight one — with the bests beside it, the %-of-max table and the plate
// calculator. Every number is the server's or arithmetic on it; the estimate says it is an estimate, next to the lift that
// was really done.
import { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import { fmtWeight, fromKg } from "../weightUnit.js";
import { STEP, pctTable } from "../liftMath.js";
import PlateCalc from "./PlateCalc.jsx";
import { anyAvg, avgLine } from "../setRpe.js";

const METRICS = {
  e1rm: { label: "Est. 1-rep max", of: (g) => g.e1rm_kg, kg: true },
  top: { label: "Top set", of: (g) => g.top?.weight_kg ?? null, kg: true },
  volume: { label: "Volume", of: (g) => (g.volume_kg > 0 ? g.volume_kg : null), kg: true },
  rpe: { label: "Your RPE", of: (g) => g.rpe_avg ?? null, rpe: true },
  reps: { label: "Best reps", of: (g) => g.best_reps || null, kg: false },
};

function Chart({ points, fmt, label }) {
  const [hover, setHover] = useState(null);
  const W = 320, H = 120, P = 22;
  if (points.length < 2) return <p className="text-[11px] text-white/45">{points.length ? "One session so far — the line starts with the next one." : `No ${label.toLowerCase()} to chart yet.`}</p>;
  const ys = points.map((p) => p.v), lo = Math.min(...ys), hi = Math.max(...ys), span = hi - lo || 1;
  const x = (i) => P + (i * (W - 2 * P)) / (points.length - 1);
  const y = (v) => H - P - ((v - lo) / span) * (H - 2 * P);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(" ");
  const h = hover != null ? points[hover] : null;
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-32 w-full touch-none" role="img" aria-label={`${label} over ${points.length} sessions, from ${fmt(points[0].v)} to ${fmt(points.at(-1).v)}`}
           onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); const fx = ((e.clientX - b.left) / b.width) * W; setHover(Math.max(0, Math.min(points.length - 1, Math.round(((fx - P) / (W - 2 * P)) * (points.length - 1))))); }}
           onPointerLeave={() => setHover(null)}>
        {[lo, (lo + hi) / 2, hi].map((v) => <line key={v} x1={P} x2={W - P} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.08)" />)}
        <text x={P} y={y(hi) - 4} className="fill-white/50" fontSize="9">{fmt(hi)}</text>
        <text x={P} y={y(lo) + 11} className="fill-white/50" fontSize="9">{fmt(lo)}</text>
        <path d={d} fill="none" stroke="#22d3ee" strokeWidth="2" strokeLinejoin="round" />
        {points.map((p, i) => <circle key={p.key} cx={x(i)} cy={y(p.v)} r={hover === i ? 5 : 3} fill="#0b0b12" stroke="#22d3ee" strokeWidth="2" />)}
        {h && <line x1={x(hover)} x2={x(hover)} y1={P / 2} y2={H - P / 2} stroke="rgba(255,255,255,0.25)" />}
      </svg>
      {h && (
        <p className="pointer-events-none absolute right-1 top-0 rounded bg-black/80 px-1.5 py-0.5 text-[11px] text-white">
          {new Date(h.date).toLocaleDateString()} · {fmt(h.v)}{h.top ? ` · top ${h.top}` : ""}
        </p>
      )}
    </div>
  );
}

export default function LiftProgress({ exerciseId, side = "", unit, compact = false, boxWeight = null, barbell = false }) {
  const [d, setD] = useState(undefined);
  const [metric, setMetric] = useState(null);
  useEffect(() => {
    let live = true;
    setD(undefined);
    api(`/api/economy/bodiez/exercises/${exerciseId}/progress/${side ? `?one_sided=${side}` : ""}`)
      .then((x) => { if (live) setD(x); }).catch(() => { if (live) setD(null); });
    return () => { live = false; };
  }, [exerciseId, side]);
  const m = metric || (d?.weighted ? "e1rm" : "reps");
  const spec = METRICS[m];
  const points = useMemo(() => (d?.sessions || []).map((g) => ({ key: g.session_id, date: g.date, v: spec.kg ? fromKg(spec.of(g), unit) : spec.of(g),
    raw: spec.of(g), top: g.top ? `${g.top.reps} × ${fmtWeight(g.top.weight_kg, unit)}` : "" })).filter((p) => p.raw != null), [d, m, unit]); // eslint-disable-line react-hooks/exhaustive-deps
  const fmtPt = (v) => (spec.kg ? `${Math.round(v * 10) / 10} ${unit}` : spec.rpe ? `RPE ${v}` : `${v} reps`);

  if (d === undefined) return <p className="text-[11px] text-white/40">Loading progress…</p>;
  if (d === null) return <p className="text-[11px] text-white/45">Progress didn't load. Nothing else is affected.</p>;
  if (!d.sessions.length) return (
    <div className="space-y-2">
      <p className="text-[11px] text-white/45">No finished sessions of this lift yet{side ? " done this way" : ""} — finish one and its progress starts here.</p>
      {!compact && <PlateCalc unit={unit} start={boxWeight} />}
    </div>
  );
  const best = d.best;
  const e1 = best.e1rm_kg != null ? fromKg(best.e1rm_kg, unit) : null;
  return (
    <div className="space-y-2 text-xs">
      <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label="What to chart">
        {Object.entries(METRICS).filter(([k]) => (k === "rpe" ? anyAvg(d.sessions) : d.weighted ? k !== "reps" : k === "reps")).map(([k, v]) => (
          <button key={k} type="button" role="radio" aria-checked={m === k} onClick={() => setMetric(k)}
                  className={`rounded-full border px-2 py-0.5 ${m === k ? "border-mcz-cyan bg-mcz-cyan/20 text-white" : "border-white/15 text-white/60"}`}>{v.label}</button>
        ))}
        <span className="text-white/45">· {d.sessions.length} session{d.sessions.length === 1 ? "" : "s"}{side ? ` (${side === "arm" ? "one arm" : "one leg"})` : ""}</span>
      </div>
      <Chart points={points} fmt={fmtPt} label={spec.label} />
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-white/80">
        {best.top && <span>Heaviest: <b className="text-white">{best.top.reps} × {fmtWeight(best.top.weight_kg, unit)}</b></span>}
        {e1 != null && <span>Est. 1-rep max: <b className="text-white">{fmtWeight(best.e1rm_kg, unit)}</b> <span className="text-white/45">(estimate)</span></span>}
        {best.volume_kg != null && <span>Best session volume: <b className="text-white">{Math.round(fromKg(best.volume_kg, unit)).toLocaleString()} {unit}</b></span>}
        <span>Most reps in a set: <b className="text-white">{best.reps}</b></span>
      </div>
      {d.weighted && <p className="text-[11px] text-white/45">{d.rule}</p>}
      {m === "rpe" && <p className="text-[11px] text-white/45">{avgLine([...d.sessions].reverse().find((g) => g.rpe_avg != null)) || "No set rated yet"} (latest session with a rating). It is your own number: it moves no record, rating or badge.</p>}
      {!compact && e1 != null && (
        <details className="rounded bg-white/5 p-2">
          <summary className="cursor-pointer text-white/70">% of your estimated max</summary>
          <div className="mt-1 grid grid-cols-3 gap-1 sm:grid-cols-5">
            {pctTable(e1, STEP[unit] || 2.5).map((r) => <span key={r.pct} className="rounded bg-black/30 px-1.5 py-0.5"><span className="text-white/50">{r.pct}%</span> {r.w} {unit}</span>)}
          </div>
          <p className="mt-1 text-[11px] text-white/45">Rounded down to what a standard set of plates can load. Free; nothing is saved.</p>
        </details>
      )}
      {(barbell || !compact) && <PlateCalc unit={unit} start={boxWeight ?? (best.top ? fromKg(best.top.weight_kg, unit) : null)} />}
    </div>
  );
}
