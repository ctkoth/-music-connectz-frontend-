// A split's chains: how the sound is shared out, and what each chain does with its part. The model is plugins.js.
import { useContext, useState } from "react";
import { MENU, REMOVE, Setting } from "./Modulators.jsx";
import { CHAIN_NAMES, MAX_CHAIN, MAX_DEPTH, PLUGINS, SPLIT_STARTS, SPLIT_WAYS, chainName, newInsert, removeChain, resplit, splitProblem, splitStart } from "./plugins.js";
import { RackContext } from "./rackContext.js";

/** Add an effect inside another one. StatZ's are StatZ's here too; one that is already in keeps playing. */
export function AddEffect({ label, types, full, onAdd }) {
  const { pro } = useContext(RackContext), row = (k) => { const shut = PLUGINS[k].statz && !pro; return <option key={k} value={k} disabled={shut}>{PLUGINS[k].emoji} {PLUGINS[k].label}{shut ? " 🔒" : ""}</option>; };
  return (
    <select className={MENU} data-nomemo="true" aria-label={label} value="" disabled={!!full} onChange={(e) => { if (e.target.value) onAdd(newInsert(e.target.value)); }}>
      <option value="">{full || "+ Add an effect…"}</option>
      <optgroup label="Free">{types.filter((k) => !PLUGINS[k].statz).map(row)}</optgroup>
      <optgroup label={pro ? "StatZ" : "StatZ, or the free sample"}>{types.filter((k) => PLUGINS[k].statz).map(row)}</optgroup>
    </select>
  );
}

const STEP = "rounded bg-white/10 px-1 text-white/70 disabled:opacity-30";
const swap = (list, a, b) => list.map((x, k) => (k === a ? list[b] : k === b ? list[a] : x));

function Chain({ insert, k, depth, bands, read, onChange, Editor }) {
  const { tracks, buses, own } = useContext(RackContext), [open, setOpen] = useState(null);
  const n = insert.chains.length, name = chainName(insert.way || "same", k, n), list = insert.chains[k], strip = insert.strip?.[k] || {}, sends = strip.sends || {};
  const setList = (next) => onChange({ ...insert, chains: insert.chains.map((c, i) => (i === k ? next : c)) });
  const setStrip = (patch) => onChange({ ...insert, strip: CHAIN_NAMES.map((_, i) => (i === k ? { ...strip, ...patch } : insert.strip?.[i] || {})) });
  const types = Object.keys(PLUGINS).filter((t) => t !== "split" || depth + 1 < MAX_DEPTH), canSend = buses.filter((b) => !b.stack).length > 0 && tracks.some((t) => t.id === own);
  const light = (on, tint) => `rounded px-1.5 py-0.5 font-bold ${on ? tint : "bg-white/10 text-white/60"}`;
  return (
    <div className="space-y-1 rounded-lg border border-white/10 p-1.5" data-tour={`split-${CHAIN_NAMES[k]}`}>
      <div className="flex items-center gap-1">
        <span className="min-w-0 flex-1 truncate font-semibold text-white/80">{name}</span>
        <button type="button" aria-pressed={!!strip.solo} aria-label={`Solo ${name}`} className={light(strip.solo, "bg-yellow-400 text-black")} onClick={() => setStrip({ solo: !strip.solo })}>S</button>
        <button type="button" aria-pressed={!!strip.mute} aria-label={`Mute ${name}`} className={light(strip.mute, "bg-sky-500 text-black")} onClick={() => setStrip({ mute: !strip.mute })}>M</button>
        {n > SPLIT_WAYS[insert.way || "same"].chains[0] && <button type="button" className={REMOVE} aria-label={`Remove ${name}`} title={list.length ? "Takes this chain and its effects out. Undo brings them back." : "Takes this chain out"} onClick={() => onChange(removeChain(insert, k))}>Remove</button>}
      </div>
      <ul className="space-y-1">
        {list.map((c, i) => (
          <li key={c.id}>
            <div className="flex items-center gap-1 text-white/80">
              <input type="checkbox" checked={!!c.on} aria-label={`${PLUGINS[c.type].label} on`} onChange={() => setList(list.map((x, j) => (j === i ? { ...x, on: !x.on } : x)))} />
              <button type="button" className="min-w-0 flex-1 truncate text-left hover:text-mcz-cyan" aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? null : c.id)}>{PLUGINS[c.type].emoji} {PLUGINS[c.type].label}</button>
              <button type="button" className={STEP} disabled={!i} aria-label={`Move ${PLUGINS[c.type].label} up in ${name}`} onClick={() => setList(swap(list, i, i - 1))}>↑</button>
              <button type="button" className={STEP} disabled={i >= list.length - 1} aria-label={`Move ${PLUGINS[c.type].label} down in ${name}`} onClick={() => setList(swap(list, i, i + 1))}>↓</button>
              <button type="button" className={REMOVE} aria-label={`Remove ${PLUGINS[c.type].label} from ${name}`} onClick={() => setList(list.filter((_, j) => j !== i))}>✕</button>
            </div>
            {open === c.id && <Editor insert={c} bands={bands} read={read} depth={depth + (insert.type === "split" ? 1 : 0)} onClose={() => setOpen(null)} onChange={(next) => setList(list.map((x) => (x.id === c.id ? next : x)))} />}
          </li>
        ))}
      </ul>
      {!list.length && <p className="text-white/50">Empty: its part passes straight through.</p>}
      <AddEffect label={`Add an effect to ${name}`} types={types} full={list.length >= MAX_CHAIN ? `${MAX_CHAIN} effects is the most a chain holds` : ""} onAdd={(ins) => { setList([...list, ins]); setOpen(ins.id); }} />
      <div className="grid grid-cols-2 gap-2">
        <Setting insert={insert} p={`level${CHAIN_NAMES[k]}`} label="Volume" onChange={onChange} />
        <Setting insert={insert} p={`pan${CHAIN_NAMES[k]}`} label="Pan" onChange={onChange} />
      </div>
      {canSend && (
        <details className="text-white/70">
          <summary className="cursor-pointer">Send to a shared effect{Object.keys(sends).length ? ` · ${Object.keys(sends).length} on` : ""}</summary>
          {buses.filter((b) => !b.stack).map((b) => (
            <label key={b.id} className="block"><span className="flex justify-between"><span>{b.name}</span><span className="tabular-nums">{sends[b.id] || 0}%</span></span>
              <input type="range" min={0} max={100} value={sends[b.id] || 0} className="w-full" onChange={(e) => setStrip({ sends: { ...sends, [b.id]: Number(e.target.value) } })} /></label>
          ))}
        </details>
      )}
    </div>
  );
}

export default function SplitEditor({ insert, depth, bands, read, onChange, Editor }) {
  const way = insert.way || "same", n = insert.chains.length, blank = insert.chains.every((c) => !c.length), [why, setWhy] = useState("");
  return (
    <div className="space-y-1.5" data-tour="split">
      <div className="flex flex-wrap gap-1" role="group" aria-label="How the sound is split">
        {Object.entries(SPLIT_WAYS).map(([k, w]) => (
          <button key={k} type="button" aria-pressed={way === k} className={`rounded px-1.5 py-0.5 ${way === k ? "bg-mcz-cyan text-black" : "bg-white/10 text-white/70"}`}
                  onClick={() => { const no = splitProblem(insert, k); setWhy(no); if (!no) onChange(resplit(insert, k)); }}>{w.label}</button>
        ))}
      </div>
      {why ? <p className="text-mcz-ember" role="alert">{why}</p> : <p className="text-white/50">{SPLIT_WAYS[way].why}</p>}
      {blank && (
        <select className={MENU} data-nomemo="true" aria-label="Start from a ready-made split" value="" onChange={(e) => { if (e.target.value) { setWhy(""); onChange(splitStart(insert, Number(e.target.value))); } }}>
          <option value="">Start from…</option>
          {SPLIT_STARTS.map((x, i) => <option key={x.name} value={i}>{x.name}: {x.why}</option>)}
        </select>
      )}
      {insert.chains.map((_, k) => <Chain key={k} insert={insert} k={k} depth={depth} bands={bands} read={read} onChange={(next) => { setWhy(""); onChange(next); }} Editor={Editor} />)}
      {n < SPLIT_WAYS[way].chains[1] && <button type="button" className="rounded border border-white/20 px-1.5 py-0.5 text-white/70 hover:border-mcz-cyan hover:text-mcz-cyan" onClick={() => onChange({ ...insert, chains: [...insert.chains, []] })}>+ Add a chain ({n} of {SPLIT_WAYS[way].chains[1]})</button>}
    </div>
  );
}
