// One effect's editor: what it does, its presets, and each of its controls. The Mix window opens it on a strip, and the track's FX
// list opens it on a click, so an effect looks and behaves the same from either place, the way a plugin window does.
import { X } from "lucide-react";
import EqBands from "../components/EqBands.jsx";
import InsertMeter from "./InsertMeter.jsx";
import { EQ_GAIN, PLUGINS, presetParams } from "./plugins.js";

/** A control's value as it reads: its own name where it has one (sync: "1/8"), otherwise the number and its unit. */
const shown = (p, v) => (p.fmt ? p.fmt(v) : `${v}${p.unit ? ` ${p.unit}` : ""}`);

export default function InsertEditor({ insert, onChange, onClose, bands, read }) {
  const spec = PLUGINS[insert.type];
  if (!spec) return null;
  return (
    <div className="mt-1 space-y-1 rounded-xl border border-white/15 bg-black/60 p-2 text-[10px]">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-white">{spec.emoji} {spec.label}</span>
        <button type="button" onClick={onClose} aria-label="Close"><X size={12} /></button>
      </div>
      <p className="text-white/50">{spec.what}</p>
      {read && <InsertMeter insertId={insert.id} type={insert.type} read={read} />}
      {spec.presets && (
        <div className="flex flex-wrap gap-1" role="group" aria-label={`${spec.label} presets`}>
          {spec.presets.map((pr) => (
            <button key={pr.key} type="button"
                    className="rounded border border-white/20 px-1.5 py-0.5 text-white/80 hover:border-mcz-cyan hover:text-mcz-cyan"
                    title={`Set every control to ${pr.label}. A control the preset does not name goes back to its default.`}
                    onClick={() => onChange({ ...insert, params: presetParams(insert.type, pr.key) })}>{pr.label}</button>
          ))}
        </div>
      )}
      {insert.type === "eq" && (
        <EqBands compact bands={insert.bands || []} gainMax={EQ_GAIN} cap={bands?.cap} above={bands?.above} name="EQ"
          onChange={(list) => onChange({ ...insert, bands: list })} />
      )}
      {Object.entries(spec.params).map(([k, p]) => (
        <label key={k} className="block">
          <span className="flex justify-between text-white/70"><span>{p.label}</span><span className="tabular-nums">{shown(p, insert.params[k])}</span></span>
          <input type="range" min={p.min} max={p.max} step={p.step} value={insert.params[k]} className="w-full"
                 onChange={(e) => onChange({ ...insert, params: { ...insert.params, [k]: Number(e.target.value) } })} />
        </label>
      ))}
    </div>
  );
}
