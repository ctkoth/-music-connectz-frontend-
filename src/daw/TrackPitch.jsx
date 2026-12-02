// A track's pitch, beside its volume: 🎵 ▼ [number] ▲ and how the arrows step — by semitone, or from note to
// note of a major or minor scale (pitchSteps.js). It changes the stem's key with its tempo kept, which is the
// engine the Workspace already had (`transposeTrack`, pitch.js); this is only the control. It is the TRACK's pitch:
// the clips already on it, and anything recorded or dropped on it later (`keepPitch` in the Workspace), so a voice
// track set once to +0.9 comes out shifted every take. Parts of a semitone are allowed; Shift+arrow moves a tenth.
//
// Free, on this device, and said so on the control. The range is the tier's and is stated before it is hit
// (the input's own min and max, and the tooltip), not found out by a refusal. Arrows and typing do not each
// start a render of the audio: they settle for a moment and then ask for the final number ONCE, because moving
// from 0 to +5 should cost one pass, not five.
import { useEffect, useRef, useState } from "react";
import { SCALES, clampPitch, fineNote, fineOk, pitchText, stepPitch } from "./pitchSteps.js";

const SETTLE_MS = 700;

export default function TrackPitch({ name, semis = 0, range, fine = 0.3, left = "", disabled = false, disabledWhy = "", onApply }) {
  const [draft, setDraft] = useState(null);       // the number the arrows or the box have chosen, not yet applied
  const [text, setText] = useState(null);         // what is being typed in the box (null = show the number)
  const [scale, setScale] = useState("semi");
  const [working, setWorking] = useState(false);
  const [limit, setLimit] = useState("");
  const timer = useRef(0);
  const shown = draft ?? semis;
  const blocked = disabled || working;

  useEffect(() => () => clearTimeout(timer.current), []);

  const commit = async (v) => {
    clearTimeout(timer.current);
    if (v === semis) { setDraft(null); return; }
    setWorking(true);
    try { await onApply(v); } finally { setWorking(false); setDraft(null); }
  };
  const settle = (v) => {
    setLimit("");
    setDraft(v);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => commit(v), SETTLE_MS);
  };
  const press = (dir, small) => {
    const v = stepPitch(shown, dir, scale, range, small);
    if (!fineOk(v, fine)) { setLimit(fineNote(fine)); return; }
    settle(v);
  };
  const typed = () => {
    if (text == null) return;
    const raw = String(text).trim();
    setText(null);
    if (raw === "") return;
    const v = clampPitch(raw, range, shown);
    if (!fineOk(v, fine)) { setDraft(null); setLimit(fineNote(fine)); return; }
    if (v !== shown) { settle(v); clearTimeout(timer.current); commit(v); } else setDraft(null);
    if (Math.abs(Math.round(Number(raw))) > range) setLimit(`Your tier moves ±${range}`);   // after settle(), which clears it
  };

  const why = `Pitch for the whole track: ${name} and anything you record or drop on it later, key moved, tempo kept. Whole semitones, or parts of one up to ±${fine} on your plan (Shift+arrow moves 0.1). Up to ±${range} on your tier. Free, on this device${left} — made from the original each time, so 0 gives it back.`;
  const arrow = "rounded bg-white/10 px-1 hover:bg-white/20 disabled:opacity-30 disabled:hover:bg-white/10";
  const downPressed = stepPitch(shown, -1, scale, range, true) === shown;   // fine step: the last tenth before the edge still counts
  const upPressed = stepPitch(shown, 1, scale, range, true) === shown;

  // A fragment, not one wrapping row: the arrows and the number are one tight group that sits right beside the volume's arrows,
  // and the scale choice and the status words are separate items that may wrap beneath, in a header only 190px wide.
  return (
    <>
    <span className="flex flex-nowrap items-center gap-0.5" title={disabled && disabledWhy ? disabledWhy : why} aria-busy={working}>
      <span aria-hidden="true">🎶</span>
      <button type="button" className={arrow} disabled={blocked || downPressed} aria-label={`Lower ${name} pitch`} onClick={(e) => press(-1, e.shiftKey)}>▼</button>
      <input type="number" min={-range} max={range} step={0.1} inputMode="decimal" data-nomemo="true"
             className="w-9 rounded bg-black/40 px-0.5 text-center font-mono tabular-nums outline-none disabled:opacity-50"
             aria-label={`${name} pitch in semitones, from ${-range} to ${range}, parts allowed`}
             disabled={blocked} value={text ?? shown}
             onChange={(e) => setText(e.target.value)} onBlur={typed}
             onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } if (e.key === "Escape") setText(null); }}
             onDoubleClick={() => { if (shown !== 0) { setText(null); settle(0); clearTimeout(timer.current); commit(0); } }} />
      <button type="button" className={arrow} disabled={blocked || upPressed} aria-label={`Raise ${name} pitch`} onClick={(e) => press(1, e.shiftKey)}>▲</button>
    </span>
      <select className="rounded bg-white/10 px-0.5 text-[10px] text-white [color-scheme:dark]" data-nomemo="true"
              aria-label={`${name} pitch step`} title="What an arrow moves: one semitone, or to the next note of a major or minor scale built on the track's own key"
              value={scale} disabled={blocked} onChange={(e) => setScale(e.target.value)}>
        {Object.entries(SCALES).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
      </select>
      {left && !working && draft == null && <span className="shrink-0 whitespace-nowrap text-[10px] text-white/50">{left.replace(" · ", "")}</span>}
      {working && <span className="text-white/55">shifting…</span>}
      {!working && draft != null && draft !== semis && <span className="text-white/55" title="Applies in a moment">{pitchText(draft)}…</span>}
      {limit && <span role="status" className="text-amber-300">{limit}</span>}
    </>
  );
}
