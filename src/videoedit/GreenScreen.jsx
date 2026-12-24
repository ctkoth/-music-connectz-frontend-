// Green screen for the selected clip: turn it on, pick the colour (find it, tap it, or choose it), then three sliders.
// What is matched and how is chroma.js's; this only chooses the numbers.
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { CHROMA, DEFAULT_CHROMA, SCREENS, chromaProblem, edgeColor, patchColor } from "./chroma.js";
import { grabFrame, smallPixels } from "./render.js";
import { endOf, somethingBehind, trackAbove, trackName } from "./project.js";

export default function GreenScreen({ project, clip: c, t, onChange, Slider }) {
  const [frame, setFrame] = useState(null);      // { src, own } the picture being tapped
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const own = useRef(null);                      // a blob address made here, released when it is replaced
  const keep = (src) => { if (own.current) URL.revokeObjectURL(own.current); own.current = src; };
  useEffect(() => () => keep(null), []);

  const on = !!c.chroma;
  const set = (patch) => onChange({ chroma: { ...(c.chroma || DEFAULT_CHROMA), ...patch } });
  const picture = async () => {
    if (c.kind === "image") return c.src;
    const at = Math.min(Math.max(t, c.at), endOf(c));
    const still = await grabFrame(c.src, c.in + (at - c.at) * c.speed);
    keep(still.src);
    return still.src;
  };
  const run = async (fn) => {
    setBusy(true); setMsg("");
    try { await fn(); } catch (e) { setMsg(e.message); } finally { setBusy(false); }
  };
  const find = () => run(async () => {
    const { data, w, h } = await smallPixels(await picture());
    const hex = edgeColor(data, w, h);
    if (hex) { set({ color: hex }); setMsg("Found it from the edges of the picture."); }
    else setMsg("No one strong colour fills the edges of this picture. Tap the screen in the picture instead.");
  });
  const tap = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const fx = (e.clientX - box.left) / box.width, fy = (e.clientY - box.top) / box.height;
    run(async () => {
      const { data, w, h } = await smallPixels(frame);
      set({ color: patchColor(data, w, h, Math.floor(fx * w), Math.floor(fy * h)) });
    });
  };
  const above = trackAbove(project, c.id);
  // On the bottom video track nothing can ever be behind it, so the next step is a track, not a photo.
  const bottom = project.tracks.filter((x) => x.kind === "video").at(-1)?.id === c.track;
  const problem = chromaProblem(c.chroma);

  return (
    <>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={on} onChange={(e) => { setMsg(""); setFrame(null); onChange({ chroma: e.target.checked ? { ...DEFAULT_CHROMA } : null }); }} />
        Take one colour out of this clip
      </label>
      <p className="text-[11px] text-white/55">Free, on your device. The tracks below show through where the colour was.</p>
      {on && (
        <>
          {!somethingBehind(project, c.id) && (
            <div className="space-y-1">
              <p className="text-xs text-mcz-gold">Nothing is behind this clip yet, so the hole is black. Put a photo or video on a lower video track at the same time.</p>
              {above && bottom && (
                <button className="re-btn !w-auto px-2 py-1 text-xs" onClick={() => onChange({ track: above })}
                  title="Same moment, one track higher. Free; Undo puts it back.">⬆ Move this clip to {trackName(project, above)}, then add the background</button>
              )}
              {!above && bottom && <p className="text-xs text-white/60">Add a video track first, so there is one for the background under this clip.</p>}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1 text-xs">
            {SCREENS.map(([hex, label]) => (
              <button key={hex} onClick={() => set({ color: hex })} aria-pressed={c.chroma.color === hex}
                className={`rounded-full border px-2 py-0.5 ${c.chroma.color === hex ? "border-mcz-cyan bg-mcz-cyan/15" : "border-white/15 text-white/60"}`}>{label}</button>
            ))}
            <label className="ml-1 flex items-center gap-1 text-white/60">Colour <input type="color" aria-label="Colour to take out" value={c.chroma.color} onChange={(e) => set({ color: e.target.value })} /></label>
            <button className="re-btn !w-auto px-2 py-1 text-xs" disabled={busy} onClick={find}>🎯 Find the colour</button>
            <button className="re-btn !w-auto px-2 py-1 text-xs" disabled={busy} aria-expanded={!!frame}
              onClick={() => (frame ? setFrame(null) : run(async () => setFrame(await picture())))}>{frame ? "Hide the picture" : "Tap it in the picture"}</button>
            {busy && <Loader2 size={12} className="animate-spin" />}
          </div>
          {frame && (
            <div className="space-y-1">
              <img src={frame} alt="The clip before the colour is taken out. Tap the screen behind the person." onClick={tap} draggable={false}
                className="mx-auto block max-h-56 max-w-full cursor-crosshair rounded-lg" />
              <p className="text-[11px] text-white/55">Tap the screen near the person, where its colour matters most.</p>
            </div>
          )}
          {(problem || msg) && <p role="status" className={`text-xs ${problem ? "text-mcz-gold" : "text-white/60"}`}>{problem || msg}</p>}
          {Object.entries(CHROMA).map(([k, s]) => (
            <div key={k} title={s.hint}>
              <Slider label={s.label} value={c.chroma[k]} min={s.min} max={s.max} unit={s.unit} onChange={(x) => set({ [k]: x })} />
            </div>
          ))}
          <p className="text-[11px] text-white/55">{CHROMA.reach.hint} {CHROMA.soft.hint}</p>
        </>
      )}
    </>
  );
}
