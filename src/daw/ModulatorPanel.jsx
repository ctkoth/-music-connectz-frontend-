// Modulator (Trump Toupee): an LFO written into a track's volume or pan lane over a stretch of the song.
// Writing a lane is the same thing as drawing one, so it follows automation's rule: StatZ's (or the free sample).
// Nothing is live: the shape is points on the lane, editable like any others, and the bounce holds it.
import { useState } from "react";
import { StatzSample } from "../components/StatzSample.jsx";
import { PARAMS } from "./automation.js";
import { RATES, SHAPES, lfoPoints } from "./modulator.js";

export default function ModulatorPanel({ tracks, allowed, bpm, songEnd, onWrite, busy }) {
  const [open, setOpen] = useState(false);
  const [trackId, setTrackId] = useState("");
  const [param, setParam] = useState("volume");
  const [shape, setShape] = useState("sine");
  const [beats, setBeats] = useState(4);
  const [depth, setDepth] = useState(3);
  const [bars, setBars] = useState(4);
  const tr = tracks.find((t) => t.id === trackId) || tracks[0];
  const max = param === "pan" ? 1 : 24;
  const d = Math.min(depth, max);
  const to = Math.max(0.5, bars * 4 * (60 / bpm));
  const go = () => { if (tr) onWrite(tr.id, param, lfoPoints(param, { shape, beats, depth: d, from: 0, to, bpm }), 0, to); };
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs" data-tour="daw-modulator">
      <button type="button" className="font-semibold text-white" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        〰️ Modulator {open ? "▴" : "▾"} <span className="font-normal text-white/55">— an LFO on a fader or pan · StatZ</span>
      </button>
      {open && (!allowed ? (
        <div className="mt-2 space-y-1">
          <p className="text-white/60">Writes a wave (sine, triangle, square or saw) into a track's volume or pan lane, in time with the song. It is automation, so it is StatZ's — or try it in the free sample. Drawing a lane by hand is the same.</p>
          <StatzSample what="Modulator" />
        </div>
      ) : (
        <div className="mt-2 space-y-2">
          <p className="text-white/60">Writes points into the lane from bar 1 for the bars you choose, replacing what the lane held in that stretch. They are ordinary points: move or delete them in Tracks, and the bounce plays them. It is not a live modulator and it has no note-triggered sources. Random steps are seeded, so the same settings always write the same steps. Free; nothing leaves the device. Undo puts the lane back.</p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1 text-white/70">Track
              <select className="neon-input !w-auto !py-1" data-nomemo="true" value={tr?.id || ""} onChange={(e) => setTrackId(e.target.value)}>
                {tracks.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
            <label className="flex items-center gap-1 text-white/70">On
              <select className="neon-input !w-auto !py-1" data-nomemo="true" value={param} onChange={(e) => { setParam(e.target.value); setDepth(e.target.value === "pan" ? 0.5 : 3); }}>
                {Object.entries(PARAMS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
            <label className="flex items-center gap-1 text-white/70">Shape
              <select className="neon-input !w-auto !py-1" data-nomemo="true" value={shape} onChange={(e) => setShape(e.target.value)}>
                {SHAPES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
            <label className="flex items-center gap-1 text-white/70">One cycle
              <select className="neon-input !w-auto !py-1" data-nomemo="true" value={beats} onChange={(e) => setBeats(+e.target.value)}>
                {RATES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
            <label className="flex items-center gap-1 text-white/70">Depth ±{param === "pan" ? d.toFixed(2) : `${d} dB`}
              <input type="range" min={param === "pan" ? 0.05 : 0.5} max={max} step={param === "pan" ? 0.05 : 0.5} value={d} onChange={(e) => setDepth(+e.target.value)} /></label>
            <label className="flex items-center gap-1 text-white/70">For
              <select className="neon-input !w-auto !py-1" data-nomemo="true" value={bars} onChange={(e) => setBars(+e.target.value)}>
                {[1, 2, 4, 8, 16, 32].map((n) => <option key={n} value={n}>{n} bar{n === 1 ? "" : "s"}</option>)}</select></label>
            <button type="button" className="re-btn !w-auto px-3" disabled={!tr || busy} onClick={go}>Write into the lane · free</button>
          </div>
        </div>
      ))}
    </div>
  );
}
