// The EQ picture: the response curve the audio really has, one node per band, and the grid it is read against.
// A node moves by dragging (mouse or finger): sideways is frequency, up and down is gain for a bell or a shelf.
// Click an empty part of the picture to add a bell there. Keys work on a focused node: arrows move it, [ and ] change
// its width, Delete removes it. A drag changes only the picture while it is held, and is committed once on release,
// so a drag makes one undo step and restarts playback once, not on every pixel.
import { useRef, useState } from "react";
import {
  VIEW, PLOT, FREQ_TICKS, DISPLAY_DB, xOfFreq, yOfDb, nodeOf, curvePath, movedBand, nudgedBand, bandAt, describeBand,
} from "../eqGraph.js";

const COLORS = ["#22d3ee", "#f472b6", "#facc15", "#34d399", "#a78bfa", "#fb923c"];
const DB_TICKS = [-18, -12, -6, 0, 6, 12, 18];
const FREQ_LABEL = (f) => (f >= 1000 ? `${f / 1000}k` : `${f}`);
const sdb = (v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}`;

export default function EqGraph({ bands, onChange, gainMax = 12, cap, name = "EQ", onNote }) {
  const svg = useRef(null);
  const drag = useRef(null);              // { index, pointerId } while a node is held
  const [draft, setDraft] = useState(null);  // the bands while a node is held; null otherwise
  const [active, setActive] = useState(null);
  const shown = draft || bands;
  // The keyboard and the pointer both read the same list: a node's index is its place in `bands`.

  // The pointer's place in the picture's own coordinates, so a phone and a desktop read the same numbers.
  const at = (e) => {
    const r = svg.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * VIEW.w) / r.width, y: ((e.clientY - r.top) * VIEW.h) / r.height };
  };
  const commit = (list) => { setDraft(null); onChange(list); };

  function onNodeDown(e, i) {
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { index: i, pointerId: e.pointerId };
    setActive(i);
    setDraft(bands.slice());
  }
  function onMove(e) {
    if (!drag.current || e.pointerId !== drag.current.pointerId) return;
    const { x, y } = at(e);
    const i = drag.current.index;
    const base = bands[i];
    setDraft(bands.map((b, k) => (k === i ? movedBand(base, x, y, gainMax) : b)));
  }
  function onUp(e) {
    if (!drag.current || e.pointerId !== drag.current.pointerId) return;
    const d = draft;
    drag.current = null;
    if (d && JSON.stringify(d) !== JSON.stringify(bands)) commit(d);
    else setDraft(null);
  }
  // A click on the picture itself (its fill, its grid lines or the curve) adds a bell there. Not a click on an axis label.
  function onPickEmpty(e) {
    if (!["rect", "line", "path"].includes(e.target.tagName)) return;
    const { x, y } = at(e);
    const band = bandAt(x, y, gainMax, bands.length, cap);
    if (!band) { onNote?.(`Your plan holds ${cap} bands. Remove one to add a new one.`); return; }
    onNote?.("");
    setActive(bands.length);
    commit([...bands, band]);
  }
  function onKey(e, i) {
    const b = bands[i];
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); commit(bands.filter((_, k) => k !== i)); return; }
    const map = { "[": "narrow", "]": "widen" };
    const key = map[e.key] || e.key;
    const next = nudgedBand(b, key, { shift: e.shiftKey, range: gainMax });
    if (JSON.stringify(next) === JSON.stringify(b)) return;
    e.preventDefault();
    commit(bands.map((x, k) => (k === i ? next : x)));
  }

  const bandsOnGraph = shown.map((b, i) => ({ b, i, node: nodeOf(b) }));
  return (
    <div className="rounded-lg border border-white/10 bg-black/50 p-1.5">
      <svg ref={svg} viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="block w-full select-none" style={{ touchAction: "none", aspectRatio: `${VIEW.w} / ${VIEW.h}` }}
           role="group" aria-label={`${name} graph. Drag a point, or click an empty part to add a bell. Arrow keys move a focused point.`}
           onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
           onPointerDown={onPickEmpty}>
        <rect data-plot="1" x={PLOT.x0} y={PLOT.y0} width={PLOT.x1 - PLOT.x0} height={PLOT.y1 - PLOT.y0} fill="rgba(255,255,255,0.02)" />
        {FREQ_TICKS.map((f) => (
          <g key={f}>
            <line x1={xOfFreq(f)} x2={xOfFreq(f)} y1={PLOT.y0} y2={PLOT.y1} stroke="rgba(255,255,255,0.08)" />
            <text x={xOfFreq(f)} y={VIEW.h - 3} fontSize="8" fill="rgba(255,255,255,0.5)" textAnchor="middle">{FREQ_LABEL(f)}</text>
          </g>
        ))}
        {DB_TICKS.map((db) => (
          <g key={db}>
            <line x1={PLOT.x0} x2={PLOT.x1} y1={yOfDb(db)} y2={yOfDb(db)} stroke={db === 0 ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.08)"} />
            <text x={PLOT.x0 - 4} y={yOfDb(db) + 3} fontSize="8" fill="rgba(255,255,255,0.5)" textAnchor="end">{db === 0 ? "0" : sdb(db)}</text>
          </g>
        ))}
        <path d={curvePath(shown, gainMax, 180)} fill="none" stroke="#22d3ee" strokeWidth="1.8" strokeLinejoin="round" />
        {bandsOnGraph.map(({ b, i, node }) => {
          const color = COLORS[i % COLORS.length];
          const on = active === i;
          return (
            <g key={i} transform={`translate(${node.x} ${node.y})`}>
              <circle r="15" fill="transparent" style={{ cursor: "grab" }}
                      onPointerDown={(e) => onNodeDown(e, i)}
                      onDoubleClick={(e) => { e.stopPropagation(); commit(bands.filter((_, k) => k !== i)); }} />
              <circle r={on ? 7 : 5.5} fill={color} stroke="#000" strokeWidth="1" pointerEvents="none" />
              <text y="2.5" fontSize="7" fontWeight="700" fill="#000" textAnchor="middle" pointerEvents="none">{i + 1}</text>
              <rect x="-7" y="-7" width="14" height="14" fill="transparent" tabIndex={0} role="slider" data-node="1"
                    onPointerDown={(e) => onNodeDown(e, i)}
                    aria-label={`${name} point ${i + 1}: ${describeBand(b)}`}
                    aria-valuetext={describeBand(b)}
                    style={{ outline: "none" }}
                    onFocus={() => setActive(i)} onBlur={() => setActive(null)}
                    onKeyDown={(e) => onKey(e, i)} />
            </g>
          );
        })}
      </svg>
      <p className="mt-1 text-[10px] leading-snug text-white/50">
        {DISPLAY_DB} dB scale. Drag a point; a cut or notch moves sideways only. Click empty graph to add a bell. Tab to a point, then arrows move it, [ ] change width, Delete removes it.
      </p>
    </div>
  );
}
