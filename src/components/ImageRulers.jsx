// ImageZ's rulers and the dragging of guides. It owns the ticks and the pointer work; the guides themselves live on the
// document (layers.js), so every change goes out through onAdd / onMove / onRemove and is one Undo step in the editor.
import { useEffect, useRef, useState } from "react";
import { canvasPos, rulerTicks } from "../imageedit/rulers.js";
import { guidesOf } from "../imageedit/layers.js";

const SIZE = 18;
const GUIDE = "#60a5fa";

/**
 * One ruler. `along` is the axis the numbers run along: "x" for the top ruler (and the vertical guides marked on it),
 * "y" for the left one (and the horizontal guides). Dragging out of empty ruler makes a guide on the OTHER axis;
 * dragging a mark moves its guide, and letting go off the canvas takes it away.
 */
function Ruler({ along, doc, canvasRef, scrollerRef, tick, onPreview, onAdd, onMove, onRemove }) {
  const el = useRef(null);
  const [geom, setGeom] = useState(null);
  const x = along === "x";
  const len = x ? doc.w : doc.h;
  const mine = x ? guidesOf(doc).v : guidesOf(doc).h;          // the guides marked on this ruler
  const made = x ? "h" : "v";                                    // what dragging out of the empty ruler makes
  const owns = x ? "v" : "h";                                    // what the marks on this ruler are

  useEffect(() => {
    const c = canvasRef.current, r = el.current;
    if (!c || !r) return;
    const cr = c.getBoundingClientRect(), rr = r.getBoundingClientRect();
    setGeom(x
      ? { origin: cr.left - rr.left, scale: cr.width / doc.w, span: rr.width, canvasStart: cr.left, canvasTop: cr.top, cw: cr.width, ch: cr.height }
      : { origin: cr.top - rr.top, scale: cr.height / doc.h, span: rr.height, canvasStart: cr.top, canvasTop: cr.left, cw: cr.width, ch: cr.height });
  }, [tick, doc.w, doc.h, canvasRef, x]);

  // Where the pointer is on each axis, in canvas pixels (null off the canvas).
  const where = (e) => {
    const c = canvasRef.current;
    if (!c) return { px: null, py: null };
    const cr = c.getBoundingClientRect();
    return { px: canvasPos(e.clientX, cr.left, cr.width / doc.w, doc.w), py: canvasPos(e.clientY, cr.top, cr.height / doc.h, doc.h) };
  };

  const begin = (e, mark) => {
    e.preventDefault(); e.stopPropagation();
    // New: the pointer's position on the axis the guide measures. Existing: the same axis, starting from where it was.
    const axis = mark ? owns : made;
    const read = (ev) => { const { px, py } = where(ev); return axis === "v" ? px : py; };
    let pos = null, moved = false;
    const mv = (ev) => {
      moved = true; pos = read(ev);
      onPreview(pos == null ? (mark ? { axis, from: mark.at, gone: true } : null) : { axis, pos, from: mark?.at });
    };
    const up = (ev) => {
      window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
      onPreview(null);
      if (!moved) return;
      pos = read(ev);
      if (mark) { if (pos == null) onRemove(axis, mark.at); else if (pos !== mark.at) onMove(axis, mark.at, pos); }
      else if (pos != null) onAdd(axis, pos);
    };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
  };

  const ticks = geom ? rulerTicks(len, geom.scale) : [];
  const at = (p) => geom.origin + p * geom.scale;
  return (
    <div ref={el} className="relative select-none overflow-hidden rounded-sm bg-[#10101c] text-[9px] text-white/60"
      style={x ? { height: SIZE, touchAction: "none", cursor: "s-resize" } : { width: SIZE, touchAction: "none", cursor: "e-resize" }}
      onPointerDown={(e) => begin(e, null)} aria-label={x ? "Top ruler: drag down to make a horizontal guide" : "Left ruler: drag right to make a vertical guide"} role="presentation">
      {geom && (
        <svg width="100%" height="100%" className="absolute inset-0" aria-hidden="true">
          {ticks.map((t) => {
            const p = at(t.pos);
            if (p < -2 || p > geom.span + 2) return null;
            const h = t.major ? SIZE : SIZE * 0.35;
            return x ? (
              <g key={t.pos}>
                <line x1={p} x2={p} y1={SIZE - h} y2={SIZE} stroke="rgba(255,255,255,.35)" strokeWidth="1" />
                {t.label && <text x={p + 2} y={9} fill="currentColor">{t.label}</text>}
              </g>
            ) : (
              <g key={t.pos}>
                <line y1={p} y2={p} x1={SIZE - h} x2={SIZE} stroke="rgba(255,255,255,.35)" strokeWidth="1" />
                {t.label && <text transform={`translate(9 ${p + 2}) rotate(-90)`} textAnchor="end" fill="currentColor">{t.label}</text>}
              </g>
            );
          })}
        </svg>
      )}
      {geom && mine.map((g) => {
        const p = at(g);
        if (p < -4 || p > geom.span + 4) return null;
        return (
          <button key={g} type="button" title={`Guide at ${g}px — drag to move, drag off the canvas to remove`}
            aria-label={`${owns === "v" ? "Vertical" : "Horizontal"} guide at ${g} pixels`}
            className="absolute"
            style={x ? { left: p - 6, top: 0, width: 12, height: SIZE, cursor: "ew-resize", touchAction: "none" } : { top: p - 6, left: 0, height: 12, width: SIZE, cursor: "ns-resize", touchAction: "none" }}
            onPointerDown={(e) => begin(e, { at: g })}>
            <span className="absolute block" style={x ? { left: 3, top: 6, borderLeft: "3px solid transparent", borderRight: "3px solid transparent", borderTop: `7px solid ${GUIDE}` }
              : { top: 3, left: 6, borderTop: "3px solid transparent", borderBottom: "3px solid transparent", borderLeft: `7px solid ${GUIDE}` }} />
          </button>
        );
      })}
    </div>
  );
}

/** The two rulers and the corner, laid out around whatever is given as children (the scrolling canvas). */
export default function ImageRulers({ doc, canvasRef, scrollerRef, zoom, children, onPreview, onAdd, onMove, onRemove }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    const sc = scrollerRef.current, cv = canvasRef.current;
    bump();
    sc?.addEventListener("scroll", bump, { passive: true });
    window.addEventListener("resize", bump);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(bump) : null;
    if (ro && cv) ro.observe(cv);
    if (ro && sc) ro.observe(sc);
    return () => { sc?.removeEventListener("scroll", bump); window.removeEventListener("resize", bump); ro?.disconnect(); };
  }, [zoom, doc.w, doc.h, scrollerRef, canvasRef]);
  const shared = { doc, canvasRef, scrollerRef, tick, onPreview, onAdd, onMove, onRemove };
  return (
    <div className="grid gap-0.5" style={{ gridTemplateColumns: `${SIZE}px minmax(0, 1fr)` }} data-tour="imagez-rulers">
      <div className="rounded-sm bg-[#10101c]" style={{ width: SIZE, height: SIZE }} />
      <Ruler along="x" {...shared} />
      <Ruler along="y" {...shared} />
      {children}
    </div>
  );
}
