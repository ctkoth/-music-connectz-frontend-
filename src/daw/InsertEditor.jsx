// One effect's editor: what it does, its presets, and each of its controls. The Mix window opens it on a strip, and the track's FX
// list opens it on a click, so an effect looks and behaves the same from either place, the way a plugin window does.
import { X } from "lucide-react";
import EqBands from "../components/EqBands.jsx";
import InsertMeter from "./InsertMeter.jsx";
import { useState } from "react";
import { FORMULA_EXAMPLES, FORMULA_FUNCTIONS, MAX_EXPR, checkFormula } from "./formula.js";
import { MAX_MODS, MOD_RATES, MOD_SHAPES } from "./lfo.js";
import { EQ_GAIN, MAX_CHAIN, MAX_GRID, PLUGINS, cleanPatch, newInsert, presetParams } from "./plugins.js";

// Effects a branch of a split can hold: anything but another split (one level of nesting) and the sidechain ducker (it needs another track).
const BRANCH_TYPES = Object.keys(PLUGINS).filter((k) => k !== "split" && k !== "duck");

function Branch({ name, list, onChange, bands }) {
  const [open, setOpen] = useState(null);
  const full = list.length >= MAX_CHAIN;
  return (
    <div className="rounded-lg border border-white/10 p-1.5" data-tour={`split-${name}`}>
      <p className="font-semibold text-white/80">Chain {name} <span className="font-normal text-white/50">· {list.length} of {MAX_CHAIN} effects</span></p>
      {list.length === 0 && <p className="text-white/50">Empty: the sound passes straight through.</p>}
      <ul className="space-y-1">
        {list.map((c, n) => (
          <li key={c.id}>
            <div className="flex items-center gap-1 text-white/80">
              <input type="checkbox" checked={!!c.on} aria-label={`${PLUGINS[c.type]?.label} on`} onChange={() => onChange(list.map((x, k) => (k === n ? { ...x, on: !x.on } : x)))} />
              <button type="button" className="flex-1 text-left hover:text-mcz-cyan" onClick={() => setOpen(open === c.id ? null : c.id)}>{PLUGINS[c.type]?.emoji} {PLUGINS[c.type]?.label}</button>
              <button type="button" className="rounded border border-white/20 px-1.5 text-white/70 hover:border-mcz-ember hover:text-mcz-ember" aria-label={`Remove ${PLUGINS[c.type]?.label} from chain ${name}`} onClick={() => onChange(list.filter((_, k) => k !== n))}>Remove</button>
            </div>
            {open === c.id && <InsertEditor insert={c} bands={bands} onClose={() => setOpen(null)} onChange={(next) => onChange(list.map((x) => (x.id === c.id ? next : x)))} />}
          </li>
        ))}
      </ul>
      <select className="neon-input mt-1 !w-auto !py-1" data-nomemo="true" aria-label={`Add an effect to chain ${name}`} value="" disabled={full}
              onChange={(e) => { if (e.target.value) onChange([...list, newInsert(e.target.value)]); }}>
        <option value="">{full ? "Chain is full" : "+ Add an effect…"}</option>
        {BRANCH_TYPES.map((k) => <option key={k} value={k}>{PLUGINS[k].label}</option>)}
      </select>
    </div>
  );
}

/** A control's value as it reads: its own name where it has one (sync: "1/8"), otherwise the number and its unit. */
const shown = (p, v) => (p.fmt ? p.fmt(v) : `${v}${p.unit ? ` ${p.unit}` : ""}`);

/** A live LFO on one of the effect's own settings: it moves while the song plays and is the same in the bounce. */
function Modulate({ insert, spec, onChange }) {
  const mods = insert.mods || [];
  const free = Object.keys(spec.params).filter((k) => !mods.some((m) => m.p === k) && !spec.params[k].fmt);
  if (!Object.keys(spec.params).length || (!mods.length && !free.length)) return null;
  const set = (list) => onChange({ ...insert, mods: list });
  return (
    <div className="space-y-1 rounded-lg border border-white/10 p-1.5" data-tour="insert-lfo">
      <p className="font-semibold text-white/80">Move a setting with an LFO <span className="font-normal text-white/50">· free · live · same in the bounce</span></p>
      {mods.map((m) => (
        <div key={m.p} className="flex flex-wrap items-center gap-1 text-white/80">
          <span className="min-w-[4.5rem]">{spec.params[m.p]?.label}</span>
          <select className="neon-input !w-auto !py-0.5" data-nomemo="true" aria-label="Shape" value={m.shape} onChange={(e) => set(mods.map((x) => (x.p === m.p ? { ...x, shape: e.target.value } : x)))}>
            {MOD_SHAPES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
          <select className="neon-input !w-auto !py-0.5" data-nomemo="true" aria-label="Cycle length" value={m.beats} onChange={(e) => set(mods.map((x) => (x.p === m.p ? { ...x, beats: Number(e.target.value) } : x)))}>
            {MOD_RATES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
          <label className="flex items-center gap-1">Depth {m.depth}%
            <input type="range" min="0" max="50" value={m.depth} aria-label={`${spec.params[m.p]?.label} depth`} onChange={(e) => set(mods.map((x) => (x.p === m.p ? { ...x, depth: Number(e.target.value) } : x)))} /></label>
          <button type="button" className="rounded border border-white/20 px-1.5 text-white/70 hover:border-mcz-ember hover:text-mcz-ember" onClick={() => set(mods.filter((x) => x.p !== m.p))}>Remove</button>
        </div>
      ))}
      {mods.length < MAX_MODS && free.length > 0 && (
        <select className="neon-input !w-auto !py-1" data-nomemo="true" aria-label="Add an LFO to a setting" value=""
                onChange={(e) => { if (e.target.value) set([...mods, { p: e.target.value, shape: "sine", beats: 4, depth: 10 }]); }}>
          <option value="">+ Add an LFO to…</option>
          {free.map((k) => <option key={k} value={k}>{spec.params[k].label}</option>)}
        </select>
      )}
      {mods.length > 0 && <p className="text-white/50">It swings either side of the slider by its depth, a share of the setting's range, and never leaves that range. Up to {MAX_MODS} per effect.</p>}
    </div>
  );
}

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
function GridPatch({ insert, bands, onChange }) {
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
            {open === m.id && <InsertEditor insert={m} bands={bands} onClose={() => setOpen(null)} onChange={(next) => save(patch.map((x) => (x.id === m.id ? { ...next, from: x.from, out: x.out } : x)))} />}
          </li>
        ))}
      </ul>
      <select className="neon-input !w-auto !py-1" data-nomemo="true" aria-label="Add an effect to the patch" value="" disabled={patch.length >= MAX_GRID}
              onChange={(e) => { if (e.target.value) save([...patch, { ...newInsert(e.target.value), from: patch.length ? patch[patch.length - 1].id : "in", out: false }]); }}>
        <option value="">{patch.length >= MAX_GRID ? "Patch is full" : "+ Add an effect…"}</option>
        {BRANCH_TYPES.map((k) => <option key={k} value={k}>{PLUGINS[k].label}</option>)}
      </select>
      <p className="text-white/50">A new effect is fed by the one above it; change "fed by" to branch. Several effects can go to the output together. No loops back.</p>
    </div>
  );
}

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
      <Modulate insert={insert} spec={spec} onChange={onChange} />
      {insert.type === "formula" && <FormulaBox insert={insert} onChange={onChange} />}
      {insert.type === "grid" && <GridPatch insert={insert} bands={bands} onChange={onChange} />}
      {insert.type === "split" && (
        <div className="space-y-1">
          {["A", "B"].map((nm, k) => (
            <Branch key={nm} name={nm} bands={bands} list={insert.chains?.[k] || []}
                    onChange={(list) => { const ch = [insert.chains?.[0] || [], insert.chains?.[1] || []]; ch[k] = list; onChange({ ...insert, chains: ch }); }} />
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
