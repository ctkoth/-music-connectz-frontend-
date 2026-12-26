// The FX rack: a track's effects as a desktop DAW shows them. Numbered slots from IN to OUT, a power light on each, drag to reorder, tap to open
// the effect beside the chain, one Bypass to compare, and Play in the window so a change is heard as it is made. Adding is a shelf of effects
// with what each does; ready chains and the member's own presets are one tab away. Free, except the effects and blend that are StatZ's.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronUp, Copy, GripVertical, Play, Power, Square, Trash2, X } from "lucide-react";
import { StatzSample as StatzOffer } from "../components/StatzSample.jsx";
import FxChainBrowser from "./FxChainBrowser.jsx";
import InsertEditor from "./InsertEditor.jsx";
import { RackContext } from "./rackContext.js";
import TonePicker from "./TonePresets.jsx";
import { SHELVES, bypassed, moveTo, slotAt, slotWords, toggleBypass } from "./fxRack.js";
import { MAX_INSERTS, PLUGINS, newInsert } from "./plugins.js";
import { chainToInserts, insertsToChain } from "./tonePresets.js";

let copied = null;                       // a chain on its way to another track: { from, chain }

export default function FxRack({ track, tracks, session, daw, bands, tones, statzOk, playing, onPlay, onInserts, onSwitch, onCommitFx, recording, onClose }) {
  const list = track.inserts || [], id = track.id;
  const [tab, setTab] = useState(list.length ? "chain" : "ready");
  const [open, setOpen] = useState(list[0]?.id || null);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const [locked, setLocked] = useState("");
  const [drag, setDrag] = useState(null);          // { id, to }
  const rows = useRef([]);
  const [, redraw] = useState(0);
  const set = (next) => onInserts(id, next);
  const patch = (x) => set(list.map((i) => (i.id === x.id ? x : i)));
  const cur = list.find((i) => i.id === open) || null;
  const off = bypassed(id, list), full = list.length >= MAX_INSERTS;
  useEffect(() => { setOpen((track.inserts || [])[0]?.id || null); setTab((track.inserts || []).length ? "chain" : "ready"); setMsg(""); setLocked(""); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const key = (e) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [onClose]);

  useEffect(() => { rows.current[list.findIndex((i) => i.id === open)]?.scrollIntoView({ block: "nearest" }); }, [open, tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const add = (type) => {
    if (PLUGINS[type].statz && !statzOk) { setLocked(PLUGINS[type].label); return; }
    if (full) { setMsg(`A chain holds ${MAX_INSERTS} effects. Take one off to add another.`); return; }
    const x = newInsert(type); set([...list, x]); setOpen(x.id); setTab("chain"); setLocked(""); setMsg("");
  };
  const grab = (e, ins, from) => {
    e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId);
    const mids = list.map((_, i) => { const r = rows.current[i].getBoundingClientRect(); return r.top + r.height / 2; });
    setDrag({ id: ins.id, from, to: from, mids });
  };
  const slide = (e) => drag && setDrag((d) => (d ? { ...d, to: slotAt(d.mids, e.clientY, d.from) } : d));
  const drop = () => { if (drag) { const next = moveTo(list, drag.id, drag.to); if (next !== list) set(next); setDrag(null); } };
  const shown = drag ? moveTo(list, drag.id, drag.to) : list;

  const amount = (i) => {
    const mix = !!PLUGINS[i.type]?.params?.mix, v = mix ? (i.params?.mix ?? PLUGINS[i.type].params.mix.default) : (i.amount ?? 100);
    return (
      <label className={`mt-2 flex items-center gap-2 text-xs ${statzOk ? "text-white/80" : "text-white/45"}`} title="How much of this effect is heard against the untouched sound">
        How much {Math.round(v)}%{!statzOk && " 🔒 StatZ"}
        <input type="range" min={0} max={100} step={5} className="min-w-0 flex-1" aria-label={`${PLUGINS[i.type]?.label} amount`} disabled={!statzOk} value={v}
               onChange={(e) => patch(mix ? { ...i, params: { ...i.params, mix: Number(e.target.value) } } : { ...i, amount: Number(e.target.value) })} />
      </label>
    );
  };
  const tabBtn = (k, name) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-bold ${tab === k ? "bg-mcz-cyan/20 text-white ring-1 ring-mcz-cyan" : "text-white/70 hover:bg-white/5"}`}>{name}</button>;
  const tool = "flex items-center gap-1 rounded-lg border border-white/20 px-2.5 py-1.5 text-xs font-semibold text-white/85 hover:border-white/50 disabled:opacity-40";
  const find = q.trim().toLowerCase(), fits = (k) => !find || `${PLUGINS[k].label} ${PLUGINS[k].what}`.toLowerCase().includes(find);

  return createPortal(
    <section role="dialog" aria-label={`Effects on ${track.name}`} data-tour="fx-rack"
             className="fixed inset-x-0 bottom-0 z-[78] flex h-[86dvh] flex-col overflow-hidden rounded-t-2xl border-2 border-mcz-cyan/50 bg-[#07060d] text-white shadow-2xl sm:inset-x-auto sm:bottom-6 sm:left-1/2 sm:h-[min(82dvh,44rem)] sm:w-[min(94vw,54rem)] sm:-translate-x-1/2 sm:rounded-2xl">
      <header className="flex flex-wrap items-center gap-1.5 border-b border-white/10 p-2">
        <select className="neon-input min-w-0 flex-1 !py-1.5 text-sm font-bold [color-scheme:dark]" data-nomemo="true" value={id} aria-label="Track" onChange={(e) => onSwitch(e.target.value)}>
          {!tracks.some((t) => t.id === id) && <option value={id}>{track.name}</option>}
          {tracks.map((t) => <option key={t.id} value={t.id}>{t.emoji ? `${t.emoji} ` : ""}{t.name}{t.inserts?.length ? ` · ${t.inserts.length} FX` : ""}</option>)}
        </select>
        <button type="button" className={tool} onClick={onPlay} disabled={recording}>{playing ? <><Square size={12} /> Stop</> : <><Play size={12} /> Play</>}</button>
        <button type="button" aria-pressed={off} disabled={!list.length} onClick={() => { set(toggleBypass(id, list)); redraw((n) => n + 1); }} title="Hear the track without its effects, then with them again"
                className={`${tool} ${off ? "!border-mcz-gold bg-mcz-gold/20 !text-mcz-gold" : ""}`}><Power size={12} /> {off ? "Bypassed" : "Bypass"}</button>
        <button type="button" className="rounded-lg p-1.5 text-white/80 hover:bg-white/10" aria-label="Close the rack" onClick={onClose}><X size={17} /></button>
      </header>
      <div className="flex gap-1 border-b border-white/10 p-1.5" role="tablist" aria-label="FX rack">{[tabBtn("chain", `Chain · ${list.length}`), tabBtn("add", "+ Add effect"), tabBtn("ready", "Ready chains")]}</div>

      {tab === "chain" && (
        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          <div className="max-h-[45%] shrink-0 overflow-y-auto p-2 sm:max-h-none sm:w-[19rem] sm:border-r sm:border-white/10">
            <p className="text-center text-[10px] font-bold tracking-widest text-white/50">IN</p>
            <ol className="space-y-1" aria-label="The chain, in order">
              {shown.map((i, n) => {
                const spec = PLUGINS[i.type], at = list.findIndex((x) => x.id === i.id);
                return (
                  <li key={i.id} ref={(e) => { rows.current[at] = e; }}
                      className={`flex items-center gap-1 rounded-xl border px-1.5 py-1 ${drag?.id === i.id ? "border-mcz-gold bg-mcz-gold/15" : open === i.id ? "border-mcz-cyan bg-mcz-cyan/10" : "border-white/15 bg-white/[0.04]"}`}>
                    <span className="cursor-grab touch-none px-0.5 py-2 text-white/45" aria-hidden="true" title="Drag to change the order" onPointerDown={(e) => grab(e, i, at)} onPointerMove={slide} onPointerUp={drop} onPointerCancel={() => setDrag(null)}><GripVertical size={16} /></span>
                    <button type="button" aria-pressed={i.on !== false} aria-label={`${spec?.label} ${i.on === false ? "off, turn on" : "on, turn off"}`} onClick={() => patch({ ...i, on: i.on === false })}
                            className={`rounded-full border p-1.5 ${i.on === false ? "border-white/20 text-white/35" : "border-emerald-400 bg-emerald-400/20 text-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.5)]"}`}><Power size={13} /></button>
                    <button type="button" className="min-w-0 flex-1 text-left" aria-expanded={open === i.id} onClick={() => setOpen(i.id)}>
                      <span className={`block truncate text-sm font-semibold ${i.on === false ? "text-white/45" : "text-white"}`}>{n + 1}. {spec?.emoji} {spec?.label || i.type}</span>
                      <span className="block truncate text-[11px] text-white/55">{slotWords(i, spec)}</span>
                    </button>
                    {open === i.id && <span className="flex flex-col">
                      <button type="button" className="px-1 text-white/70 disabled:opacity-25" aria-label={`Move ${spec?.label} earlier`} disabled={n === 0} onClick={() => set(moveTo(list, i.id, n - 1))}><ChevronUp size={14} /></button>
                      <button type="button" className="px-1 text-white/70 disabled:opacity-25" aria-label={`Move ${spec?.label} later`} disabled={n === list.length - 1} onClick={() => set(moveTo(list, i.id, n + 1))}><ChevronDown size={14} /></button></span>}
                    <button type="button" className="p-1.5 text-white/55 hover:text-mcz-ember" aria-label={`Remove ${spec?.label}`} onClick={() => { set(list.filter((x) => x.id !== i.id)); if (open === i.id) setOpen(list.find((x) => x.id !== i.id)?.id || null); }}><Trash2 size={14} /></button>
                  </li>
                );
              })}
            </ol>
            {!full && <button type="button" onClick={() => setTab("add")} className="mt-1 w-full rounded-xl border border-dashed border-white/25 py-2 text-xs font-semibold text-white/70 hover:border-mcz-cyan hover:text-white">+ Add effect</button>}
            <p className="mt-1 text-center text-[10px] font-bold tracking-widest text-white/50">OUT</p>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto border-t border-white/10 p-2 sm:border-t-0">
            {cur ? (
              <RackContext.Provider value={{ tracks: session.tracks, buses: session.buses || [], own: id, pro: !!statzOk, movedNow: daw.movedNow }}>
                <div className="fx-open"><InsertEditor key={cur.id} insert={cur} onChange={patch} onClose={() => setOpen(null)} bands={bands} read={daw.readInsert} /></div>
                {!PLUGINS[cur.type]?.params?.mix && amount(cur)}
              </RackContext.Provider>
            ) : <p className="p-4 text-center text-sm text-white/60">{list.length ? "Tap an effect to open it." : "No effects yet. Start from a ready chain, or add one."}</p>}
          </div>
        </div>
      )}

      {tab === "add" && (
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          <input className="neon-input w-full !py-2 text-sm" type="search" placeholder="Search effects: echo, warm, loud…" aria-label="Search effects" value={q} onChange={(e) => setQ(e.target.value)} />
          {locked && <div className="mt-2 space-y-1 text-xs"><p className="text-mcz-gold">🔒 {locked} is a StatZ effect.</p><StatzOffer what={`${locked} (a StatZ effect)`} /></div>}
          {SHELVES.map(([name, keys]) => {
            const here = keys.filter(fits);
            return here.length > 0 && (
              <div key={name} className="mt-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-mcz-cyan">{name}</p>
                <div className="mt-1 grid gap-1.5 sm:grid-cols-2">
                  {here.map((k) => (
                    <button key={k} type="button" onClick={() => add(k)} className="flex items-start gap-2 rounded-xl border border-white/15 bg-white/[0.04] p-2 text-left hover:border-mcz-cyan">
                      <span className="text-xl leading-none" aria-hidden="true">{PLUGINS[k].emoji}</span>
                      <span className="min-w-0"><span className="block text-sm font-semibold">{PLUGINS[k].label}{PLUGINS[k].statz && <span className="ml-1 text-[10px] text-mcz-gold">{statzOk ? "StatZ" : "🔒 StatZ"}</span>}</span>
                        <span className="line-clamp-2 text-[11px] text-white/60">{PLUGINS[k].what}</span></span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
          {(!find || "auto-tune pitch correction voice".includes(find)) && !String(id).startsWith("__") && (
            <button type="button" className="mt-2 flex w-full items-start gap-2 rounded-xl border border-white/15 bg-white/[0.04] p-2 text-left hover:border-mcz-cyan"
                    onClick={() => { if (!statzOk) { setLocked("Auto-Tune"); return; } onClose(); window.dispatchEvent(new CustomEvent("mcz-autotune", { detail: { trackId: id } })); }}>
              <span className="text-xl leading-none" aria-hidden="true">🎤</span><span><span className="block text-sm font-semibold">Auto-Tune <span className="text-[10px] text-mcz-gold">{statzOk ? "StatZ" : "🔒 StatZ"}</span></span><span className="text-[11px] text-white/60">Snaps a voice to the song's key. Opens its own window.</span></span>
            </button>
          )}
        </div>
      )}

      {tab === "ready" && (
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-2 text-sm">
          <p className="text-xs text-white/65">A whole chain in one tap. It takes the place of what's on this track, and Undo brings that back. Press Play and tap a few.</p>
          <FxChainBrowser track={track} onInserts={(t, next) => { onInserts(t, next); setOpen(next[0]?.id || null); }} statzOk={statzOk} tall />
          <div className="border-t border-white/10 pt-2 text-xs"><p className="mb-1 font-semibold text-white/80">Yours</p>
            <TonePicker tones={tones} inserts={list} onApply={set} trackName={track.name} statzOk={statzOk} placeholder="🎛️ Your saved presets…" ariaLabel={`Put a saved preset on ${track.name}`} /></div>
        </div>
      )}

      <footer className="flex flex-wrap items-center gap-1.5 border-t border-white/10 p-2">
        <button type="button" className={tool} disabled={!list.length} onClick={() => { copied = { from: track.name, chain: insertsToChain(list) }; setMsg(`Copied. Pick another track above and press Paste.`); }}><Copy size={12} /> Copy chain</button>
        {copied && <button type="button" className={tool} onClick={() => { const next = chainToInserts(copied.chain); set(next); setOpen(next[0]?.id || null); setTab("chain"); setMsg(`${copied.from}'s chain is on ${track.name}. Undo brings the old one back.`); }}>Paste from {copied.from}</button>}
        {list.length > 0 && <button type="button" className={tool} onClick={() => { set([]); setOpen(null); setMsg("All effects are off this track. Undo brings them back."); }}>Clear</button>}
        {onCommitFx && !String(id).startsWith("__") && list.length > 0 && <button type="button" className={tool} disabled={recording} title="Bakes the effects into a new take so the track plays lighter. The original stays as the take before; Undo restores the effects." onClick={() => { onClose(); onCommitFx(id); }}>🧊 Print to audio</button>}
        {msg && <span role="status" className="basis-full text-xs text-white/75">{msg}</span>}
      </footer>
    </section>, document.body);
}
