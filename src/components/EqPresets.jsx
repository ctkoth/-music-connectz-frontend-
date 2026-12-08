// The factory EQ presets: a row of named chips. Each says what it does before it is pressed, and what it costs (nothing:
// it replaces the bands on this EQ, and never adds to them). A plan with fewer bands than a preset is told so, not cut.
import { useState } from "react";
import { EQ_PRESETS, presetBands, presetRoom } from "../eqGraph.js";

export default function EqPresets({ bands, onChange, gainMax = 12, cap, name = "EQ" }) {
  const [last, setLast] = useState(null);
  const [refused, setRefused] = useState("");
  function apply(p) {
    const next = presetBands(p, gainMax);
    const room = presetRoom(next.length, bands.length, cap);
    if (!room.ok) {
      setRefused(`${p.label} has ${next.length} bands. Your plan holds ${cap}, so nothing changed.`);
      setLast(null);
      return;
    }
    setRefused("");
    setLast(p);
    onChange(next);
  }
  return (
    <div className="space-y-1.5" data-tour="eq-presets">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`${name} presets`}>
        <span className="text-[10px] uppercase tracking-widest text-white/45">Presets</span>
        {EQ_PRESETS.map((p) => (
          <button key={p.key} type="button" title={p.what} onClick={() => apply(p)}
                  aria-label={`${p.label}: ${p.what}`}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] transition ${last?.key === p.key ? "border-mcz-cyan bg-mcz-cyan/15 text-mcz-cyan" : "border-white/15 text-white/75 hover:border-white/30"}`}>
            {p.label}
          </button>
        ))}
      </div>
      {last && <p className="text-[10px] text-white/60">{last.label}: {last.what} Free. Replaces these bands.</p>}
      {!last && !refused && <p className="text-[10px] text-white/40">A preset replaces the bands below. Free. Hover a name to read what it does.</p>}
      {refused && <p className="text-[10px] text-mcz-gold" role="status">{refused}</p>}
    </div>
  );
}
