// Tempo and meter changes, edited as a list: "from bar 9, 140 BPM, 3/4, glide into it". Bar 1 is the project's own BPM and
// Beats/bar beside this button. The model and every reading of it are tempoMap.js; this only edits the list.
import { useState } from "react";
import Popover from "./Popover.jsx";
import { MAX_TEMPOS, barsBeatsOf, cleanTempos, fmtBpm, removeTempoChange, setTempoChange, tempoAt } from "./tempoMap.js";

export default function TempoMapEditor({ session, playhead = 0, disabled, onCommit, onFollow = null }) {
  const [rect, setRect] = useState(null);
  const list = cleanTempos(session.tempos);
  const hereBar = barsBeatsOf(session, playhead).bar;
  const nextBar = Math.max(2, hereBar === 1 ? 2 : hereBar);
  const add = () => onCommit((s) => setTempoChange(s, nextBar, { bpm: Math.round(tempoAt(s, playhead)), meter: undefined }));
  const set = (bar, patch) => onCommit((s) => setTempoChange(s, bar, patch));
  const move = (from, to) => onCommit((s) => {
    const c = cleanTempos(s.tempos).find((x) => x.bar === from);
    const n = Math.round(Number(to));
    if (!c || !(n >= 2) || n === from) return s;
    return setTempoChange(removeTempoChange(s, from), n, { bpm: c.bpm, meter: c.meter, ramp: !!c.ramp });
  });
  return (
    <>
      <button type="button" data-popover-anchor className="re-btn !w-auto px-2" disabled={disabled} data-tour="daw-tempo-map"
              onClick={(e) => setRect(rect ? null : e.currentTarget.getBoundingClientRect())}
              title="Tempo and meter changes: the song can speed up, slow down, glide, or change beats per bar at any bar. The grid, the click and the bars|beats counter follow them. Free.">
        🎼 Tempo map{list.length ? ` (${list.length})` : ""}
      </button>
      {rect && (
        <Popover rect={rect} onClose={() => setRect(null)} label="Tempo and meter changes" width={360} room={420}>
          <p className="font-semibold">Tempo and meter changes</p>
          {onFollow && (
            <button type="button" className="re-btn mb-2 !w-auto px-2 text-xs" onClick={() => { onFollow(); setRect(null); }}
                    title="For a take played without a click: tracks the player's beat and writes a tempo for each bar, so the grid follows them.">
              🎯 Follow the selected clip <span className="text-white/50">· free · replaces this map · Undo</span>
            </button>
          )}
          <p className="text-white/60">
            Bar 1 is {fmtBpm(session.bpm)} BPM, {session.meter}/4 (the BPM and Beats/bar boxes). Each change starts at a bar. <b>Glide</b> speeds
            up or slows down smoothly over the bars before it instead of jumping. The grid, Snap, the click, the count-in and the counter follow
            the map. Recordings stay where they were played — a tempo change moves the grid, not your audio.
          </p>
          {list.length === 0 && <p className="text-white/50">No changes yet: the whole song is one tempo.</p>}
          {list.map((c) => (
            <div key={c.bar} className="flex flex-wrap items-center gap-1 rounded bg-white/5 p-1.5">
              <label className="flex items-center gap-1">Bar
                <input type="number" min={2} className="neon-input !w-14 !py-0.5" defaultValue={c.bar} aria-label="Bar this change starts at"
                       onBlur={(e) => move(c.bar, e.currentTarget.value)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
              </label>
              <label className="flex items-center gap-1">
                <input type="number" min={30} max={300} step="0.1" className="neon-input !w-16 !py-0.5" value={c.bpm} aria-label="BPM from this bar"
                       onChange={(e) => set(c.bar, { bpm: e.target.value })} /> BPM
              </label>
              <label className="flex items-center gap-1">
                <input type="number" min={1} max={12} className="neon-input !w-12 !py-0.5" value={c.meter} aria-label="Beats per bar from this bar"
                       onChange={(e) => set(c.bar, { meter: e.target.value })} />/4
              </label>
              <label className="flex items-center gap-1" title="Glide into this tempo over the bars before it, instead of jumping at the bar line.">
                <input type="checkbox" checked={!!c.ramp} onChange={(e) => set(c.bar, { ramp: e.target.checked })} /> Glide
              </label>
              <button type="button" className="ml-auto rounded px-1.5 text-white/60 hover:bg-white/10" aria-label={`Remove the change at bar ${c.bar}`}
                      onClick={() => onCommit((s) => removeTempoChange(s, c.bar))}>✕</button>
            </div>
          ))}
          <button type="button" className="re-btn !w-auto px-3" disabled={list.length >= MAX_TEMPOS} onClick={add}>
            + Add a change at bar {nextBar}
          </button>
          <p className="text-white/45">Free, on every plan. Undo takes a change back. Up to {MAX_TEMPOS} changes.</p>
        </Popover>
      )}
    </>
  );
}
