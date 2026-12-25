// One effect's editor: what it does, its presets, and each of its controls. The Mix window opens it on a strip, and the track's FX
// list opens it on a click, so an effect looks and behaves the same from either place, the way a plugin window does.
import { X } from "lucide-react";
import EqBands from "../components/EqBands.jsx";
import InsertMeter from "./InsertMeter.jsx";
import { useState } from "react";
import { FORMULA_EXAMPLES, FORMULA_FUNCTIONS, MAX_EXPR, checkFormula } from "./formula.js";
import Modulators, { HearsWhat, Setting } from "./Modulators.jsx";
import SplitEditor, { AddEffect } from "./SplitEditor.jsx";
import { EQ_GAIN, MAX_GRID, PLUGINS, cleanPatch, presetParams, usedParams } from "./plugins.js";

// Effects a Grid patch can hold: anything but another Grid, a split (its chains do that better) and the ducker.
const PATCH_TYPES = Object.keys(PLUGINS).filter((k) => !["grid", "split", "duck"].includes(k));

/** The Formula effect's text box: the member types the curve; the reason a formula is refused shows under it, and the sound passes through until it parses. */
function FormulaBox({ insert, onChange }) {
  const expr = insert.expr ?? FORMULA_EXAMPLES[0].expr, res = checkFormula(expr);
  return (
    <div className="space-y-1 text-[11px]">
      <label className="block text-white/70">Formula: x is the sound, a and b are the sliders above, pi is pi
        <input className="neon-input mt-1 !py-1 font-mono" maxLength={MAX_EXPR} spellCheck={false} value={expr} aria-label="Formula" onChange={(e) => onChange({ ...insert, expr: e.target.value })} /></label>
      {res.ok ? <p className="text-emerald-300" role="status">Formula is valid.</p> : <p className="text-mcz-ember" role="alert">{res.error} The sound passes through untouched until this is fixed.</p>}
      <select className="neon-input !w-auto !py-1" data-nomemo="true" aria-label="Start from an example" value="" onChange={(e) => { const x = FORMULA_EXAMPLES[Number(e.target.value)]; if (x) onChange({ ...insert, expr: x.expr }); }}>
        <option value="">Start from an example…</option>
        {FORMULA_EXAMPLES.map((x, i) => <option key={x.name} value={i}>{x.name}: {x.why}</option>)}
      </select>
      <p className="text-white/50">Maths only: + - * / % ^, brackets, {FORMULA_FUNCTIONS.join(", ")}. It shapes each instant of the sound by itself, so it makes distortion, folding and crushing; it cannot make a delay or a filter. Nothing you type is ever run as code.</p>
    </div>
  );
}

/** The Grid: each module says what feeds it and whether it reaches the output. A module can only take sound from "in" or one above it, so no loops. */
function GridPatch({ insert, bands, read, depth, onChange }) {
  const patch = insert.patch || [];
  const [open, setOpen] = useState(null);
  const save = (list) => onChange({ ...insert, patch: cleanPatch(list) });
  const label = (m, n) => `${n + 1}. ${PLUGINS[m.type]?.label}`;
  return (
    <div className="space-y-1 rounded-lg border border-white/10 p-1.5" data-tour="grid-patch">
      <p className="font-semibold text-white/80">Patch <span className="font-normal text-white/50">· {patch.length} of {MAX_GRID} effects</span></p>
      {patch.length === 0 && <p className="text-white/50">Empty: the sound passes straight through. Add an effect, then choose what feeds it.</p>}
      <ul className="space-y-1">
        {patch.map((m, n) => (
          <li key={m.id} className="rounded border border-white/10 p-1">
            <div className="flex flex-wrap items-center gap-1 text-white/80">
              <input type="checkbox" checked={!!m.on} aria-label={`${label(m, n)} on`} onChange={() => save(patch.map((x) => (x.id === m.id ? { ...x, on: !x.on } : x)))} />
              <button type="button" className="font-semibold hover:text-mcz-cyan" onClick={() => setOpen(open === m.id ? null : m.id)}>{PLUGINS[m.type]?.emoji} {label(m, n)}</button>
              <label className="flex items-center gap-1">fed by
                <select className="neon-input !w-auto !py-0.5" data-nomemo="true" aria-label={`What feeds ${label(m, n)}`} value={m.from}
                        onChange={(e) => save(patch.map((x) => (x.id === m.id ? { ...x, from: e.target.value } : x)))}>
                  <option value="in">Input</option>
                  {patch.slice(0, n).map((o, k) => <option key={o.id} value={o.id}>{label(o, k)}</option>)}
                </select></label>
              <label className="flex items-center gap-1"><input type="checkbox" checked={!!m.out} onChange={() => save(patch.map((x) => (x.id === m.id ? { ...x, out: !x.out } : x)))} /> to output</label>
              <button type="button" className="ml-auto rounded border border-white/20 px-1.5 text-white/70 hover:border-mcz-ember hover:text-mcz-ember" onClick={() => save(patch.filter((x) => x.id !== m.id))}>Remove</button>
            </div>
            {open === m.id && <InsertEditor insert={m} bands={bands} read={read} depth={depth + 1} onClose={() => setOpen(null)} onChange={(next) => save(patch.map((x) => (x.id === m.id ? { ...next, from: x.from, out: x.out } : x)))} />}
          </li>
        ))}
      </ul>
      <AddEffect label="Add an effect to the patch" types={PATCH_TYPES} full={patch.length >= MAX_GRID ? "Patch is full" : ""} onAdd={(ins) => save([...patch, { ...ins, from: patch.length ? patch[patch.length - 1].id : "in", out: false }])} />
      <p className="text-white/50">A new effect is fed by the one above it; change "fed by" to branch. Several effects can go to the output together. No loops back.</p>
    </div>
  );
}

export default function InsertEditor({ insert, onChange, onClose, bands, read, depth = 0 }) {
  const spec = PLUGINS[insert.type];
  if (!spec) return null;
  // A chain's level and pan sit with the chain.
  const names = usedParams(insert).filter((p) => insert.type !== "split" || !/^(level|pan)[A-D]$/.test(p));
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
      {insert.type === "duck" && <HearsWhat label="Turned down by" value={insert.source || ""} onChange={(source) => onChange({ ...insert, source })} still="Until you pick the track that turns this one down, it does nothing." />}
      {insert.type === "formula" && <FormulaBox insert={insert} onChange={onChange} />}
      {insert.type === "grid" && <GridPatch insert={insert} bands={bands} read={read} depth={depth} onChange={onChange} />}
      {insert.type === "split" && <SplitEditor insert={insert} bands={bands} read={read} depth={depth} onChange={onChange} Editor={InsertEditor} />}
      {insert.type === "eq" && (
        <EqBands compact bands={insert.bands || []} gainMax={EQ_GAIN} cap={bands?.cap} above={bands?.above} name="EQ"
          onChange={(list) => onChange({ ...insert, bands: list })} />
      )}
      {names.map((p) => <Setting key={p} insert={insert} p={p} onChange={onChange} />)}
      <Modulators insert={insert} brief={depth > 0} onChange={onChange} />
    </div>
  );
}
