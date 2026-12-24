// VideoZ's captions: bring in an SRT or VTT file, tap your lyrics in to the song, or type them; then take the file out.
// The timing, the files and the drawing are captions.js. This states what each control does before it is pressed.
import { memo, useRef, useState } from "react";
import { Download, Plus, Upload, X } from "lucide-react";
import {
  CUE_TEXT_MAX, FILE_MAX, LOOKS, MAX_CUES, SIZES, SPOTS, addCueAt, captionAt, cueProblem, cuesFromTaps, cuesOf, cuesPastEnd, importLine, placeCues,
  readCaptionFile, readTime, removeCue, setCaptions, shiftCaptions, showTime, tap, tapLines, tappedLines, toSrt, toVtt, updateCue,
} from "./captions.js";

const PAGE = 40;

/** The captions on the timeline: press one to go to it. Drawn once per change, not once per playback tick. */
export const CaptionLane = memo(function CaptionLane({ cues, zoom, onSeek }) {
  return cues.map((q) => (
    <button key={q.id} type="button" title={`${showTime(q.start)} — ${q.text}`} onPointerDown={(e) => { e.stopPropagation(); onSeek(q.start); }}
      className="absolute bottom-0.5 top-0.5 truncate rounded border border-white/40 bg-white/15 px-1 text-left text-[10px] leading-4"
      style={{ left: q.start * zoom, width: Math.max(3, (q.end - q.start) * zoom) }}>{q.text}</button>
  ));
});

const Row = memo(function Row({ q, active, onSeek, onSave, onRemove }) {
  const [bad, setBad] = useState("");
  const save = (patch, el, was) => {
    const why = cueProblem({ ...q, ...patch });
    setBad(why);
    if (why) { el.value = was; return; }
    onSave(q.id, patch);
  };
  const time = (k, label) => (
    <input key={q[k]} defaultValue={showTime(q[k])} aria-label={`${label} of the caption at ${showTime(q.start)}`} className="neon-input !w-20 !py-1 text-xs tabular-nums"
      onBlur={(e) => { const v = readTime(e.target.value); if (e.target.value !== showTime(q[k])) save({ [k]: v }, e.target, showTime(q[k])); }} />
  );
  return (
    <li className={`rounded-lg border p-2 ${active ? "border-mcz-cyan bg-mcz-cyan/10" : "border-white/10"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <button className="re-link" onClick={() => onSeek(q.start)} title="Go to this caption">Go</button>
        {time("start", "Start")}<span className="text-white/50">to</span>{time("end", "End")}
        <button className="ml-auto p-1 text-white/55 hover:text-mcz-ember" aria-label={`Delete the caption ${q.text}`} onClick={() => onRemove(q.id)}><X size={14} /></button>
      </div>
      <textarea key={q.text} rows={q.text.includes("\n") ? 2 : 1} defaultValue={q.text} maxLength={CUE_TEXT_MAX} aria-label={`Words of the caption at ${showTime(q.start)}`}
        className="neon-input mt-1.5 !py-1 text-sm" onBlur={(e) => { if (e.target.value !== q.text) save({ text: e.target.value }, e.target, q.text); }} />
      {bad && <p role="alert" className="mt-1 text-mcz-ember">{bad}</p>}
    </li>
  );
});

/** Paste the words, press play, tap as each line starts. */
function TapAlong({ playing, canPlay, getTime, onPlay, onSeek, onKeep }) {
  const [words, setWords] = useState("");
  const [taps, setTaps] = useState(null);      // null until started
  const lines = tapLines(words);
  if (!taps) {
    return (
      <div className="space-y-2">
        <p className="text-white/65">Paste your lyrics, one caption per line. Play the video from the playhead and tap as each line starts. Lines like [Chorus] are left out.</p>
        <textarea className="neon-input text-sm" rows={4} value={words} onChange={(e) => setWords(e.target.value)} aria-label="Words to tap in" placeholder={"First line\nSecond line"} />
        <button className="neon-btn-primary !w-auto px-4" disabled={!lines.length || !canPlay} onClick={() => { setTaps([]); if (!playing) onPlay(); }}>
          Start tapping {lines.length ? `${lines.length} line${lines.length === 1 ? "" : "s"}` : ""} · free
        </button>
        {!canPlay && <p className="text-white/55">Add your song or video first, so there is something to tap along to.</p>}
      </div>
    );
  }
  const n = tappedLines(taps);
  const on = taps.length && !taps.at(-1).clear ? lines[n - 1] : "";
  const back = () => { const last = taps.at(-1); setTaps(taps.slice(0, -1)); onSeek(Math.max(0, last.t - 2)); };
  return (
    <div className="space-y-2">
      <p className="min-h-[1.5rem] text-sm">{on ? <>On screen: <b>{on}</b></> : <span className="text-white/50">Nothing on screen</span>}</p>
      <button className="neon-btn-primary !py-5 text-base" disabled={n >= lines.length || !playing} onClick={() => setTaps(tap(taps, getTime()))}>
        {n < lines.length ? `Tap: ${lines[n]}` : "Every line is in"}
      </button>
      <div className="flex flex-wrap items-center gap-2">
        <button className="re-btn !w-auto px-3" onClick={onPlay}>{playing ? "Pause" : "Play"}</button>
        <button className="re-btn !w-auto px-3" disabled={!on || !playing} onClick={() => setTaps(tap(taps, getTime(), true))}>Clear the screen</button>
        <button className="re-btn !w-auto px-3" disabled={!taps.length || playing} title="Pause first" onClick={back}>Back one tap</button>
        <span className="text-white/55">{n} of {lines.length}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button className="neon-btn-primary !w-auto px-4" disabled={!n} onClick={() => { if (playing) onPlay(); onKeep(cuesFromTaps(lines, taps)); setTaps(null); setWords(""); }}>Keep these {n} caption{n === 1 ? "" : "s"}</button>
        <button className="re-link" onClick={() => { if (playing) onPlay(); setTaps(null); }}>Stop, keep none</button>
      </div>
      <p className="text-white/55">Captions already on that stretch are replaced. Undo brings them back.</p>
    </div>
  );
}

function saveFile(text, name, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export default function CaptionsPanel({ project, t, length, playing, getTime, onChange, onSeek, onPlay, name = "captions" }) {
  const [msg, setMsg] = useState(null);        // { text, bad }
  const [open, setOpen] = useState(0);         // how many rows are listed
  const [by, setBy] = useState("0.5");
  const c = project.captions, cues = cuesOf(project);
  const now = captionAt(c ? { captions: { ...c, on: true } } : null, t);
  // Stable handlers, so the rows of a long file are not redrawn on every playback tick.
  const fns = useRef({});
  fns.current = { onChange, onSeek };
  const stable = useRef({
    seek: (x) => fns.current.onSeek(x),
    save: (id, patch) => fns.current.onChange((p) => updateCue(p, id, patch)),
    remove: (id) => fns.current.onChange((p) => removeCue(p, id)),
  }).current;

  const onFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > FILE_MAX) { setMsg({ bad: true, text: "That file is too big to be captions." }); return; }
    const r = readCaptionFile(await f.text());
    if (!r.cues.length) { setMsg({ bad: true, text: "No captions in that file. VideoZ reads .srt and .vtt." }); return; }
    if (cues.length && !window.confirm(`Replace the ${cues.length} caption${cues.length === 1 ? "" : "s"} here with ${r.cues.length} from this file? Undo brings them back.`)) return;
    onChange((p) => setCaptions(p, { cues: r.cues, on: true }));
    setMsg({ text: importLine(r) });
  };
  const add = () => {
    let id = null;
    onChange((p) => { const r = addCueAt(p, getTime()); id = r.id; return r.project; });
    setMsg(id ? { text: `Added at ${showTime(getTime())}. Type its words below.` } : { bad: true, text: `A video holds up to ${MAX_CUES} captions.` });
  };
  const shift = (dir) => {
    const v = readTime(by);
    if (Number.isNaN(v)) { setMsg({ bad: true, text: "Write how far as seconds, like 0.5." }); return; }
    onChange((p) => shiftCaptions(p, dir * v));
  };
  const style = (patch) => onChange((p) => setCaptions(p, patch));
  const past = cuesPastEnd(project, length);
  // The list opens where the playhead is, so a long file is not a scroll from the top.
  const at = Math.max(0, cues.findIndex((q) => q.end > t));
  const [from, setFrom] = useState(0);
  const first = Math.min(from, Math.max(0, cues.length - 1));
  const shown = open ? cues.slice(first, first + open) : cues.slice(0, PAGE);

  return (
    <details className="neon-frame p-3 text-xs" data-tour="videoz-captions">
      <summary className="cursor-pointer text-sm font-semibold">💬 Captions &amp; lyrics{cues.length ? ` (${cues.length})` : ""} · free</summary>
      <div className="mt-2 space-y-3">
        <p className="text-white/65">Free, on this device. Captions follow the video's clock, not a clip, so they stay where they are when you move clips.</p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="re-btn !w-auto cursor-pointer px-3"><Upload size={14} /> Open .srt / .vtt
            <input type="file" accept=".srt,.vtt,text/vtt,application/x-subrip" className="hidden" onChange={onFile} />
          </label>
          <button className="re-btn !w-auto px-3" onClick={add}><Plus size={14} /> Caption at playhead</button>
          {cues.length > 0 && (
            <>
              <button className="re-btn !w-auto px-3" onClick={() => saveFile(toSrt(cues), `${name}.srt`, "application/x-subrip")}><Download size={14} /> .srt</button>
              <button className="re-btn !w-auto px-3" onClick={() => saveFile(toVtt(cues), `${name}.vtt`, "text/vtt")}><Download size={14} /> .vtt</button>
            </>
          )}
        </div>
        {msg && <p role={msg.bad ? "alert" : "status"} className={msg.bad ? "text-mcz-ember" : "text-emerald-300"}>{msg.text}</p>}

        <details className="rounded-lg border border-white/10 p-2">
          <summary className="cursor-pointer font-semibold">🎤 Tap your lyrics in</summary>
          <div className="mt-2"><TapAlong playing={playing} canPlay={length > 0} getTime={getTime} onPlay={onPlay} onSeek={onSeek}
            onKeep={(q) => { onChange((p) => placeCues(p, q)); setMsg({ text: `${q.length} caption${q.length === 1 ? "" : "s"} timed.` }); }} /></div>
        </details>

        {c && (
          <>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={c.on} onChange={(e) => style({ on: e.target.checked })} />
              Draw them on the video <span className="text-white/55">— untick to export a clean video and upload the .srt beside it</span>
            </label>
            <div className="flex flex-wrap items-center gap-3">
              {[["size", "Size", Object.entries(SIZES).map(([k, s]) => [k, s.label])], ["at", "Place", Object.entries(SPOTS)], ["look", "Look", Object.entries(LOOKS)]].map(([k, label, opts]) => (
                <label key={k} className="flex items-center gap-1">{label}
                  <select className="neon-input !w-auto !py-1 text-xs" data-nomemo="true" value={c[k]} onChange={(e) => style({ [k]: e.target.value })}>
                    {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </label>
              ))}
              <label className="flex items-center gap-1">Colour
                <input type="color" key={c.color} defaultValue={c.color} aria-label="Caption colour" className="h-7 w-9 rounded border border-white/20 bg-transparent" onBlur={(e) => { if (e.target.value !== c.color) style({ color: e.target.value }); }} />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              Move them all
              <button className="re-btn !w-auto px-2" onClick={() => shift(-1)}>Earlier</button>
              <input className="neon-input !w-16 !py-1 text-xs" value={by} onChange={(e) => setBy(e.target.value)} aria-label="Seconds to move by" /> s
              <button className="re-btn !w-auto px-2" onClick={() => shift(1)}>Later</button>
            </div>
            {past > 0 && length > 0 && <p className="text-mcz-gold">{past} caption{past === 1 ? " starts" : "s start"} after the video ends, so {past === 1 ? "it" : "they"} won't show.</p>}
            <ul className="space-y-1.5">
              {shown.map((q) => <Row key={q.id} q={q} active={now?.id === q.id} onSeek={stable.seek} onSave={stable.save} onRemove={stable.remove} />)}
            </ul>
            <div className="flex flex-wrap items-center gap-3">
              {(open ? first + open : PAGE) < cues.length && <button className="re-link" onClick={() => setOpen((open || PAGE) + PAGE)}>Show more ({first + shown.length} of {cues.length})</button>}
              {cues.length > PAGE && <button className="re-link" onClick={() => { setFrom(at); setOpen(PAGE); }}>List from the playhead</button>}
              {first > 0 && <button className="re-link" onClick={() => { setFrom(0); setOpen(0); }}>List from the start</button>}
              <button className="re-link !text-mcz-ember" onClick={() => { if (window.confirm(`Remove all ${cues.length} captions? Undo brings them back.`)) { onChange((p) => setCaptions(p, { cues: [] })); setMsg(null); } }}>Remove all</button>
            </div>
          </>
        )}
      </div>
    </details>
  );
}
