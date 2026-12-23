// Ducking: an audio track (usually the music) lowers itself while chosen tracks (usually the voice) have a clip.
// The model is project.js (`duckGain`); this only states it, before anything is pressed, and edits the setting.
import { DUCK_DB, DUCK_EASE, clipsOn, setDuck, trackName } from "./project.js";

export const DUCK_NOTE = "It follows where the clips are, not what is said inside them, so a quiet stretch of a clip still lowers the music. "
  + "Preview and export use the same dip. Free, on this device, and nothing about the clips changes.";

/** One sentence for a track's setting, or "" when it ducks for nothing. */
export function duckLine(project, tk) {
  const d = tk.duck;
  if (!d?.by?.length) return "";
  const names = d.by.filter((id) => project.tracks.some((t) => t.id === id)).map((id) => trackName(project, id));
  if (!names.length) return "";
  return `${trackName(project, tk.id)} drops ${d.db} dB under ${names.join(" and ")}, easing over ${d.ease}s`;
}

export default function DuckPanel({ project, onChange }) {
  const audio = project.tracks.filter((t) => t.kind === "audio");
  if (!audio.length) return null;
  const apply = (tk, patch) => onChange((p) => {
    const cur = p.tracks.find((t) => t.id === tk.id)?.duck || { by: [], db: DUCK_DB.default, ease: DUCK_EASE.default };
    return setDuck(p, tk.id, { ...cur, ...patch });
  });
  return (
    <details className="neon-frame p-3 text-xs" data-tour="videoz-duck">
      <summary className="cursor-pointer text-sm font-semibold">🎚 Lower the music under a voice (ducking) · free</summary>
      <p className="mt-2 text-white/65">{DUCK_NOTE}</p>
      <ul className="mt-2 space-y-3">
        {audio.map((tk) => {
          const others = project.tracks.filter((t) => t.id !== tk.id);
          const d = tk.duck;
          const on = (id) => !!d?.by?.includes(id);
          const line = duckLine(project, tk);
          return (
            <li key={tk.id} className="space-y-1.5 rounded-lg border border-white/10 p-2">
              <div className="font-semibold">{trackName(project, tk.id)} <span className="font-normal text-white/55">— lowers while these have a clip:</span></div>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {others.map((o) => {
                  const n = clipsOn(project, o.id).length;
                  return (
                    <label key={o.id} className="flex items-center gap-1">
                      <input type="checkbox" checked={on(o.id)}
                        onChange={() => apply(tk, { by: on(o.id) ? d.by.filter((x) => x !== o.id) : [...(d?.by || []), o.id] })} />
                      {trackName(project, o.id)} <span className="text-white/45">({n} clip{n === 1 ? "" : "s"})</span>
                    </label>
                  );
                })}
              </div>
              {d?.by?.length > 0 && (
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-1">Drop by
                    <input type="range" min={DUCK_DB.min} max={DUCK_DB.max} value={d.db} className="w-24 accent-mcz-cyan" aria-label="Drop in decibels"
                      onChange={(e) => apply(tk, { db: Number(e.target.value) })} />
                    <span className="tabular-nums text-mcz-cyan">−{d.db} dB</span>
                  </label>
                  <label className="flex items-center gap-1">Ease
                    <input type="range" min={DUCK_EASE.min * 10} max={DUCK_EASE.max * 10} value={Math.round(d.ease * 10)} className="w-24 accent-mcz-cyan" aria-label="Easing in seconds"
                      onChange={(e) => apply(tk, { ease: Number(e.target.value) / 10 })} />
                    <span className="tabular-nums">{d.ease}s</span>
                  </label>
                  <button className="re-link" onClick={() => onChange((p) => setDuck(p, tk.id, null))}>Turn off</button>
                </div>
              )}
              <p className="text-white/60">{line || "Off — tick a track above to lower this one under it."}</p>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
