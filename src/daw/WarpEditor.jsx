// Warp markers on the selected clip (Elastic Audio / Flex Time). The strip is the clip, start to end: tap to pin the moment
// under your finger, drag a pin to move that moment, double-tap a pin to remove it. The faint tick is where the moment was
// recorded; the bright one is where it will play. Nothing is rendered until Apply — dragging is free and instant, the stretch
// is made once. The model, the limits and the render are warp.js; this only edits the list.
import { useMemo, useRef, useState } from "react";
import { addMarker, cleanMarkers, isIdentity, moveMarker } from "./warp.js";
import { beatsBetween } from "./tempoMap.js";

export default function WarpEditor({ session, region, busy, proLeft = "", onApply, onWarpToGrid, onUnwarp, strength, setStrength }) {
  const len = region.warp ? region.warp.len : region.out - region.in;
  const saved = useMemo(() => region.warp?.markers || [], [region.warp]);
  const [draft, setDraft] = useState(saved);
  const [last, setLast] = useState(region.id + JSON.stringify(saved));
  const key = region.id + JSON.stringify(saved);
  if (key !== last) { setLast(key); setDraft(saved); }        // another clip, or a warp applied / undone: start from what is saved
  const box = useRef(null);
  const [drag, setDrag] = useState(null);
  const rIn = region.warp ? region.in : 0;                     // where the clip's visible part starts, in warp time
  const start = region.at - rIn;                               // the timeline second warp time 0 sits at
  const pct = (x) => `${(100 * x) / len}%`;
  const xOf = (e) => { const b = box.current.getBoundingClientRect(); return Math.max(0, Math.min(len, ((e.clientX - b.left) / b.width) * len)); };
  const grid = beatsBetween(session, start, start + len, 400).map((b) => ({ x: b.t - start, down: b.down }));
  const changed = JSON.stringify(cleanMarkers(draft, len)) !== JSON.stringify(saved);

  const down = (e) => {
    if (busy) return;
    const i = Number(e.target?.dataset?.marker);
    if (Number.isInteger(i) && e.target.dataset.marker != null) { e.currentTarget.setPointerCapture?.(e.pointerId); setDrag(i); return; }
    const next = addMarker(draft, len, xOf(e));
    if (next !== draft) setDraft(next);
  };
  const move = (e) => { if (drag != null) setDraft((d) => moveMarker(d, len, drag, xOf(e))); };
  const up = () => setDrag(null);

  return (
    <div className="w-full space-y-1 rounded-lg border border-white/10 bg-white/[0.03] p-2" data-tour="daw-warp">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">〰 Warp</span>
        <span className="text-white/55">Tap the strip to pin a moment, drag a pin to move it — the audio either side stretches to meet it, pitch kept (half to double speed). Double-tap a pin to remove it.</span>
      </div>
      <div ref={box} className="relative h-12 cursor-crosshair touch-none select-none rounded bg-black/40" role="application"
           aria-label="Warp markers: tap to add, drag to move, double-tap to remove"
           onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {grid.map((g) => <div key={g.x} className={`pointer-events-none absolute bottom-0 top-0 w-px ${g.down ? "bg-white/30" : "bg-white/10"}`} style={{ left: pct(g.x) }} />)}
        {region.warp && <div className="pointer-events-none absolute bottom-0 top-0 bg-white/5" style={{ left: pct(region.in), width: pct(region.out - region.in) }} />}
        {draft.map((m, i) => (
          <div key={`${m.src}`}>
            <div className="pointer-events-none absolute bottom-0 h-3 w-px bg-amber-200/40" style={{ left: pct(m.src) }} title="Where this moment was recorded" />
            <div data-marker={i} className={`absolute bottom-0 top-0 -ml-1.5 w-3 cursor-ew-resize ${drag === i ? "bg-amber-300/40" : ""}`} style={{ left: pct(m.at) }}
                 onDoubleClick={(e) => { e.stopPropagation(); setDraft((d) => d.filter((_, k) => k !== i)); }}
                 title={`Plays at ${(start + m.at).toFixed(3)} s · recorded ${(m.at - m.src >= 0 ? "+" : "") + Math.round((m.at - m.src) * 1000)} ms from here`}>
              <div data-marker={i} className="mx-auto h-full w-0.5 bg-amber-300" />
            </div>
          </div>
        ))}
        {!draft.length && <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] text-white/40">No pins yet — tap where a hit or a word starts</span>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="re-btn !w-auto px-2" disabled={busy || !changed} onClick={() => onApply(cleanMarkers(draft, len))}>
          Apply warp · {draft.length} pin{draft.length === 1 ? "" : "s"}{proLeft}
        </button>
        {changed && <button type="button" className="rounded px-2 py-1 text-white/60 hover:bg-white/10" onClick={() => setDraft(saved)}>Reset</button>}
        <span className="flex items-center gap-1" title={`Pins every hit in the clip and moves it toward the nearest ${session.grid} grid line — stretching the audio between hits instead of cutting it (that's Conform). Strength keeps some feel.`}>
          <button type="button" className="re-btn !w-auto px-2" disabled={busy} onClick={() => onWarpToGrid(strength)}>🎯 Warp to grid{proLeft}</button>
          <select className="neon-input !w-auto !py-0.5" data-nomemo="true" value={strength} aria-label="Warp strength" onChange={(e) => setStrength(Number(e.target.value))}>
            <option value={1}>100%</option><option value={0.75}>75%</option><option value={0.5}>50%</option><option value={0.25}>25%</option>
          </select>
        </span>
        {region.warp && <button type="button" className="rounded px-2 py-1 text-white/70 hover:bg-white/10" disabled={busy} onClick={onUnwarp}>Unwarp · free</button>}
        <span className="text-white/45">Made once on Apply, on this device; Undo puts it back. {isIdentity(draft) && draft.length ? "These pins haven't moved yet." : ""}</span>
      </div>
    </div>
  );
}
