// The modulators on one effect: what each is, what it moves and how far, in words. The model is lfo.js; what they hear is ears.js.
import { useContext, useEffect, useRef } from "react";
import { MAX_MODS, MOD_KINDS, MOD_RATES, MOD_SHAPES, MOD_TIMES, STEP_COUNTS, STEP_RATES, bothWays, cleanMods, listens, modName, modSentence, modTargets, moverKey, newMod, spanOf } from "./lfo.js";
import { PLUGINS, STILL, inWords, movable } from "./plugins.js";
import { RackContext } from "./rackContext.js";

export const MENU = "min-w-0 max-w-[11rem] rounded bg-white/10 px-1 py-0.5 text-[10px] text-white [color-scheme:dark]";
const SMALL = "rounded border border-white/20 px-1.5 py-0.5 text-white/70 hover:border-mcz-cyan hover:text-mcz-cyan";
export const REMOVE = "rounded border border-white/20 px-1.5 text-white/70 hover:border-mcz-ember hover:text-mcz-ember";

export function Pick({ label, value, list, onChange }) {
  return (
    <label className="flex min-w-0 items-center gap-1">{label}
      <select className={MENU} data-nomemo="true" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {list.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
      </select>
    </label>
  );
}

function Slide({ label, value, min, max, step = 1, unit = "", onChange }) {
  return (
    <label className="block">
      <span className="flex justify-between"><span>{label}</span><span className="tabular-nums">{value}{unit}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} className="w-full" onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** The steps, drawn with a finger or the mouse: up is more, down is less, the line in the middle is the slider itself. The arrow keys work on each. */
function StepBars({ steps, onChange }) {
  const box = useRef(null), last = useRef(null);
  const spot = (e) => { const r = box.current.getBoundingClientRect(); return [clamp(Math.floor(((e.clientX - r.left) / r.width) * steps.length), 0, steps.length - 1), clamp(Math.round((1 - (2 * (e.clientY - r.top)) / r.height) * 20) * 5, -100, 100)]; };
  const draw = (e) => {
    const [i, v] = spot(e), [j, w] = last.current || [i, v], out = [...steps];
    for (let k = Math.min(i, j); k <= Math.max(i, j); k++) out[k] = i === j ? v : Math.round((w + ((v - w) * (k - j)) / (i - j)) / 5) * 5;      // a quick stroke misses none
    last.current = [i, v];
    if (out.some((x, k) => x !== steps[k])) onChange(out);
  };
  return (
    <div ref={box} className="relative flex h-16 touch-none select-none gap-px rounded bg-white/5" data-tour="mod-steps"
         onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); last.current = null; draw(e); }}
         onPointerMove={(e) => { if (last.current) draw(e); }} onPointerUp={() => { last.current = null; }} onPointerCancel={() => { last.current = null; }}>
      <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-white/30" aria-hidden="true" />
      {steps.map((v, k) => (
        <span key={k} role="slider" tabIndex={0} aria-label={`Step ${k + 1}`} aria-valuemin={-100} aria-valuemax={100} aria-valuenow={v} className="relative h-full flex-1 focus:outline focus:outline-1 focus:outline-mcz-cyan"
              onKeyDown={(e) => { const by = { ArrowUp: 5, ArrowDown: -5, PageUp: 25, PageDown: -25 }[e.key]; if (!by) return; e.preventDefault(); onChange(steps.map((x, i) => (i === k ? clamp(x + by, -100, 100) : x))); }}>
          <span className={`absolute inset-x-0 rounded-sm ${k % 4 === 0 ? "bg-mcz-cyan" : "bg-mcz-cyan/60"}`} style={v >= 0 ? { bottom: "50%", height: `${Math.max(3, v / 2)}%` } : { top: "50%", height: `${-v / 2}%` }} />
        </span>
      ))}
    </div>
  );
}

/** Which track a modulator (or a ducker) hears. One that is not in this session has to be picked before anything happens. */
export function HearsWhat({ label, value, self, onChange, still }) {
  const { tracks, own } = useContext(RackContext), here = self && tracks.some((t) => t.id === own), known = value ? tracks.some((t) => t.id === value) : here;
  return (
    <>
      <Pick label={label} value={known ? value || "" : "?"} onChange={onChange}
            list={[...(known ? [] : [["?", "Pick a track…"]]), ...(here ? [["", "This track"]] : []), ...tracks.filter((t) => t.id !== own).map((t) => [t.id, t.name])]} />
      {!known && <p className="w-full text-mcz-ember">{still}</p>}
    </>
  );
}

function Mod({ m, mods, insert, settings, change, remove }) {
  const spec = PLUGINS[insert.type].params, kind = m.kind || "lfo", onMod = m.p.startsWith("@"), hz = (p) => spec[p]?.unit === "Hz";
  const targets = modTargets(mods, m, settings), listed = targets.some(([k]) => k === m.p) ? targets : [...targets, [m.p, `${spec[m.p]?.label} (not in use)`]];
  const least = bothWays(m) && !onMod ? 0 : -100, most = bothWays(m) && !onMod ? 50 : 100;
  return (
    <li className="space-y-1 rounded border border-white/10 p-1.5 text-white/80" data-tour="mod">
      <div className="flex items-center justify-between gap-1">
        <span className="font-semibold">{modName(mods, m)}</span>
        <button type="button" className={REMOVE} aria-label={`Remove ${modName(mods, m)}`} onClick={remove}>Remove</button>
      </div>
      <div className="flex flex-wrap gap-x-2 gap-y-1">
        <Pick label="Kind" value={kind} list={MOD_KINDS} onChange={(k) => { const { id: _new, ...fresh } = newMod(k, m.p, { hz: hz(m.p) }); change({ ...fresh, id: m.id, ...(m.src && "src" in fresh ? { src: m.src } : {}) }, true); }} />
        <Pick label="Moves" value={m.p} list={listed} onChange={(p) => { const fresh = newMod(kind, p, { hz: hz(p) }); change({ p, oct: fresh.oct, ...(p.startsWith("@") === onMod ? {} : { depth: fresh.depth }) }); }} />
        {kind === "lfo" && <Pick label="Shape" value={m.shape} list={MOD_SHAPES} onChange={(shape) => change({ shape })} />}
        {kind === "lfo" && <Pick label="Every" value={m.beats} list={MOD_RATES} onChange={(v) => change({ beats: Number(v) })} />}
        {kind === "steps" && <Pick label="Steps" value={m.steps.length} list={[...new Set([...STEP_COUNTS, m.steps.length])].sort((a, b) => a - b).map((n) => [n, n])} onChange={(v) => change({ steps: Array.from({ length: Number(v) }, (_, k) => m.steps[k % m.steps.length]) })} />}
        {kind === "steps" && <Pick label="Each lasts" value={m.beats} list={STEP_RATES} onChange={(v) => change({ beats: Number(v) })} />}
        {kind === "steps" && <label className="flex items-center gap-1"><input type="checkbox" checked={!!m.glide} onChange={() => change({ glide: !m.glide })} /> Slide between them</label>}
        {listens(m) && <HearsWhat label="Listens to" self value={m.src} onChange={(src) => change({ src })} still="Until you pick the track it listens to, it stays still." />}
      </div>
      {kind === "steps" && <StepBars steps={m.steps} onChange={(steps) => change({ steps })} />}
      {listens(m) && (
        <div className="grid grid-cols-2 gap-2">
          <Slide label="Rises in" value={m.rise} min={MOD_TIMES.rise[0]} max={MOD_TIMES.rise[1]} unit=" ms" onChange={(rise) => change({ rise })} />
          <Slide label="Falls in" value={m.fall} min={MOD_TIMES.fall[0]} max={MOD_TIMES.fall[1]} step={10} unit=" ms" onChange={(fall) => change({ fall })} />
        </div>
      )}
      <Slide label="Amount" value={m.depth} min={least} max={most} unit="%" onChange={(depth) => change({ depth })} />
      <p className="text-white/60">{modSentence(m, mods, spec[m.p], insert.params[m.p], (v) => inWords(spec[m.p], v))}</p>
    </li>
  );
}

export default function Modulators({ insert, brief, onChange }) {
  const spec = PLUGINS[insert.type].params, mods = insert.mods || [], names = movable(insert);
  if (!names.length) return null;
  const save = (list) => onChange({ ...insert, mods: cleanMods(list, Object.fromEntries(Object.entries(spec).filter(([p]) => !STILL.has(p)))) });
  const add = (kind) => {
    const free = names.filter((p) => !mods.some((m) => m.p === p)), p = ["freq", "db", "mix"].find((x) => free.includes(x)) || free[0] || names[0];
    save([...mods, newMod(kind, p, { hz: spec[p].unit === "Hz", taken: mods.map((m) => m.id) })]);
  };
  return (
    <div className="space-y-1.5 rounded-lg border border-white/10 p-1.5" data-tour="insert-mods">
      <p className="font-semibold text-white/80">Modulators <span className="font-normal text-white/50">· {mods.length} of {MAX_MODS} · free</span></p>
      {!mods.length && !brief && <p className="text-white/50">Make a setting move by itself: to an LFO, to steps you draw, to how loud a track is, or on every hit. The bounce moves the same way.</p>}
      <ul className="space-y-1.5">
        {mods.map((m) => (
          <Mod key={m.id} m={m} mods={mods} insert={insert} settings={names.map((p) => [p, spec[p].label])}
               change={(patch, whole) => save(mods.map((x) => (x.id === m.id ? (whole ? patch : { ...x, ...patch }) : x)))}
               remove={() => save(mods.filter((x) => x.id !== m.id && x.p !== moverKey(m)))} />
        ))}
      </ul>
      {mods.length < MAX_MODS && (
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Add a modulator">
          {MOD_KINDS.map(([k, n]) => <button key={k} type="button" className={SMALL} onClick={() => add(k)}>+ {n}</button>)}
        </div>
      )}
    </div>
  );
}

/** Under a setting that moves: the stretch its modulators can take it through, and where it is right now. */
export function MovingMark({ insert, p }) {
  const { own, movedNow } = useContext(RackContext), spec = PLUGINS[insert.type].params[p], mark = useRef(null), now = useRef(insert);
  now.current = insert;
  const pct = (v) => ((v - spec.min) / (spec.max - spec.min)) * 100, [lo, hi] = spanOf(insert.mods || [], p, insert.params[p], spec);
  useEffect(() => {
    if (!movedNow) return undefined;
    const id = setInterval(() => { const q = movedNow(now.current, own), el = mark.current; if (!el) return; el.style.opacity = q ? 1 : 0; if (q) el.style.left = `${((q[p] - spec.min) / (spec.max - spec.min)) * 100}%`; }, 50);
    return () => clearInterval(id);
  }, [movedNow, own, p, spec]);
  return (
    <span className="relative mx-2 block h-1 rounded bg-white/10" aria-hidden="true" data-tour="moving">
      <span className="absolute h-1 rounded bg-mcz-cyan/50" style={{ left: `${pct(lo)}%`, width: `${Math.max(1, pct(hi) - pct(lo))}%` }} />
      <span ref={mark} className="absolute -top-0.5 h-2 w-1 -translate-x-1/2 rounded bg-white opacity-0" />
    </span>
  );
}

/** One of an effect's settings: its slider, and where it is right now when something moves it. A double click puts it back. */
export function Setting({ insert, p, label, onChange }) {
  const spec = PLUGINS[insert.type].params[p], set = (v) => onChange({ ...insert, params: { ...insert.params, [p]: v } });
  return (
    <label className="block">
      <span className="flex justify-between gap-1 text-white/70"><span>{label || spec.label}</span><span className="tabular-nums">{inWords(spec, insert.params[p])}</span></span>
      <input type="range" min={spec.min} max={spec.max} step={spec.step} value={insert.params[p]} className="w-full" title="Double-click to put it back" onDoubleClick={() => set(spec.default)} onChange={(e) => set(Number(e.target.value))} />
      {(insert.mods || []).some((m) => m.p === p) && <MovingMark insert={insert} p={p} />}
    </label>
  );
}
