// The Edit window: track headers on the left, the timeline on the right, the ruler on top.
//
// It draws the session and turns pointer drags into the session's own edits (session.js) — it
// decides nothing about where a region may go; grid, slip and shuffle are the model's.
//   * drag a region's body  → move it (to another track too, by dragging over that lane)
//   * drag near either edge → trim that edge
//   * tap the ruler or an empty lane → put the playhead there
import { Fragment, memo, useEffect, useRef, useState } from "react";
import { Circle, Copy, Plus, Trash2 } from "lucide-react";
import { GROUPS, REC_MODES, endOf, lenOf, regionsOf, rulerTicks } from "./session.js";
import { hiddenSpans, stackOrder } from "./overlap.js";
import { tempoMarks } from "./tempoMap.js";
import { PARAMS, automatable, laneOf, parseFx, specOf } from "./automation.js";
import { StatzSample } from "../components/StatzSample.jsx";
import AutoLane from "./AutoLane.jsx";
import { KeyChip } from "../components/KeyBadge.jsx";
import InsertEditor from "./InsertEditor.jsx";
import { RackContext } from "./rackContext.js";
import { isNotes, secOfBeat, windowOf } from "./noteClip.js";
import TrackPitch from "./TrackPitch.jsx";
import { moveItem, stepItem } from "./reorder.js";
import { StatzSample as StatzOffer, useStatzTrial } from "../components/StatzSample.jsx";
import TonePicker, { useTonePresets } from "./TonePresets.jsx";
import FxChainBrowser from "./FxChainBrowser.jsx";
import { ColorPick, EmojiPick } from "./Looks.jsx";
import { MarkerHeader, MarkerStrip } from "./Markers.jsx";
import { ArrangerHeader, ArrangerStrip } from "./ArrangerStrip.jsx";
import { compIndex, compSpans } from "./comp.js";
import { DRAG_MIME, decode, hasFiles, isOurs, mediaFiles } from "./dragPayload.js";
import { cloneTitle, trackSize } from "./view.js";
import Popover from "./Popover.jsx";
import { PLUGINS, newInsert } from "./plugins.js";
import { levelAdvice, meterPos } from "./audioIO.js";

const LEVEL_TONE = { clip: "bg-red-500", hot: "bg-amber-400", good: "bg-emerald-400", low: "bg-sky-400", silent: "bg-white/30" };

const HEADER_W = 190;
const EDGE_PX = 10;

/** One region's waveform, drawn from the engine's peaks for the window of the source it plays. */
/** The notes of a clip made from notes, drawn over its sound, so it can be told from a recording. */
const NoteMarks = memo(function NoteMarks({ r, zoom, height }) {
  const pitches = r.midi.notes.map((n) => n[0]), lo = Math.min(...pitches), span = Math.max(11, Math.max(...pitches) - lo);
  return (
    <svg className="pointer-events-none absolute left-0 top-4 w-full" height={height} aria-hidden="true" data-tour="note-marks">
      {r.midi.notes.slice(0, 600).map((n, i) => { const a = secOfBeat(r.midi, n[1]) - r.in, z = secOfBeat(r.midi, n[1] + n[2]) - r.in; return z < 0 || a > r.out - r.in ? null : <rect key={i} x={a * zoom} width={Math.max(2, (z - a) * zoom - 1)} y={3 + (1 - (n[0] - lo) / span) * (height - 9)} height={3} rx={1} fill="#fff" opacity={0.85} />; })}
    </svg>
  );
});

const Wave = memo(function Wave({ peaks, sourceDur, inSec, outSec, width, color, height, gain = 1 }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const w = Math.max(1, Math.min(16000, Math.round(width)));
    const h = height;
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    g.clearRect(0, 0, w, h);
    if (!peaks || !sourceDur) return;
    const n = peaks.length / 2;
    g.fillStyle = color;
    for (let x = 0; x < w; x++) {
      const t = inSec + ((outSec - inSec) * x) / w;
      const b = Math.min(n - 1, Math.max(0, Math.floor((t / sourceDur) * n)));
      // The clip's own level scales the picture, so Normalize (or a lower gain) shows: past full height it is drawn clipped.
      const lo = Math.max(-1, Math.min(1, peaks[b * 2] * gain)); const hi = Math.max(-1, Math.min(1, peaks[b * 2 + 1] * gain));
      const y1 = h / 2 - hi * (h / 2);
      const y2 = h / 2 - lo * (h / 2);
      g.fillRect(x, y1, 1, Math.max(1, y2 - y1));
    }
  }, [peaks, sourceDur, inSec, outSec, width, color, height, gain]);
  return <canvas ref={ref} className="pointer-events-none block w-full" style={{ height }} />;
});

// Two rows: bars and beats on top, the clock (m:ss) under it. Sticky, so it stays in view while the tracks scroll.
export const LOOP_H = 16;
export const COMP_ROW = 40;
export const RULER_H = 44 + LOOP_H;
const BEATS_KEY = "mcz_daw_beats_row";
function useBeatsRow() {
  const [on, setOn] = useState(() => { try { return localStorage.getItem(BEATS_KEY) !== "0"; } catch { return true; } });
  const set = (v) => { setOn(v); try { localStorage.setItem(BEATS_KEY, v ? "1" : "0"); } catch { /* not remembered */ } };
  return [on, set];
}
// The loop lane: drag on empty space to draw the region, drag its edges or body to adjust, double-click to clear.
function LoopLane({ session, zoom, width, onLoop, onToggleLoop, punchArmed }) {
  const [drag, setDrag] = useState(null);           // { mode: "new"|"start"|"end"|"move", a, b, from, orig }
  const lp = session.loop;
  const at = (e) => Math.max(0, (e.clientX - e.currentTarget.getBoundingClientRect().left) / zoom);
  const view = drag && drag.b != null ? { start: Math.min(drag.a, drag.b), end: Math.max(drag.a, drag.b), on: lp?.on !== false } : lp;
  const down = (mode) => (e) => {
    if (!onLoop) return;
    e.stopPropagation();
    const lane = e.currentTarget.closest("[data-looplane]");
    const t = (e.clientX - lane.getBoundingClientRect().left) / zoom;
    lane.setPointerCapture?.(e.pointerId);
    if (mode === "new") setDrag({ mode, a: t, b: null });
    else if (mode === "start") setDrag({ mode, a: lp.end, b: lp.start });
    else if (mode === "end") setDrag({ mode, a: lp.start, b: lp.end });
    else setDrag({ mode, a: lp.start, b: lp.end, from: t, orig: lp });
  };
  const move = (e) => {
    if (!drag) return;
    const t = at(e);
    if (drag.mode === "move") { const d = Math.max(-drag.orig.start, t - drag.from); setDrag({ ...drag, a: drag.orig.start + d, b: drag.orig.end + d }); }
    else setDrag({ ...drag, b: t });
  };
  const up = () => {
    if (!drag) return;
    if (drag.b != null && Math.abs(drag.b - drag.a) * zoom >= 4) onLoop(Math.min(drag.a, drag.b), Math.max(drag.a, drag.b));
    setDrag(null);
  };
  return (
    <div data-looplane className="relative border-b border-white/10 bg-white/[0.03]" style={{ width, height: LOOP_H }} onPointerDown={down("new")} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)}
         onDoubleClick={() => onLoop && onLoop(null)} title="Drag to set a loop region. Drag its edges to adjust, double-click to clear.">
      {view && (
        <div className={`absolute inset-y-0 ${punchArmed ? "bg-red-500/40 border-red-400" : view.on ? "bg-emerald-400/35 border-emerald-300" : "bg-white/10 border-white/30"} border-x`} style={{ left: view.start * zoom, width: Math.max(2, (view.end - view.start) * zoom) }}>
          <span className="absolute inset-y-0 left-0 w-1.5 cursor-ew-resize" onPointerDown={down("start")} />
          <span className="absolute inset-y-0 right-0 w-1.5 cursor-ew-resize" onPointerDown={down("end")} />
          <span className="absolute inset-y-0 left-1.5 right-1.5 cursor-grab text-[9px] leading-[14px] text-white/80" onPointerDown={down("move")}
                onClick={(e) => { e.stopPropagation(); }}>{punchArmed ? "🔴 punch" : view.on ? "🔁 loop" : "loop off"}</span>
        </div>
      )}
    </div>
  );
}

function Ruler({ session, zoom, width, onSeek, showBeats = true, onLoop, onToggleLoop, punchArmed }) {
  const { bars, beats, clock } = rulerTicks(session, zoom, width);
  return (
    <div className="sticky top-0 z-30 cursor-pointer border-b border-white/10 bg-[#0b0b14] text-[10px] text-white/55" data-tour="daw-ruler"
         style={{ width, height: RULER_H }} title="Bars and beats on top, minutes and seconds below — tap to move the playhead"
         onPointerDown={(e) => onSeek((e.clientX - e.currentTarget.getBoundingClientRect().left) / zoom)}>
      <LoopLane session={session} zoom={zoom} width={width} onLoop={onLoop} onToggleLoop={onToggleLoop} punchArmed={punchArmed} />
      <div className="relative h-[22px] border-b border-white/10">
        {showBeats && beats.map((m) => (
          <span key={`b${m.t}`} className="absolute bottom-0 h-2 border-l border-white/15 pl-0.5 text-[8px] leading-none text-white/35" style={{ left: m.t * zoom }}>
            {m.label && <span className="relative -top-2.5">{m.label}</span>}
          </span>
        ))}
        {bars.map((m) => (
          <span key={`B${m.t}`} className="absolute top-0 h-full border-l border-white/40 pl-1 font-semibold text-white/75" style={{ left: m.t * zoom }}>{m.label}</span>
        ))}
        {/* Tempo and meter changes (tempoMap.js), labelled where they start: ♩140 for a step, ↗140 for a glide into it. */}
        {tempoMarks(session).map((m) => (
          <span key={`T${m.bar}`} className="pointer-events-none absolute top-0 z-10 translate-x-1 rounded bg-amber-400/20 px-1 font-mono text-[9px] leading-[14px] text-amber-200"
                style={{ left: m.t * zoom }} title={`From bar ${m.bar}: ${m.bpm} BPM, ${m.meter}/4${m.ramp ? " (glides in)" : ""}`}>{m.label}</span>
        ))}
      </div>
      <div className="relative h-[21px]">
        {clock.map((m) => (
          <span key={`c${m.t}`} className="absolute top-0 h-full border-l border-white/25 pl-1 font-mono tabular-nums text-mcz-cyan/80" style={{ left: m.t * zoom }}>{m.label}</span>
        ))}
      </div>
    </div>
  );
}

export function Playhead({ position, zoom, height }) {
  return <div className="pointer-events-none absolute top-0 z-20 w-px bg-mcz-ember" style={{ left: position * zoom, height }} />;
}

export default function EditWindow({
  session, daw, zoom, onZoom, trackSizeKey = "normal", punchArmed = false, onComp = null, onStartComp = null, onClearComp = null, arranger = null, onDropItem = null, onDropFiles = null, savedToneIds = [], onLoop, onToggleLoop, selected, onSelect, onSeek, playhead, onCommit, onDraft,
  onTrack, onArm, onPlaylist, onAddTrack, onRemoveTrack, recording, devices = [], onInput, keyRange = 12, fine = 0.3, onTranspose, onFreeze, onUnfreeze, onCommitTrack, freezeMb, freezeLeft = "", pitchLeft = "",
  onAuto, autoAllowed = false, trackLabel = "", picked = [], onPick, onMeasure, onCloneTrack, cloneWhy, onSplitAt = null, onClipPatch = null, onNormalizeClip = null, onTransposeClip = null, multi = [], onMulti = null, onDeleteMany = null, onMoveMany = null, onNormalizeMany = null, onTransposeMany = null, onMergeMany = null, mergeLeft = "", onSplitHead = null, onEditNotes = null,
  razorMode = false, razor = null, onRazor = null, onAddMarker, onMarker, onRemoveMarker, onInserts, onMaster, onCommitFx, onAddBus, onAddStack, onRemoveBus, onBusLevel, onBusOrder, onOpenMix, onJump, monitorTrack, monitorLat, onMonitor, levels, onAudioSettings, atTrackCap = false, onUpgrade, bands, onClipSound = null, noteSounds = [],
}) {
  const tones = useTonePresets();
  const { s: trial } = useStatzTrial();
  const statzOk = !!(trial?.is_statz || trial?.active);
  const [looks, setLooks] = useState(null);      // the track whose name / emoji / colour panel is open
  const [fx, setFx] = useState(null);            // the track whose FX panel is open
  const [fxMsg, setFxMsg] = useState("");
  // Which lane each track shows: its clips, or its volume / pan automation drawn over them.
  const [views, setViews] = useState({});
  const [beatsRow, setBeatsRow] = useBeatsRow();
  const size = trackSize(trackSizeKey);
  const dense = !size.full;
  // The FX list: a click on an effect opens its editor under the list, the way a plugin window opens. A handle dragged onto another
  // row (or the ↑ ↓ buttons, for touch and keyboard) puts the chain, or the buses, in order.
  const [editFx, setEditFx] = useState(null);     // { owner, id } of the effect whose editor is open
  const [reDrag, setReDrag] = useState(null);     // { group, id } while a handle is being dragged
  const [reDrop, setReDrop] = useState(null);     // { group, id, after } the row a drop would land beside
  const dropAfter = (e) => { const r = e.currentTarget.getBoundingClientRect(); return e.clientY > r.top + r.height / 2; };
  const handleProps = (group, id) => ({
    draggable: true,
    onDragStart: (e) => { setReDrag({ group, id }); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", id); },
    onDragEnd: () => { setReDrag(null); setReDrop(null); },
  });
  const rowProps = (group, list, commit, id) => ({
    onDragOver: (e) => {
      if (reDrag?.group !== group) return;
      e.preventDefault(); e.dataTransfer.dropEffect = "move";
      const after = dropAfter(e);
      if (reDrop?.id !== id || reDrop.after !== after) setReDrop({ group, id, after });
    },
    onDragLeave: () => setReDrop((d) => (d?.id === id ? null : d)),
    onDrop: (e) => {
      e.preventDefault();
      const from = reDrag, after = dropAfter(e);
      setReDrag(null); setReDrop(null);
      if (!from || from.group !== group || from.id === id) return;
      const next = moveItem(list, list.findIndex((x) => x.id === from.id), list.findIndex((x) => x.id === id), after);
      if (next !== list) commit(next);
    },
    style: reDrop?.id === id && reDrop.group === group ? { boxShadow: reDrop.after ? "inset 0 -2px 0 #22d3ee" : "inset 0 2px 0 #22d3ee" } : undefined,
  });
  const LANE_H = size.h;
  const BUS_H = 30;
  const MASTER_H = 64 + BUS_H * (session.buses || []).length + ((session.buses || []).length < 4 && onAddBus ? 0 : 0);     // the master track's rows (master + one per send bus), drawn above the tracks on both sides

  // The FX button, its panel (effects, amounts, chains, presets) for a track or for the master bus.
  const fxControls = (t) => onInserts && (
              <div className="relative flex items-start gap-1 text-[10px]">
                {t.armed && onMonitor && (
                  <button type="button" aria-pressed={monitorTrack === t.id} onClick={() => onMonitor(t.id)}
                          title={monitorTrack === t.id ? `Hearing ${t.name}'s input${monitorLat ? ` (about ${monitorLat} ms of delay)` : ""}. Click to stop.` : "Hear this track's input while you record (use headphones)"}
                          aria-label={`Monitor ${t.name}`}
                          className={`rounded px-1.5 py-0.5 font-bold ${monitorTrack === t.id ? "bg-emerald-500 text-black" : "bg-red-600 text-white ring-1 ring-white/40"}`}>🎧</button>
                )}
                <button type="button" data-popover-anchor aria-expanded={fx?.id === t.id} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setFx(fx?.id === t.id ? null : { id: t.id, rect: r }); }} title="Add effects or pick a preset chain"
                        className={`rounded px-1.5 py-0.5 font-bold ${(t.inserts || []).length ? "bg-mcz-cyan/25 text-white" : "bg-white/10 text-white/60"}`}>
                  FX{(t.inserts || []).length ? ` ${(t.inserts || []).length}` : ""}
                </button>
                {!dense && <div className="min-w-0 flex-1"><TonePicker compact tones={tones} inserts={t.inserts || []} onApply={(list) => onInserts(t.id, list)} trackName={t.name} statzOk={statzOk} /></div>}
                {fx?.id === t.id && (
                  <Popover rect={fx.rect} onClose={() => setFx(null)} label={`${t.name} effects`} width={editFx?.owner === t.id ? 348 : 288}>
                    <p className="font-semibold text-white/80">{t.emoji} {t.name} effects</p>
                    {(t.inserts || []).length === 0 && <p className="text-white/60">No effects yet. Pick a preset chain below, or add one effect at a time.</p>}
                    <ul className="space-y-1">
                      {(t.inserts || []).map((i, n) => (
                        <Fragment key={i.id || n}>
                        <li {...rowProps(`fx:${t.id}`, t.inserts || [], (next) => onInserts(t.id, next), i.id)} className="flex items-center gap-1 text-white/80">
                          <input type="checkbox" checked={!!i.on} aria-label={`${PLUGINS[i.type]?.label} on`} onChange={() => onInserts(t.id, t.inserts.map((x, k) => (k === n ? { ...x, on: !x.on } : x)))} />
                          <span {...handleProps(`fx:${t.id}`, i.id)} className="cursor-grab px-0.5 text-white/40" title="Drag to change the order of the chain" aria-hidden="true">⋮⋮</span>
                          <button type="button" className="min-w-0 flex-1 truncate text-left hover:text-mcz-cyan" aria-expanded={editFx?.owner === t.id && editFx?.id === i.id}
                                  title="Open this effect: its controls and presets" onClick={() => setEditFx(editFx?.owner === t.id && editFx?.id === i.id ? null : { owner: t.id, id: i.id })}>
                            {PLUGINS[i.type]?.emoji} {PLUGINS[i.type]?.label || i.type}
                          </button>
                          {i.type === "duck" && (
                            <select className="max-w-[7rem] rounded bg-white/10 px-1 text-[10px] text-white [color-scheme:dark]" data-nomemo="true" aria-label={`${t.name} ducker is triggered by`}
                                    title="The track whose level turns this one down" value={i.source || ""}
                                    onChange={(e) => onInserts(t.id, t.inserts.map((x, k) => (k === n ? { ...x, source: e.target.value } : x)))}>
                              <option value="">Triggered by…</option>
                              {session.tracks.filter((x) => x.id !== t.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                            </select>
                          )}
                          {(() => {
                            const hasMix = !!PLUGINS[i.type]?.params?.mix;
                            const val = hasMix ? (i.params?.mix ?? PLUGINS[i.type].params.mix.default) : (i.amount ?? 100);
                            const set = (v) => onInserts(t.id, t.inserts.map((x, k) => (k !== n ? x : hasMix ? { ...x, params: { ...x.params, mix: v } } : { ...x, amount: v })));
                            return (
                              <label className={`flex items-center gap-1 text-[10px] ${statzOk ? "text-white/70" : "text-white/35"}`}
                                     title={statzOk ? "How much of this effect you hear against the untouched sound: 50% is half as present" : "StatZ: set how much of any effect is heard (50% = half as present)"}>
                                {Math.round(val)}%{!statzOk && " 🔒"}
                                <input type="range" min={0} max={100} step={5} className="w-16" aria-label={`${PLUGINS[i.type]?.label} amount`} disabled={!statzOk} value={val} onChange={(e) => set(Number(e.target.value))} />
                              </label>
                            );
                          })()}
                          <button type="button" className="rounded bg-white/10 px-1 text-white/70 disabled:opacity-30" aria-label={`Move ${PLUGINS[i.type]?.label} up in the chain`} disabled={n === 0} onClick={() => onInserts(t.id, stepItem(t.inserts || [], n, -1))}>↑</button>
                          <button type="button" className="rounded bg-white/10 px-1 text-white/70 disabled:opacity-30" aria-label={`Move ${PLUGINS[i.type]?.label} down in the chain`} disabled={n >= (t.inserts || []).length - 1} onClick={() => onInserts(t.id, stepItem(t.inserts || [], n, 1))}>↓</button>
                          <button type="button" className="rounded border border-white/20 px-1.5 text-[10px] text-white/70 hover:border-mcz-ember hover:text-mcz-ember" aria-label={`Remove ${PLUGINS[i.type]?.label}`} onClick={() => onInserts(t.id, t.inserts.filter((_, k) => k !== n))}>Remove</button>
                        </li>
                        {editFx?.owner === t.id && editFx?.id === i.id && (
                          <li className="list-none">
                            <RackContext.Provider value={{ tracks: session.tracks, buses: session.buses || [], own: t.id, pro: !!statzOk, movedNow: daw.movedNow }}>
                              <InsertEditor insert={i} onChange={(next) => onInserts(t.id, (t.inserts || []).map((x) => (x.id === i.id ? next : x)))} onClose={() => setEditFx(null)} bands={bands} read={daw.readInsert} />
                            </RackContext.Provider>
                          </li>
                        )}
                        </Fragment>
                      ))}
                    </ul>
                    {(t.inserts || []).length > 1 && (
                      <button type="button" className="re-btn !w-auto px-2 py-0.5 text-[10px]" onClick={() => onInserts(t.id, [])}>Remove all effects (Undo brings them back)</button>
                    )}
                    <label className="block text-white/60">Add an effect
                      <select className="mt-0.5 w-full rounded bg-white/10 px-1 py-0.5 text-white/80 [color-scheme:dark]" data-nomemo="true" value="" aria-label="Add an effect"
                              onChange={(e) => {
                                const type = e.target.value; if (!type) return;
                                if (type === "__autotune") {
                                  if (!statzOk) { setFxMsg("Auto-Tune"); return; }
                                  setFxMsg(""); setFx(null); window.dispatchEvent(new CustomEvent("mcz-autotune", { detail: { trackId: t.id } })); return;
                                }
                                if (PLUGINS[type]?.statz && !statzOk) { setFxMsg(PLUGINS[type].label); return; }
                                setFxMsg(""); onInserts(t.id, [...(t.inserts || []), newInsert(type)]);
                              }}>
                        <option value="">Choose an effect…</option>
                        <optgroup label="Free">{Object.entries(PLUGINS).filter(([, p]) => !p.statz).map(([k, p]) => <option key={k} value={k}>{p.emoji} {p.label}</option>)}</optgroup>
                        <optgroup label="StatZ"><option value="__autotune">🎤 Auto-Tune (pitch correction){statzOk ? "" : " 🔒"}</option>{Object.entries(PLUGINS).filter(([, p]) => p.statz).map(([k, p]) => <option key={k} value={k}>{p.emoji} {p.label}{statzOk ? "" : " 🔒"}</option>)}</optgroup>
                      </select>
                    </label>
                    {fxMsg && (
                      <div className="space-y-1">
                        <p className="text-mcz-gold">🔒 {fxMsg} is a StatZ effect. Free effects: EQ, compressor, delay, reverb, filter, gain.</p>
                        <StatzOffer what={`${fxMsg} (a StatZ effect)`} />
                      </div>
                    )}
                    <p className="text-white/60">FX chains — a whole set of effects in one pick (voice, guitar, bass, keys, drums, mix, plus your own). It replaces this track's effects; Undo brings them back.</p>
                    <FxChainBrowser track={t} onInserts={onInserts} statzOk={statzOk} />
                    <p className="text-white/60">Your saved presets</p>
                    <TonePicker tones={tones} inserts={t.inserts || []} onApply={(list) => onInserts(t.id, list)} trackName={t.name} statzOk={statzOk}
                                placeholder="🎛️ Your saved presets…" ariaLabel={`Put a saved preset on ${t.name}`} />
                    {onOpenMix && <button type="button" className="re-btn !w-auto px-2 py-0.5" onClick={() => { setFx(null); onOpenMix(); }}>Open the mixer to adjust settings</button>}
                    {onCommitFx && !String(t.id).startsWith("__") && (t.inserts || []).length > 0 && (
                      <div>
                        <button type="button" className="re-btn !w-auto px-2 py-0.5" disabled={recording} onClick={() => { setFx(null); onCommitFx(t.id); }}>🧊 Commit effects to audio</button>
                        <p className="mt-0.5 text-white/55">Bakes this track's effects into a new take and clears them, so the track plays lighter. Free, on your device. The original stays as the previous take; Undo restores the effects.</p>
                      </div>
                    )}
                  </Popover>
                )}
              </div>
            );
  // Drag and drop (Studio Dragon): the browser's effects, tones and loops, and audio files from the desktop. A drop is only
  // taken if it decodes to something the browser really offers; the DAW does the rest (onDropItem / onDropFiles).
  const [dropTrack, setDropTrack] = useState(null);
  // Comping: a track with several takes can open them as rows under it; swiping across a take's row takes that stretch into the comp.
  const [compOpen, setCompOpen] = useState(() => new Set());
  const [swipe, setSwipe] = useState(null);                 // { trackId, lane, x0, x1 } while a swipe is being dragged
  const toggleComp = (id) => setCompOpen((c) => { const n = new Set(c); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const compLanes = (t) => {                                // the comp first, then every take, each with its index on the track
    const rows = t.playlists.map((p, i) => ({ p, i }));
    return [...rows.filter((r) => r.p.comp), ...rows.filter((r) => !r.p.comp)];
  };
  const openRows = (t) => (compOpen.has(t.id) && onComp ? compLanes(t).length : 0);
  const extraH = session.tracks.reduce((n, t) => n + openRows(t) * COMP_ROW, 0);
  const droppable = (e) => !!(onDropItem || onDropFiles) && (isOurs(e.dataTransfer) || (onDropFiles && hasFiles(e.dataTransfer)));
  const dropOn = (t, laneEl) => ({
    onDragOver: (e) => { if (!droppable(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = "copy"; if (dropTrack !== t.id) setDropTrack(t.id); },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDropTrack((x) => (x === t.id ? null : x)); },
    onDrop: (e) => {
      if (!droppable(e)) return;
      e.preventDefault(); setDropTrack(null);
      const at = laneEl ? Math.max(0, (e.clientX - e.currentTarget.getBoundingClientRect().left) / zoom) : null;
      if (isOurs(e.dataTransfer) && onDropItem) { const item = decode(e.dataTransfer.getData(DRAG_MIME), { savedToneIds }); if (item) onDropItem(t.id, item, at); return; }
      if (onDropFiles && hasFiles(e.dataTransfer)) { const { ok, skipped } = mediaFiles(e.dataTransfer.files); onDropFiles(ok, t.id, at, skipped); }
    },
  });
  const scroller = useRef(null);
  const pending = useRef(null);                    // { t, x }: the time under the pointer, and where on screen it sat
  // Ctrl + wheel (and a trackpad pinch, which arrives as ctrl + wheel) zooms; the moment under the pointer stays put.
  const live = useRef({});
  live.current = { onZoom, zoom };
  useEffect(() => {                                // native + non-passive: React's onWheel is passive and cannot stop the page zooming
    const el = scroller.current; if (!el) return undefined;
    const h = (e) => {
      const { onZoom: z, zoom: cur } = live.current;
      if (!z || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const x = e.clientX - el.getBoundingClientRect().left;
      pending.current = { t: (el.scrollLeft + x) / cur, x };
      z(Math.exp(-e.deltaY * 0.0025));
    };
    el.addEventListener("wheel", h, { passive: false });
    return () => el.removeEventListener("wheel", h);
  }, []);
  useEffect(() => {
    const el = scroller.current; const p = pending.current;
    if (el && p) { el.scrollLeft = Math.max(0, p.t * zoom - p.x); pending.current = null; }
  }, [zoom]);
  const [drag, setDrag] = useState(null);          // { id, mode, startX, startAt, region, track, dx, overTrack }
  const [menu, setMenu] = useState(null);          // the clip menu opened by a click: { region, at, rect }
  // A press on empty lane space: a plain click seeks on release; a drag past a few pixels draws a rectangle that selects every clip it touches.
  const [marq, setMarq] = useState(null);          // { x0, y0, x1, y1, active, seek } in client pixels
  const marqRef = useRef(null);
  // Razor (Reaper's area edit): while the mode is on, a drag over the lanes draws one rectangle across time AND tracks. The draft is local;
  // the finished area goes up through onRazor, snapped by the screen, and every clip it covers stays untouched until a button is pressed.
  const [rz, setRz] = useState(null);              // { t0, t1, y0, y1 } while drawing: seconds and client y
  const razorBox = useRef(null);
  const razorIds = (y0, y1) => {
    const lo = Math.min(y0, y1), hi = Math.max(y0, y1);
    return [...document.querySelectorAll("[data-lane]")].filter((el) => { const q = el.getBoundingClientRect(); return q.bottom > lo && q.top < hi; }).map((el) => el.dataset.lane);
  };
  const razorT = (e) => Math.max(0, (e.clientX - razorBox.current.left) / zoom);
  const rzDraft = rz ? { start: Math.min(rz.t0, rz.t1), end: Math.max(rz.t0, rz.t1), trackIds: razorIds(rz.y0, rz.y1) } : null;
  const shownRazor = rzDraft || razor;
  useEffect(() => { marqRef.current = marq; });
  const armed = !!marq;
  useEffect(() => {
    if (!armed) return undefined;
    const move = (ev) => setMarq((m) => (m ? { ...m, x1: ev.clientX, y1: ev.clientY, active: m.active || Math.hypot(ev.clientX - m.x0, ev.clientY - m.y0) > 4 } : m));
    const up = () => {
      const m = marqRef.current;
      setMarq(null);
      if (!m) return;
      if (!m.active) { onMulti && onMulti([]); onSelect(null); onSeek(m.seek); return; }
      const l = Math.min(m.x0, m.x1), rr = Math.max(m.x0, m.x1), t = Math.min(m.y0, m.y1), b = Math.max(m.y0, m.y1);
      const ids = [...document.querySelectorAll("[data-region-id]")].filter((el) => { const q = el.getBoundingClientRect(); return q.right > l && q.left < rr && q.bottom > t && q.top < b; }).map((el) => el.dataset.regionId);
      onSelect(null); onMulti && onMulti(ids);
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  }, [armed]);
  // The selection, without any clip that has since been deleted.
  const multiLive = multi.filter((id) => session.tracks.some((t) => regionsOf(t).some((x) => x.id === id)));
  // How many of the selected clips the playhead is inside, so Split at playhead says what it will cut before it is pressed.
  const underHeadSel = multiLive.filter((id) => { const x = session.tracks.flatMap((t) => regionsOf(t)).find((q) => q.id === id); return x && playhead > x.at + 0.001 && playhead < endOf(x) - 0.001; });
  const total = Math.max(60, endOfSession(session) + 30);
  const width = total * zoom;

  const begin = (e, track, r) => {
    e.stopPropagation();
    onSelect(r.id);
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.left;
    const mode = x < EDGE_PX ? "start" : box.width - x < EDGE_PX ? "end" : "move";
    // Dragging one of several selected clips moves the whole selection together, in time. Pressing any other clip drops the selection.
    const group = mode === "move" && multiLive.length > 1 && multiLive.includes(r.id) ? multiLive : null;
    if (!group && multiLive.length && onMulti) onMulti([]);
    e.currentTarget.setPointerCapture(e.pointerId);
    // clickAt: where on the timeline the press landed, so a click (no drag) can offer Split here at that point.
    setDrag({ id: r.id, mode, startX: e.clientX, region: r, track: track.id, dx: 0, overTrack: track.id, box, clickAt: r.at + x / zoom, group });
  };
  const moving = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    let overTrack = drag.overTrack;
    if (drag.mode === "move") {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.("[data-lane]");
      if (el) overTrack = el.dataset.lane;
    }
    setDrag({ ...drag, dx, overTrack });
    onDraft?.(true);
  };
  const end = () => {
    if (!drag) return;
    const dt = drag.dx / zoom;
    const r = drag.region;
    if (Math.abs(drag.dx) >= 2 || drag.overTrack !== drag.track) {
      if (drag.mode === "move" && drag.group) onMoveMany && onMoveMany(drag.group, dt);
      else if (drag.mode === "move") onCommit({ type: "move", id: r.id, at: r.at + dt, track: drag.overTrack });
      else if (drag.mode === "start") onCommit({ type: "trim", id: r.id, edge: "start", t: r.at + dt });
      else onCommit({ type: "trim", id: r.id, edge: "end", t: endOf(r) + dt });
    } else if (drag.mode === "move") {
      // A click, not a drag: the playhead goes to where it landed (as a click on an empty lane does) and the clip's menu opens.
      onSeek && onSeek(drag.clickAt);
      setMenu({ region: r, at: drag.clickAt, rect: drag.box });
    }
    setDrag(null);
    onDraft?.(false);
  };

  // What a region looks like WHILE it is being dragged; the model decides where it lands on release.
  const shown = (r) => {
    if (!drag) return r;
    const inGroup = !!drag.group && drag.group.includes(r.id);
    if (drag.id !== r.id && !inGroup) return r;
    const dt = drag.dx / zoom;
    if (inGroup) return { ...r, at: Math.max(0, r.at + dt) };
    if (drag.mode === "move") return { ...r, at: Math.max(0, r.at + dt) };
    if (drag.mode === "start") {
      const shift = Math.min(Math.max(dt, -r.in), lenOf(r) - 0.02);
      return { ...r, at: r.at + shift, in: r.in + shift };
    }
    return { ...r, out: Math.max(r.in + 0.02, r.out + dt) };
  };

  // The lane a track shows: volume, pan, or one of its effects' settings — "" (the clips) once that effect is gone.
  const vw = (t) => { const v = views[t.id]; if (!v) return ""; if (PARAMS[v]) return v; const f = parseFx(v); return f && (t.inserts || []).some((i) => i.id === f.id && i.type === f.type) ? v : ""; };
  const laneFallback = (t, v) => { if (PARAMS[v]) return v === "volume" ? t.gain : t.pan; const f = parseFx(v); return (t.inserts || []).find((i) => i.id === f?.id)?.params?.[f?.p] ?? specOf(v)?.rest ?? 0; };
  const showingLane = onAuto && session.tracks.some((t) => vw(t));
  // The clip menu (click a clip): split here, mute, normalize. Every item is free and on this device.
  const menuHit = menu ? session.tracks.flatMap((t) => regionsOf(t).map((x) => ({ x, t }))).find((h) => h.x.id === menu.region.id) : null;
  const menuDo = (fn) => () => { fn(); setMenu(null); };
  return (
    <>
    {menu && menuHit && (
      <Popover rect={menu.rect} label={`Clip ${menuHit.x.name}`} onClose={() => setMenu(null)} width={250} room={440}>
        <p className="truncate font-semibold text-white">{menuHit.x.name}</p>
        <button type="button" className="block w-full rounded bg-white/10 px-2 py-1.5 text-left hover:bg-white/20" onClick={menuDo(() => onSplitAt && onSplitAt(menu.region.id, menu.at))}>
          ✂ Split here <span className="text-white/50">· free · cuts where you clicked (on the grid while Snap is on)</span>
        </button>
        <button type="button" className="block w-full rounded bg-white/10 px-2 py-1.5 text-left hover:bg-white/20" onClick={menuDo(() => onClipPatch && onClipPatch(menu.region.id, { mute: !menuHit.x.mute }))}>
          {menuHit.x.mute ? "🔈 Unmute this clip" : "🔇 Mute this clip"} <span className="text-white/50">· free · a muted clip plays nothing; Undo brings it back</span>
        </button>
        {onMergeMany && (() => {
          const mates = regionsOf(menuHit.t).slice().sort((a, b) => a.at - b.at);
          const i = mates.findIndex((r) => r.id === menuHit.x.id);
          const before = i > 0 ? mates[i - 1] : null, after = i >= 0 && i < mates.length - 1 ? mates[i + 1] : null;
          return (
            <div className="rounded bg-white/10 px-2 py-1.5">
              <p>🔗 Merge <span className="text-white/50">· joins two clips into one new clip (a gap between them becomes silence) · counts as a Pro Tools edit{mergeLeft}</span></p>
              <div className="mt-1 flex flex-wrap gap-1">
                {before && <button type="button" className="rounded bg-white/15 px-2 py-1" onClick={menuDo(() => onMergeMany([before.id, menuHit.x.id]))}>with the clip before</button>}
                {after && <button type="button" className="rounded bg-white/15 px-2 py-1" onClick={menuDo(() => onMergeMany([menuHit.x.id, after.id]))}>with the clip after</button>}
              </div>
              <p className="mt-1 text-[10px] text-white/45">{before || after ? "To merge more than two, drag a rectangle round them and press Merge." : "Merge needs a second clip on this track. To merge several, drag a rectangle round them and press Merge."}</p>
            </div>
          );
        })()}
        {onEditNotes && menuHit.x.midi && (() => {
          const m = menuHit.x.midi, part = windowOf(menuHit.x, session.sources[menuHit.x.src]?.duration ?? 0);
          return (
            <>
              <button type="button" className="block w-full rounded bg-white/10 px-2 py-1.5 text-left hover:bg-white/20" onClick={menuDo(() => onEditNotes(menuHit.x.id))}>
                🎹 Edit the notes <span className="text-white/50">· free · opens them in the piano roll; Send puts the new sound back on this clip{part ? `, which plays beats ${part[0]} to ${part[1]} of them` : ""}</span>
              </button>
              {onClipSound && (
                <label className="block rounded bg-white/10 px-2 py-1.5">🎛️ Played by{" "}
                  <select className="max-w-full rounded bg-white/10 px-1 text-[11px] text-white [color-scheme:dark]" data-nomemo="true" aria-label="Played by" value={m.sound} onChange={(e) => { const k = e.target.value; menuDo(() => onClipSound(menuHit.x.id, k))(); }}>
                    {!noteSounds.some(([k]) => k === m.sound) && <option value={m.sound}>{m.patch?.name || "Its own patch"}</option>}
                    {noteSounds.map(([k, label, shut]) => <option key={k} value={k} disabled={shut}>{label}{shut ? " 🔒" : ""}</option>)}
                  </select>
                  <span className="text-white/50"> · free · the same notes, in place</span>
                </label>
              )}
              {!isNotes(menuHit.x) && <p className="text-[10px] text-white/55">Its sound was edited after it was made, so it stays where it is when the tempo changes. Editing the notes or picking a sound plays it afresh, without those edits.</p>}
            </>
          );
        })()}
        <button type="button" className="block w-full rounded bg-white/10 px-2 py-1.5 text-left hover:bg-white/20" onClick={menuDo(() => onNormalizeClip && onNormalizeClip(menu.region.id))}>
          📏 Normalize this clip <span className="text-white/50">· free · sets its loudest moment to −1 dBFS (peak, not loudness)</span>
        </button>
        {onTransposeClip && (() => {
          const cur = menuHit.x.semis || 0;
          const go = (next) => menuDo(() => onTransposeClip(menu.region.id, next));
          const blocked = (next) => Math.abs(next) > keyRange;
          return (
            <div className="rounded bg-white/10 px-2 py-1.5">
              <p>🎵 Transpose this clip <span className="text-white/50">· {isNotes(menuHit.x) && menuHit.x.midi.sound !== "drums" ? "moves its notes · free" : <>{cur ? `now ${cur > 0 ? "+" : ""}${cur} semitones · ` : ""}length kept{pitchLeft ? ` · a pitch change${pitchLeft}` : " · counted in your daily pitch changes"}</>}</span></p>
              <div className="mt-1 flex flex-wrap gap-1">
                <button type="button" aria-label="Transpose this clip down a semitone" disabled={blocked(cur - 1)} className="rounded bg-white/15 px-2 py-1 disabled:opacity-30" onClick={go(cur - 1)}>−1</button>
                <button type="button" aria-label="Transpose this clip up a semitone" disabled={blocked(cur + 1)} className="rounded bg-white/15 px-2 py-1 disabled:opacity-30" onClick={go(cur + 1)}>+1</button>
                {cur !== 0 && <button type="button" className="rounded bg-white/15 px-2 py-1" onClick={go(0)}>Back to original</button>}
              </div>
              <p className="mt-1 text-[10px] text-white/45">Your plan moves a clip up to ±{keyRange} semitones.</p>
            </div>
          );
        })()}
      </Popover>
    )}
    {showingLane && !autoAllowed && (
      <div className="mb-2 rounded-xl border border-white/10 bg-black/40 p-2 text-xs">
        <StatzSample what="Drawing automation" />
        <p className="mt-1 text-white/50">Lines already drawn keep playing and bouncing; drawing and writing new ones is StatZ's.</p>
      </div>
    )}
    {multiLive.length > 0 && (
      <div role="toolbar" aria-label="Selected clips" className="mb-2 flex flex-wrap items-center gap-2 rounded-xl border border-mcz-cyan/50 bg-black/60 px-3 py-2 text-xs">
        <span className="font-semibold text-white">{multiLive.length} clip{multiLive.length === 1 ? "" : "s"} selected</span>
        <button type="button" className="rounded bg-white/10 px-2 py-1 hover:bg-white/20" onClick={() => onDeleteMany && onDeleteMany(multiLive)}>🗑 Delete <span className="text-white/50">· free · Undo brings them back</span></button>
        {onSplitHead && <button type="button" disabled={underHeadSel.length === 0} title={underHeadSel.length ? "" : "The playhead isn't inside any selected clip: pause where you want the cut."} className="rounded bg-white/10 px-2 py-1 hover:bg-white/20 disabled:opacity-40" onClick={() => onSplitHead(multiLive)}>✂ Split at playhead <span className="text-white/50">· free · {underHeadSel.length} of {multiLive.length} under it</span></button>}
        {onMergeMany && <button type="button" className="rounded bg-white/10 px-2 py-1 hover:bg-white/20" onClick={() => onMergeMany(multiLive)}>🔗 Merge <span className="text-white/50">· joins the selected clips on each track into one new clip (gaps become silence) · counts as a Pro Tools edit per track{mergeLeft}</span></button>}
        <button type="button" className="rounded bg-white/10 px-2 py-1 hover:bg-white/20" onClick={() => onNormalizeMany && onNormalizeMany(multiLive)}>📏 Normalize each <span className="text-white/50">· free · loudest moment to −1 dBFS</span></button>
        <button type="button" className="rounded bg-white/10 px-2 py-1 hover:bg-white/20" onClick={() => onTransposeMany && onTransposeMany(multiLive, -1)}>🎵 −1</button>
        <button type="button" className="rounded bg-white/10 px-2 py-1 hover:bg-white/20" onClick={() => onTransposeMany && onTransposeMany(multiLive, 1)}>🎵 +1 <span className="text-white/50">· each clip counts as a pitch change{pitchLeft ? pitchLeft : ""}</span></button>
        <span className="text-white/55">Drag one selected clip to move them all together.</span>
        <button type="button" className="ml-auto text-white/60 hover:text-white" onClick={() => onMulti && onMulti([])}>Clear selection</button>
      </div>
    )}
    {marq?.active && <div aria-hidden className="pointer-events-none fixed z-[60] border border-mcz-cyan bg-mcz-cyan/10" style={{ left: Math.min(marq.x0, marq.x1), top: Math.min(marq.y0, marq.y1), width: Math.abs(marq.x1 - marq.x0), height: Math.abs(marq.y1 - marq.y0) }} />}
    <div className="flex overflow-hidden rounded-xl border border-white/10 bg-black/30">
      {/* Track headers */}
      <div className="shrink-0 border-r border-white/10" style={{ width: HEADER_W }}>
        {arranger && <ArrangerHeader count={(session.sections || []).length} onAdd={arranger.add} onFromLoop={arranger.fromLoop} canLoop={!!session.loop} />}
        {onAddMarker && <MarkerHeader count={(session.markers || []).length} onAdd={() => onAddMarker(playhead)} />}
        <div className="flex flex-col justify-center gap-1.5 border-b border-white/10 px-2 text-[10px] uppercase tracking-wider text-white/55" style={{ height: RULER_H }}>
          <div className="flex items-center justify-between">
            <span className="whitespace-nowrap">Tracks{trackLabel && <span className="ml-1 normal-case tracking-normal text-white/50">{trackLabel}</span>}</span>
            <span className="flex items-center gap-1">
              {atTrackCap && onUpgrade ? (
                <button type="button" className="whitespace-nowrap rounded px-1 normal-case tracking-normal text-mcz-gold hover:text-white" onClick={onUpgrade}
                        title="You are at your plan's track limit. See what the next plan holds." aria-label="Track limit reached: see plans">🔒 Upgrade</button>
              ) : null}
              <button type="button" className="rounded px-1 text-white/70 hover:text-white" onClick={onAddTrack} title={atTrackCap ? "At your plan's track limit" : "Add a track"} aria-label="Add a track"><Plus size={14} /></button>
            </span>
          </div>
          <div className="flex items-center gap-1.5 normal-case tracking-normal">
            <button type="button" className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] ${beatsRow ? "border-mcz-cyan/60 bg-mcz-cyan/15 text-mcz-cyan" : "border-white/15 text-white/50"} hover:text-white`} aria-pressed={beatsRow}
                    onClick={() => setBeatsRow(!beatsRow)} title={beatsRow ? "Hide the beat ticks (keeps bar numbers and the clock)" : "Show the beat ticks"}>♩ Beats</button>
            {onToggleLoop && (
              <button type="button" disabled={!session.loop} className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] ${session.loop?.on ? "border-emerald-300/60 bg-emerald-400/15 text-emerald-300" : "border-white/15 text-white/50"} hover:text-white disabled:opacity-50`}
                      aria-pressed={!!session.loop?.on} onClick={onToggleLoop} title={session.loop ? "Loop on/off" : "Drag in the loop lane above the ruler to set a loop region first"}>🔁 Loop</button>
            )}
          </div>
        </div>
        {onInserts && (
          <div className="relative flex flex-col justify-center gap-1 border-b border-white/10 bg-violet-500/10 px-2 py-1" style={{ height: MASTER_H }} data-master-track>
            <div className="flex items-center gap-1 text-xs font-semibold text-white">
              <span aria-hidden>🎚️</span> Master
              <span className="ml-auto flex items-center gap-0.5 text-[10px] font-normal text-white/80" title="Master volume. Arrows move it 1 dB; double-click the number to reset.">
                <button type="button" className="rounded bg-white/10 px-1 hover:bg-white/20" aria-label="Master down" onClick={() => onMaster && onMaster(Math.max(-60, Math.round((session.master || 0) - 1)))}>▼</button>
                <button type="button" className="min-w-[3.4rem] rounded bg-black/40 px-1 text-center font-mono tabular-nums" aria-label="Master volume, double-click to reset" onDoubleClick={() => onMaster && onMaster(0)}>{(session.master || 0) > 0 ? "+" : ""}{(session.master || 0).toFixed(1)} dB</button>
                <button type="button" className="rounded bg-white/10 px-1 hover:bg-white/20" aria-label="Master up" onClick={() => onMaster && onMaster(Math.min(12, Math.round((session.master || 0) + 1)))}>▲</button>
              </span>
            </div>
            {fxControls({ id: "__master", name: "Master", emoji: "🎚️", inserts: session.masterInserts || [], armed: false })}
            {onAddBus && (
              <div className="flex flex-wrap items-center gap-1 text-[10px] text-white/70">
                {(session.buses || []).length < 4 && <button type="button" className="rounded bg-white/10 px-1.5 hover:bg-white/20" title="A shared reverb every track can feed by an amount: use the send knob on each track. Free." onClick={() => onAddBus("reverb")}>＋ Reverb send</button>}
                {(session.buses || []).length < 4 && <button type="button" className="rounded bg-white/10 px-1.5 hover:bg-white/20" title="A shared delay every track can feed by an amount. Free." onClick={() => onAddBus("delay")}>＋ Delay send</button>}
                {(session.buses || []).length < 4 && onAddStack && <button type="button" className="rounded bg-white/10 px-1.5 hover:bg-white/20" title="A summing stack: pick it as a track's Output and those tracks play through one fader and one set of effects (drums, vocals) before the master. Free." onClick={() => onAddStack()}>＋ Summing stack</button>}
              </div>
            )}
          </div>
        )}
        {onInserts && (session.buses || []).map((b, bi, all) => {
          const bd = rowProps("buses", all, (next) => onBusOrder && onBusOrder(next.map((x) => x.id)), b.id);
          return (
            <div key={b.id} {...bd} className="relative flex items-center gap-1 border-b border-white/10 bg-sky-500/10 px-2 text-[10px] text-white/85" style={{ height: BUS_H, ...bd.style }} data-bus={b.id}>
              <span {...handleProps("buses", b.id)} className="cursor-grab font-semibold" title="Drag to change the order of the buses">⋮⋮ ↪ {b.name}</span>
              <button type="button" className="rounded bg-white/10 px-1 disabled:opacity-30" aria-label={`Move ${b.name} up`} disabled={bi === 0} onClick={() => onBusOrder && onBusOrder(stepItem(all, bi, -1).map((x) => x.id))}>↑</button>
              <button type="button" className="rounded bg-white/10 px-1 disabled:opacity-30" aria-label={`Move ${b.name} down`} disabled={bi === all.length - 1} onClick={() => onBusOrder && onBusOrder(stepItem(all, bi, 1).map((x) => x.id))}>↓</button>
              {fxControls({ id: `__bus:${b.id}`, name: b.name, emoji: "↪", inserts: b.inserts || [], armed: false })}
              <span className="ml-auto flex items-center gap-0.5">
                <button type="button" className="rounded bg-white/10 px-1" aria-label={`${b.name} return down`} onClick={() => onBusLevel && onBusLevel(b.id, Math.round((b.level || 0) - 1))}>▼</button>
                <span className="min-w-[3rem] text-center font-mono tabular-nums" title="How loud this bus comes back into the mix">{(b.level || 0) > 0 ? "+" : ""}{(b.level || 0).toFixed(0)} dB</span>
                <button type="button" className="rounded bg-white/10 px-1" aria-label={`${b.name} return up`} onClick={() => onBusLevel && onBusLevel(b.id, Math.round((b.level || 0) + 1))}>▲</button>
                <button type="button" className="ml-1 rounded border border-white/20 px-1 hover:border-mcz-ember hover:text-mcz-ember" aria-label={`Remove ${b.name}`} onClick={() => { if (window.confirm(`Remove the ${b.name} send bus? Every track's send to it is cleared; Undo brings it back.`)) onRemoveBus && onRemoveBus(b.id); }}>✕</button>
              </span>
            </div>
          );
        })}
        {session.tracks.map((t) => (
          <Fragment key={t.id}>
          <div {...dropOn(t, false)} className={`relative flex flex-col justify-between gap-1 overflow-hidden border-b border-white/10 px-2 py-1.5 ${dropTrack === t.id ? "bg-mcz-cyan/15 ring-1 ring-inset ring-mcz-cyan" : recording && t.armed ? "bg-red-600/20 ring-2 ring-inset ring-red-500" : ""}`} style={{ height: LANE_H }}>
            <div className="flex items-center gap-1">
              {onPick && <input type="checkbox" className="shrink-0" aria-label={`Select ${t.name}`} checked={picked.includes(t.id)}
                                onChange={(e) => onPick(e.target.checked ? [...picked, t.id] : picked.filter((x) => x !== t.id))} />}
              <button type="button" className="relative flex h-5 shrink-0 items-center gap-0.5 rounded px-0.5 hover:bg-white/10" data-popover-anchor onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setLooks(looks?.id === t.id ? null : { id: t.id, rect: r }); }}
                      aria-label={`Change ${t.name}'s emoji and colour`} aria-expanded={looks?.id === t.id} title="Change this track's emoji and colour">
                <span className="h-3 w-1.5 rounded" style={{ background: t.color }} />{t.emoji && <span className="text-xs">{t.emoji}</span>}
              </button>
              {recording && t.armed && <span className="shrink-0 animate-pulse rounded bg-red-600 px-1 text-[9px] font-extrabold text-white" role="status">● REC</span>}
              <span className="shrink-0 font-mono text-[10px] text-white/40" aria-hidden>{session.tracks.indexOf(t) + 1}</span>
              <input className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-white outline-none" value={t.name}
                     aria-label="Track name" onChange={(e) => onTrack(t.id, { name: e.target.value })} />
              {onMeasure && regionsOf(t).length > 0 && (
                <KeyChip measure={() => onMeasure(t)} version={regionsOf(t).map((r) => `${r.src}:${r.in}:${r.out}`).join("|")} />
              )}
              <button type="button" className="text-white/30 hover:text-mcz-ember" title="Remove track" aria-label={`Remove ${t.name}`}
                      onClick={() => onRemoveTrack(t.id)} disabled={session.tracks.length <= 1 || recording}><Trash2 size={12} /></button>
            </div>
            <div className="flex items-center gap-1 text-[10px] font-bold">
              <button type="button" aria-pressed={t.armed} title={t.frozen ? "This track is frozen: unfreeze it to record on it." : t.recSafe ? "Rec Safe is on: this track can't be armed. Turn it off (🔒 Rec) to record on it." : "Record-arm"} disabled={recording || !!t.recSafe || !!t.frozen}
                      className={`rounded px-1.5 py-0.5 ${t.armed ? "bg-red-600 text-white" : "bg-white/10 text-white/60"}`} onClick={() => onArm(t.id)}>
                <Circle size={9} className="inline" fill={t.armed ? "currentColor" : "none"} /> R
              </button>
              <button type="button" aria-pressed={t.solo} className={`rounded px-1.5 py-0.5 ${t.solo ? "bg-yellow-400 text-black" : "bg-white/10 text-white/60"}`}
                      onClick={() => onTrack(t.id, { solo: !t.solo })}>S</button>
              <button type="button" aria-pressed={t.mute} className={`rounded px-1.5 py-0.5 ${t.mute ? "bg-sky-500 text-black" : "bg-white/10 text-white/60"}`}
                      onClick={() => onTrack(t.id, { mute: !t.mute })}>M</button>
              {onCloneTrack && (
                <button type="button" disabled={recording} aria-label={`Clone ${t.name}`} onClick={() => onCloneTrack(t.id)}
                        title={cloneTitle(cloneWhy ? cloneWhy(t.id) : "")}
                        className="rounded bg-white/10 px-1.5 py-0.5 text-white/60 hover:text-white disabled:opacity-40">⧉ Clone</button>
              )}
              {t.armed && (
                <select className="min-w-0 flex-1 rounded bg-red-900/40 px-1 py-0.5 text-[10px] font-normal text-white" data-nomemo="true" value={t.recMode || "takes"}
                        aria-label={`${t.name} record mode`} title={REC_MODES[t.recMode || "takes"].what} disabled={recording}
                        onChange={(e) => onTrack(t.id, { recMode: e.target.value })}>
                  {Object.entries(REC_MODES).map(([k, m]) => <option key={k} value={k} title={m.what}>{m.label}</option>)}
                </select>
              )}
              {onAuto && !t.armed && (
                // Clips, or a lane of automation drawn over them. A lane with points is marked ●.
                <select className="min-w-0 flex-1 rounded bg-white/10 px-1 py-0.5 text-[10px] font-normal text-white/80" data-nomemo="true"
                        aria-label={`${t.name} lane view`} title="Show the clips, or draw automation: volume, pan, or any setting of an effect on this track"
                        value={vw(t)} onChange={(e) => setViews((v) => ({ ...v, [t.id]: e.target.value }))}>
                  <option value="">Clips</option>
                  {Object.entries(PARAMS).map(([k, p]) => <option key={k} value={k}>{p.label}{t.auto?.[k]?.points?.length ? " ●" : ""}</option>)}
                  {(t.inserts || []).filter((i) => i.on !== false).map((i) => automatable(i)).filter((list) => list.length).map((list) => (
                    <optgroup key={list[0].key} label={list[0].label.split(" · ")[0]}>
                      {list.map((a) => <option key={a.key} value={a.key}>{a.label.split(" · ")[1]}{t.auto?.[a.key]?.points?.length ? " ●" : ""}</option>)}
                    </optgroup>
                  ))}
                </select>
              )}
              {onAuto && vw(t) && laneOf(t, vw(t)).points.length > 0 && (
                <>
                  <button type="button" aria-pressed={laneOf(t, vw(t)).on !== false} title="Read: the track follows this lane. Off: the fader or knob is used."
                          className={`rounded px-1 py-0.5 ${laneOf(t, vw(t)).on !== false ? "bg-emerald-500 text-black" : "bg-white/10 text-white/60"}`}
                          onClick={() => { const l = laneOf(t, vw(t)); onAuto(t.id, vw(t), { ...l, on: l.on === false }); }}>Read</button>
                  <button type="button" className="text-white/55 hover:text-mcz-ember" title="Clear this lane" aria-label={`Clear ${t.name} ${specOf(vw(t)).label} automation`}
                          onClick={() => { if (window.confirm(`Clear the ${specOf(vw(t)).label.toLowerCase()} automation on ${t.name}?`)) onAuto(t.id, vw(t), { on: true, points: [] }); }}>
                    <Trash2 size={11} />
                  </button>
                </>
              )}
              {t.armed && onInput && (
                // Which input this armed track records: a device, and both channels or one of them —
                // so a stereo interface's two inputs can be two tracks recorded at once.
                <select className="min-w-0 flex-1 rounded bg-red-900/40 px-1 py-0.5 text-[10px] font-normal text-white/90" data-nomemo="true"
                        aria-label={`${t.name} input`} disabled={recording} title="Record from"
                        value={`${t.input?.device || ""}|${t.input?.channel || "both"}`}
                        onChange={(e) => { const [device, channel] = e.target.value.split("|"); onInput(t.id, { device, channel }); }}>
                  {[{ id: "", label: "Default mic" }, ...devices].flatMap((d) => [
                    <option key={`${d.id}|both`} value={`${d.id}|both`}>{d.label}</option>,
                    <option key={`${d.id}|left`} value={`${d.id}|left`}>{d.label} · left</option>,
                    <option key={`${d.id}|right`} value={`${d.id}|right`}>{d.label} · right</option>,
                  ])}
                </select>
              )}
            </div>
            {!dense && <div className="flex items-center gap-1">
              <select className="min-w-0 flex-1 rounded bg-white/10 px-1 py-0.5 text-[10px] text-white/80" data-nomemo="true"
                      aria-label={`${t.name} playlist`} value={t.active} disabled={recording}
                      onChange={(e) => onPlaylist(t.id, { type: "switch", index: Number(e.target.value) })}>
                {t.playlists.map((p, i) => <option key={p.id} value={i}>{p.name} ({p.regions.length})</option>)}
              </select>
              <button type="button" className="text-white/50 hover:text-white" title="New empty take (playlist)" aria-label="New playlist" disabled={recording}
                      onClick={() => onPlaylist(t.id, { type: "new" })}><Plus size={12} /></button>
              <button type="button" className="text-white/50 hover:text-white" title="Copy this take to a new playlist" aria-label="Duplicate playlist" disabled={recording}
                      onClick={() => onPlaylist(t.id, { type: "copy" })}><Copy size={12} /></button>
              {onComp && t.playlists.length > 1 && (
                <button type="button" className={`rounded px-1 text-[10px] ${compOpen.has(t.id) ? "bg-emerald-400/20 text-emerald-200" : "text-white/55 hover:text-white"}`} aria-pressed={compOpen.has(t.id)} aria-label={`Comp ${t.name}`}
                        title="Comping: open the takes as rows and swipe across the best parts to build one finished take" onClick={() => toggleComp(t.id)}>✂ Comp</button>
              )}
            </div>}
            {/* Volume and pan on EVERY track, at every height: arrows to nudge, the amount in the middle, double-click it to reset. */}
            <div className="min-h-0 flex-1 overflow-y-auto flex flex-wrap content-start items-center gap-x-1.5 gap-y-0.5 text-[10px] text-white/80">
              <span className="flex items-center gap-0.5" title="Track volume. Arrows move it 1 dB; Shift+click 3 dB. Double-click the number to reset to 0 dB.">
                <button type="button" className="rounded bg-white/10 px-1 hover:bg-white/20" aria-label={`Turn ${t.name} down`} onClick={(e) => onTrack(t.id, { gain: Math.max(-60, Math.round((t.gain || 0) - (e.shiftKey ? 3 : 1))) })}>▼</button>
                <button type="button" className="min-w-[3.2rem] rounded bg-black/40 px-1 text-center font-mono tabular-nums" aria-label={`${t.name} volume ${(t.gain || 0).toFixed(1)} dB, double-click to reset`} onDoubleClick={() => onTrack(t.id, { gain: 0 })}>
                  {(t.gain || 0) > 0 ? "+" : ""}{(t.gain || 0).toFixed(1)} dB
                </button>
                <button type="button" className="rounded bg-white/10 px-1 hover:bg-white/20" aria-label={`Turn ${t.name} up`} onClick={(e) => onTrack(t.id, { gain: Math.min(12, Math.round((t.gain || 0) + (e.shiftKey ? 3 : 1))) })}>▲</button>
              </span>
              {onTranspose && (
                // Pitch beside volume, on EVERY track at every height (it used to be a small dropdown in a row the compact
                // heights hide). Same engine as before: the stem's key moves, its tempo kept.
                <TrackPitch name={t.name} left={pitchLeft} semis={t.semis || 0} range={keyRange} fine={fine} disabled={recording || !!t.frozen} disabledWhy={t.frozen ? "This track is frozen: unfreeze it to change its pitch." : ""} onApply={(v) => onTranspose(t.id, v)} />
              )}
              <span className="flex items-center gap-1" title="Safe switches (Pro Tools): Rec Safe stops this track being armed, so a finished take can't be recorded over by a stray R. Solo Safe keeps it audible when you solo something else — a reverb return, a click. Free.">
                <button type="button" aria-pressed={!!t.recSafe} aria-label={`${t.name} Rec Safe`} disabled={recording}
                        className={`rounded px-1 py-0.5 ${t.recSafe ? "bg-red-600/80 text-white" : "bg-white/10 text-white/60 hover:bg-white/20"}`}
                        onClick={() => onTrack(t.id, { recSafe: !t.recSafe })}>🔒 Rec</button>
                <button type="button" aria-pressed={!!t.soloSafe} aria-label={`${t.name} Solo Safe`}
                        className={`rounded px-1 py-0.5 ${t.soloSafe ? "bg-yellow-400/80 text-black" : "bg-white/10 text-white/60 hover:bg-white/20"}`}
                        onClick={() => onTrack(t.id, { soloSafe: !t.soloSafe })}>🔒 Solo</button>
              </span>
              {onFreeze && (t.frozen ? (
                <span className="flex flex-wrap items-center gap-1 rounded bg-sky-500/15 px-1 py-0.5 text-sky-200" title="Frozen (Pro Tools): this track plays its printed sound, so its effects use no CPU. Fader, pan and automation still work.">
                  ❄ Frozen
                  <button type="button" className="rounded bg-white/10 px-1 text-white hover:bg-white/20" aria-label={`Unfreeze ${t.name}`} disabled={recording} onClick={() => onUnfreeze(t.id)}>Unfreeze</button>
                  <button type="button" className="rounded bg-white/10 px-1 text-white hover:bg-white/20" aria-label={`Commit ${t.name}`} disabled={recording} onClick={() => onCommitTrack(t.id)}
                          title="Make the freeze permanent: the effects come off the track and Unfreeze goes. The take it came from is kept as Before commit. Undo reverses it. Counts toward the same daily number as Freeze.">Commit</button>
                </span>
              ) : (
                <span className="flex flex-wrap items-center gap-1">
                  <button type="button" className="whitespace-nowrap rounded bg-white/10 px-1 py-0.5 text-white/70 hover:bg-white/20 disabled:opacity-30" aria-label={`Freeze ${t.name}`} disabled={recording || freezeMb?.(t) == null} onClick={() => onFreeze(t.id)}
                          title="Freeze (Pro Tools): print this track's sound, effects included, to one clip so its effects use no CPU. Fader, pan and automation stay live; Unfreeze brings everything back exactly. Free, on this device.">
                    ❄ Freeze{freezeMb?.(t) != null ? ` · ≈ ${freezeMb(t).toFixed(1)} MB` : ""}{freezeLeft}
                  </button>
                  <button type="button" className="whitespace-nowrap rounded bg-white/10 px-1 py-0.5 text-white/70 hover:bg-white/20 disabled:opacity-30" aria-label={`Commit ${t.name}`} disabled={recording || freezeMb?.(t) == null} onClick={() => onCommitTrack(t.id)}
                          title="Commit (Pro Tools): freeze and keep it for good — the effects come off the track and the take it came from is kept as Before commit. Undo reverses it.">Commit</button>
                </span>
              ))}
              <label className="flex items-center gap-1" title="Group tracks (Pro Tools style): moving the volume of one moves the others by the same dB, and mute and solo go together. Free.">
                Grp
                <select className="rounded bg-white/10 px-0.5 text-[10px] text-white [color-scheme:dark]" data-nomemo="true" aria-label={`${t.name} group`} value={t.group || ""}
                        onChange={(e) => onTrack(t.id, { group: e.target.value })}>
                  <option value="">—</option>
                  {GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </label>
              {(session.buses || []).some((b) => b.stack) && (
                <label className="flex items-center gap-1" title={`Where ${t.name} plays to: the master, or a summing stack that adds it to the other tracks in the stack. Free.`}>
                  Out
                  <select className="rounded bg-white/10 px-0.5 text-[10px] text-white [color-scheme:dark]" data-nomemo="true" aria-label={`${t.name} output`} value={t.out || ""}
                          onChange={(e) => onTrack(t.id, { out: e.target.value })}>
                    <option value="">Master</option>
                    {(session.buses || []).filter((b) => b.stack).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </label>
              )}
              {(session.buses || []).filter((b) => !b.stack).map((b) => (
                <label key={b.id} className="flex items-center gap-1" title={`How much of ${t.name} goes to the ${b.name} bus (after its fader). Free.`}>
                  {b.name.slice(0, 3)} {t.sends?.[b.id] || 0}%
                  <input type="range" min={0} max={100} step={5} className="w-12" aria-label={`${t.name} send to ${b.name}`} value={t.sends?.[b.id] || 0}
                         onChange={(e) => onTrack(t.id, { sends: { ...(t.sends || {}), [b.id]: Number(e.target.value) } })} />
                </label>
              ))}
              <span className="flex items-center gap-0.5" title="Track pan. Arrows move it 10%; double-click the amount to centre it.">
                <button type="button" className="rounded bg-white/10 px-1 hover:bg-white/20" aria-label={`Pan ${t.name} left`} onClick={() => onTrack(t.id, { pan: Math.max(-1, Math.round(((t.pan || 0) - 0.1) * 10) / 10) })}>◀</button>
                <button type="button" className="min-w-[2.6rem] rounded bg-black/40 px-1 text-center font-mono tabular-nums" aria-label={`${t.name} pan, double-click to centre`} onDoubleClick={() => onTrack(t.id, { pan: 0 })}>
                  {Math.abs(t.pan || 0) < 0.05 ? "C" : `${(t.pan || 0) < 0 ? "L" : "R"}${Math.round(Math.abs(t.pan) * 100)}`}
                </button>
                <button type="button" className="rounded bg-white/10 px-1 hover:bg-white/20" aria-label={`Pan ${t.name} right`} onClick={() => onTrack(t.id, { pan: Math.min(1, Math.round(((t.pan || 0) + 0.1) * 10) / 10) })}>▶</button>
              </span>
            </div>
            {fxControls(t)}
            {t.armed && (() => {
              const lv = levels?.[t.id];
              const dev = devices.find((d) => d.deviceId === (t.input?.device || ""));
              const name = t.input?.device ? (dev?.label || "Chosen input") : "System default mic";
              const a = lv && !lv.err ? levelAdvice(lv.held, lv.clipped) : null;
              return (
                <button type="button" onClick={onAudioSettings} aria-label={`${t.name} input level. Change input and output`}
                        title={lv?.err || (a ? `${a.say} (click to change the input or output)` : "Opening the microphone…")}
                        className="flex items-center gap-1 text-left text-[10px] leading-none">
                  <span className="relative h-2 min-w-0 flex-1 overflow-hidden rounded bg-white/15">
                    {a && <span className={`absolute inset-y-0 left-0 ${LEVEL_TONE[a.state]}`} style={{ width: `${meterPos(lv.peakDb) * 100}%` }} />}
                    {a && <span className="absolute inset-y-0 w-0.5 bg-white" style={{ left: `${meterPos(lv.held) * 100}%` }} />}
                  </span>
                  <span className={`max-w-[6.5rem] truncate ${lv?.err ? "text-mcz-ember" : a?.state === "silent" ? "text-mcz-gold" : "text-white/60"}`}>
                    {lv?.err ? "Mic problem — tap" : !lv ? "Opening mic…" : a.state === "silent" ? "No sound — tap" : `🎙️ ${name}`}
                  </span>
                </button>
              );
            })()}
            {looks?.id === t.id && (
              <Popover rect={looks.rect} onClose={() => setLooks(null)} label={`${t.name} look`}>
                <EmojiPick value={t.emoji || ""} onChange={(emoji) => onTrack(t.id, { emoji })} label="Track emoji" />
                <ColorPick value={t.color} onChange={(color) => onTrack(t.id, { color })} label="Track colour" />
                <button type="button" className="re-btn !w-auto px-2 py-0.5" onClick={() => setLooks(null)}>Done</button>
              </Popover>
            )}
          </div>
          {openRows(t) > 0 && compLanes(t).map(({ p, i }) => (
            <div key={p.id} className={`flex items-center gap-1 border-b border-white/10 px-2 text-[10px] ${p.comp ? "bg-emerald-400/10 text-emerald-200" : "bg-white/[0.03] text-white/70"}`} style={{ height: COMP_ROW }} data-comp-head={p.id}>
              <span className="min-w-0 flex-1 truncate">{p.comp ? "✂ Comp — plays" : p.name}</span>
              {p.comp
                ? <button type="button" className="rounded px-1 text-white/60 hover:text-mcz-ember" onClick={() => onClearComp && onClearComp(t.id)} title="Take the comp away (the takes stay)">Clear</button>
                : <button type="button" className="rounded px-1 text-white/60 hover:text-white" onClick={() => onStartComp && onStartComp(t.id, i)} title="Start the comp as a copy of this whole take, then swipe in the better bits">Use all</button>}
            </div>
          ))}
          </Fragment>
        ))}
      </div>

      {/* Timeline */}
      <div className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain" data-timeline ref={scroller}>
        <div className="relative" style={{ width }}>
          {arranger && <ArrangerStrip session={session} zoom={zoom} width={width} arranger={arranger} onSeek={onJump || onSeek} />}
          {onAddMarker && <MarkerStrip session={session} zoom={zoom} width={width} onSeek={onJump || onSeek} onAdd={onAddMarker} onChange={onMarker} onRemove={onRemoveMarker} />}
          <Ruler session={session} zoom={zoom} width={width} onSeek={onSeek} showBeats={beatsRow} onLoop={onLoop} onToggleLoop={onToggleLoop} punchArmed={punchArmed} />
          <div className="relative" onPointerMove={moving} onPointerUp={end} onPointerCancel={end}>
            {onInserts && (
              <div className="border-b border-white/10 bg-violet-500/5 px-2 text-[10px] leading-none text-white/45" style={{ height: MASTER_H }} aria-hidden>
                <span className="relative top-2 inline-block">Master — everything you hear passes through the effects on this track</span>
              </div>
            )}
            {session.tracks.map((t) => (
              <Fragment key={t.id}>
              <div data-lane={t.id} {...dropOn(t, true)}
                   className={`relative border-b border-white/10 ${dropTrack === t.id ? "bg-mcz-cyan/10" : drag?.overTrack === t.id && drag.track !== t.id ? "bg-white/5" : ""}`}
                   style={{ height: LANE_H }}
                   onPointerDown={(e) => { if (e.target === e.currentTarget) { const box = e.currentTarget.getBoundingClientRect(); setMarq({ x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY, active: false, seek: (e.clientX - box.left) / zoom }); } }}>
                {shownRazor && shownRazor.trackIds.includes(t.id) && (
                  <div className="pointer-events-none absolute inset-y-0 z-10 border-x-2 border-amber-300 bg-amber-300/20" data-razor-area
                       style={{ left: shownRazor.start * zoom, width: Math.max(2, (shownRazor.end - shownRazor.start) * zoom) }} />
                )}
                {onAuto && vw(t) && (
                  <AutoLane param={vw(t)} lane={laneOf(t, vw(t))} fallback={laneFallback(t, vw(t))}
                            zoom={zoom} width={width} height={LANE_H - 1} color={t.color}
                            locked={!autoAllowed}
                            onChange={(lane) => onAuto(t.id, vw(t), lane)} />
                )}
                {(() => {
                  // Drawn in stacking order, with the stretch a clip on top hides dimmed, so what looks silent is silent (overlap.js).
                  const live = regionsOf(t).map((x) => ({ r0: x, r: shown(x) }));
                  const hid = hiddenSpans(live.map((x) => x.r), session.overlap);
                  const byId = new Map(live.map((x) => [x.r.id, x.r0]));
                  return stackOrder(live.map((x) => x.r)).map((r) => {
                  const r0 = byId.get(r.id);
                  const src = session.sources[r.src];
                  const sel = selected === r.id;
                  return (
                    <div key={r.id} data-region-id={r.id} role="button" tabIndex={0} aria-label={`Region ${r.name}`} aria-pressed={sel}
                         onPointerDown={(e) => begin(e, t, r0)}
                         className={`absolute top-1 cursor-grab touch-none select-none overflow-hidden rounded-md border ${sel ? "border-white" : "border-white/20"} ${multiLive.includes(r.id) ? "ring-2 ring-mcz-cyan" : ""}`}
                         style={{ left: r.at * zoom, width: Math.max(4, lenOf(r) * zoom), height: LANE_H - 8, background: `${t.color}26`,
                                  opacity: drag?.id === r.id ? 0.85 : r.mute ? 0.4 : 1 }}>
                      <div className="truncate px-1 text-[10px] leading-4 text-white/80" style={{ background: `${t.color}55` }}>{r.name}</div>
                      <Wave peaks={daw.peaks(r.src)} sourceDur={src?.duration} inSec={r.in} outSec={r.out} width={lenOf(r) * zoom} color={t.color} height={LANE_H - 22} gain={Number.isFinite(r.gain) ? 10 ** (r.gain / 20) : 1} />
                      {isNotes(r) && <NoteMarks r={r} zoom={zoom} height={LANE_H - 22} />}
                      {r.fadeIn > 0 && <div className="pointer-events-none absolute bottom-0 left-0 top-4 bg-gradient-to-r from-black/70 to-transparent" style={{ width: r.fadeIn * zoom }} />}
                      {r.fadeOut > 0 && <div className="pointer-events-none absolute bottom-0 right-0 top-4 bg-gradient-to-l from-black/70 to-transparent" style={{ width: r.fadeOut * zoom }} />}
                      {(hid[r.id] || []).map(([lo, hi]) => (
                        <div key={lo} className="pointer-events-none absolute bottom-0 top-0 bg-black/60" title="Hidden by the clip on top"
                             style={{ left: (lo - r.at) * zoom, width: (hi - lo) * zoom }} />
                      ))}
                    </div>
                  );
                });
                })()}
              </div>
              {openRows(t) > 0 && (() => { const spans = compSpans(t); return compLanes(t).map(({ p, i }) => {
                const at = (e) => Math.max(0, (e.clientX - e.currentTarget.getBoundingClientRect().left) / zoom);
                return (
                  <div key={p.id} data-comp-lane={p.id} className={`relative touch-none border-b border-white/10 ${p.comp ? "bg-emerald-400/[0.06]" : "bg-white/[0.02] cursor-col-resize"}`} style={{ height: COMP_ROW }}
                       title={p.comp ? "What plays now" : "Drag across the part you want to use"}
                       onPointerDown={(e) => { if (p.comp) return; e.currentTarget.setPointerCapture?.(e.pointerId); const x = at(e); setSwipe({ trackId: t.id, lane: i, x0: x, x1: x }); }}
                       onPointerMove={(e) => { if (swipe && swipe.trackId === t.id && swipe.lane === i) setSwipe({ ...swipe, x1: at(e) }); }}
                       onPointerUp={() => { const w = swipe; setSwipe(null); if (w && Math.abs(w.x1 - w.x0) >= 0.05) onComp(w.trackId, w.lane, Math.min(w.x0, w.x1), Math.max(w.x0, w.x1)); }}
                       onPointerCancel={() => setSwipe(null)}>
                    {p.regions.map((r) => (
                      <div key={r.id} className="pointer-events-none absolute top-1 overflow-hidden rounded-sm border border-white/15 px-1 text-[9px] leading-3 text-white/70"
                           style={{ left: r.at * zoom, width: Math.max(2, lenOf(r) * zoom), height: COMP_ROW - 8, background: `${t.color}${p.comp ? "40" : "22"}` }}>{r.name}</div>
                    ))}
                    {!p.comp && spans.filter((x) => x.lane === p.id).map((x) => (
                      <div key={`${x.a}`} className="pointer-events-none absolute inset-y-0 border-x-2 border-emerald-300 bg-emerald-300/25" style={{ left: x.a * zoom, width: Math.max(2, (x.b - x.a) * zoom) }} title="Used in the comp" />
                    ))}
                    {swipe && swipe.trackId === t.id && swipe.lane === i && (
                      <div className="pointer-events-none absolute inset-y-0 bg-white/30" style={{ left: Math.min(swipe.x0, swipe.x1) * zoom, width: Math.abs(swipe.x1 - swipe.x0) * zoom }} />
                    )}
                  </div>
                );
              }); })()}
              </Fragment>
            ))}
            {session.loop && <div className={`pointer-events-none absolute top-0 z-10 ${punchArmed ? "bg-red-500/10" : session.loop.on ? "bg-emerald-400/10" : "bg-white/[0.03]"}`}
                                  style={{ left: session.loop.start * zoom, width: (session.loop.end - session.loop.start) * zoom, height: session.tracks.length * LANE_H + extraH }} />}
            {razorMode && onRazor && (
              <div data-razor-capture className="absolute inset-0 z-20 cursor-crosshair touch-none" aria-label="Razor: drag across tracks and time to mark an area"
                   onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); razorBox.current = e.currentTarget.getBoundingClientRect(); const t = razorT(e); setRz({ t0: t, t1: t, y0: e.clientY, y1: e.clientY }); }}
                   onPointerMove={(e) => { if (rz) setRz({ ...rz, t1: razorT(e), y1: e.clientY }); }}
                   onPointerUp={() => { const d = rzDraft; setRz(null); if (d) onRazor(d.end - d.start >= 0.02 && d.trackIds.length ? d : null); }}
                   onPointerCancel={() => setRz(null)} />
            )}
            <Playhead position={playhead} zoom={zoom} height={session.tracks.length * LANE_H + extraH} />
          </div>
        </div>
      </div>
    </div>
    </>
  );
}

function endOfSession(session) {
  return session.tracks.reduce((m, t) => regionsOf(t).reduce((mm, r) => Math.max(mm, endOf(r)), m), 0);
}
