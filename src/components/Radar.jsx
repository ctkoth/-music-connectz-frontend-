// The skill breakdown on a score card: a radar of the take's own numbers, and the same numbers written out beside it.
//
// Every vertex is a real score out of ten (src/radar.js holds the geometry and the rule). A part the coach did not
// score is left off, never drawn as a zero, and under three real numbers there is no shape, so only the list shows.
// The list is not a repeat of the chart: it is what a screen reader reads and what a member compares, and it
// carries the same colour for the same number everywhere (rating.js), so a 6 is the same colour here as in a row.
import { drawable, radarShape, radarSummary } from "../radar.js";
import { ratingText, ratingTone } from "../rating.js";

const LINE = 11; // px between the lines of a two-line name

/** The chart. `shape` comes from radarShape(); null draws nothing. */
export function Radar({ shape, summary = "", animate = false, className = "" }) {
  if (!shape) return null;
  const { width, height, cx, cy, spokes, rings, polygon } = shape;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={summary}
         className={`mx-auto block h-auto w-full max-w-[380px] overflow-visible ${className}`} data-radar>
      {/* the guide rings, 25 / 50 / 75 / 100% of the way out: the outer one is 10/10 */}
      {rings.map((r) => (
        <polygon key={r.frac} points={r.polygon} fill="none" stroke="white"
                 strokeOpacity={r.frac === 1 ? 0.28 : 0.1} strokeWidth={r.frac === 1 ? 1.2 : 1} />
      ))}
      {spokes.map((s) => (
        <line key={s.key} x1={cx} y1={cy} x2={s.tip.x} y2={s.tip.y} stroke="white" strokeOpacity="0.12" />
      ))}
      <g className={animate ? "mcz-radar-grow" : undefined} style={{ transformOrigin: `${cx}px ${cy}px` }}>
        <polygon points={polygon} fill="#22d3ee" fillOpacity="0.2" stroke="#22d3ee" strokeWidth="2" strokeLinejoin="round"
                 style={{ filter: "drop-shadow(0 0 5px rgba(34,211,238,0.55))" }} />
        {spokes.map((s) => (
          <circle key={s.key} cx={s.at.x} cy={s.at.y} r="4" fill="currentColor" stroke="#07060d" strokeWidth="1.5"
                  className={ratingTone(s.value)} />
        ))}
      </g>
      {/* The score itself, at each vertex, pushed a little outward so it sits clear of the dot. A zero at the
          centre has no outward direction, so it is placed straight up. */}
      {spokes.map((s) => {
        const dx = s.at.x - cx, dy = s.at.y - cy;
        const len = Math.hypot(dx, dy);
        const ux = len < 1 ? 0 : dx / len, uy = len < 1 ? -1 : dy / len;
        const x = s.at.x + ux * 13, y = s.at.y + uy * 13 + 3.5;
        return (
          <text key={`v-${s.key}`} x={x} y={y} textAnchor="middle" fontSize="11" fontWeight="800"
                className={ratingTone(s.value)} fill="currentColor" data-radar-value>
            {ratingText(null, s.value)}
          </text>
        );
      })}
      {spokes.map((s) => {
        const first = s.top
          ? s.lab.y - 2 - (s.lines.length - 1) * LINE
          : s.bottom
            ? s.lab.y + 9
            : s.lab.y + 3.5 - ((s.lines.length - 1) * LINE) / 2;
        return (
          <text key={s.key} x={s.lab.x} y={first} textAnchor={s.anchor} fill="white" fillOpacity="0.72"
                fontSize="10" fontWeight="600" letterSpacing="0.06em" aria-hidden="true">
            {s.lines.map((line, i) => (
              <tspan key={i} x={s.lab.x} dy={i === 0 ? 0 : LINE}>{line.toUpperCase()}</tspan>
            ))}
          </text>
        );
      })}
    </svg>
  );
}

/** The numbers, one row each, in the instrument's order: a dot in the rating's own colour, the name, the score. */
export function RadarLegend({ parts }) {
  const shown = drawable(parts);
  if (!shown.length) return null;
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-1.5" data-radar-legend>
      {shown.map((p) => (
        <li key={p.key ?? p.label} className="flex min-w-0 items-baseline justify-between gap-2 text-[13px]">
          <span className="flex min-w-0 items-center gap-1.5">
            <i aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full bg-current ${ratingTone(p.value)}`} />
            <span className="truncate text-white/80">{p.label}</span>
          </span>
          <span className={`shrink-0 font-display font-extrabold tabular-nums ${ratingTone(p.value)}`}>{ratingText(null, p.value)}</span>
        </li>
      ))}
    </ul>
  );
}

/** The panel: radar over its legend, and what the picture means. Nothing at all when no part has a number. */
export function ScoreBreakdown({ parts, animate = true, title = "Skill breakdown" }) {
  const shown = drawable(parts);
  if (!shown.length) return null;
  const shape = radarShape(parts);
  return (
    <section className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3" data-score-breakdown>
      <p className="text-[11px] font-semibold uppercase tracking-widest text-mcz-cyan/80">{title}</p>
      <Radar shape={shape} summary={radarSummary(parts)} animate={animate} />
      <RadarLegend parts={shown} />
      <p className="text-[11px] leading-relaxed text-white/45">
        {shape ? "The outer ring is 10. " : ""}Each number is the coach's own score for that part of this one take.
      </p>
    </section>
  );
}
