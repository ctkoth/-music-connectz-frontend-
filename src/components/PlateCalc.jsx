// Which plates go on each side of the bar for a weight (liftMath.platesFor). On the device, free, nothing saved.
import { useState } from "react";
import { BARS, PLATES, platesFor } from "../liftMath.js";

export default function PlateCalc({ unit = "kg", start = null }) {
  const u = unit === "lb" ? "lb" : "kg";
  const [want, setWant] = useState(start != null && start !== "" ? String(start) : "");
  const [bar, setBar] = useState(BARS[u][0].w);
  const r = platesFor(want, bar, PLATES[u]);
  return (
    <details className="rounded bg-white/5 p-2 text-xs" data-tour="bodiez-plates">
      <summary className="cursor-pointer text-white/70">🏋️ Plate calculator</summary>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1 text-white/70">Weight
          <input type="number" min={0} step={u === "kg" ? 1.25 : 2.5} value={want} onChange={(e) => setWant(e.target.value)}
                 className="neon-input !w-20 !py-0.5" aria-label={`Total weight in ${u}`} /> {u}
        </label>
        <select className="neon-input !w-auto !py-0.5" data-nomemo="true" value={bar} aria-label="Bar" onChange={(e) => setBar(Number(e.target.value))}>
          {BARS[u].map((b) => <option key={b.w} value={b.w}>{b.label}</option>)}
        </select>
      </div>
      {Number(want) > 0 && (
        <p className="mt-1 text-white/85">
          {r.under ? `That's lighter than the bar (${bar} ${u}).`
            : r.perSide.length ? <>Each side: {r.perSide.map((p) => <span key={p.w} className="mr-1 inline-block rounded bg-black/40 px-1.5 py-0.5 font-semibold">{p.n} × {p.w}</span>)}</>
              : "Just the bar."}
          {!r.under && r.short > 0 && <span className="block text-amber-200">Standard plates make {r.loaded} {u}, {r.short} {u} under that.</span>}
        </p>
      )}
      <p className="mt-1 text-[11px] text-white/45">Plates: {PLATES[u].join(", ")} {u}. Free; nothing is saved.</p>
    </details>
  );
}
