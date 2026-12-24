// Auto-detect the genre once media is attached. Fills the dropdown; never overrides a genre the member
// picked while it was listening, and never counts as their own pick for "usually" (the caller sets it quietly).
import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { GENRES } from "../genres.js";
import { genreClip } from "../genreClip.js";

const OFF_KEY = "mcz_genre_detect_off";
const isOff = () => { try { return localStorage.getItem(OFF_KEY) === "1"; } catch { return false; } };

export default function GenreDetect({ file, genre, onDetect }) {
  const [on, setOn] = useState(() => !isOff());
  const [state, setState] = useState({ kind: "idle" });
  // What the dropdown says now, read when the answer arrives.
  const now = useRef(genre);
  now.current = genre;

  useEffect(() => {
    if (!file || !on) { setState({ kind: "idle" }); return undefined; }
    let stale = false;
    const before = now.current;
    setState({ kind: "listening" });
    (async () => {
      try {
        const clip = await genreClip(file);
        if (stale) return;
        if (!clip) return setState({ kind: "failed", text: "That file is too big to detect from — pick the genre yourself." });
        const form = new FormData();
        form.append("clip", clip, clip.name || "clip.wav");
        const out = await api("/api/economy/genredetect/", { method: "POST", body: form, timeoutMs: 60000 });
        if (stale) return;
        if (!GENRES.includes(out?.genre)) return setState({ kind: "unsure" });
        const changed = now.current !== before;
        if (!changed) onDetect(out.genre);
        setState({ kind: changed ? "suggest" : "set", genre: out.genre });
      } catch (e) {
        if (!stale) setState({ kind: "failed", text: e.message || "Couldn't detect the genre — pick it yourself." });
      }
    })();
    return () => { stale = true; };
    // Once per file: a genre change must not listen again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, on]);

  function toggle(next) {
    setOn(next);
    try { next ? localStorage.removeItem(OFF_KEY) : localStorage.setItem(OFF_KEY, "1"); } catch { /* not remembered */ }
  }

  return (
    <div className="w-full text-[11px] text-white/55" data-tour="genre-detect">
      <label className="flex items-start gap-2">
        <input type="checkbox" className="mt-0.5" checked={on} onChange={(e) => toggle(e.target.checked)} />
        <span>Auto-detect genre when I add audio or video. A short clip is sent to Google's AI and not kept.{" "}
          <span className="text-emerald-300">Free</span></span>
      </label>
      <p role="status" className="mt-0.5">
        {state.kind === "listening" && "Listening for the genre…"}
        {state.kind === "set" && (genre === state.genre ? `Detected ${state.genre}. Change it if that's wrong.` : "")}
        {state.kind === "suggest" && genre !== state.genre && (
          <>Sounds like {state.genre}.{" "}
            <button type="button" className="text-mcz-cyan hover:underline" onClick={() => onDetect(state.genre)}>Use it</button></>
        )}
        {state.kind === "unsure" && "Couldn't tell the genre — pick it yourself."}
        {state.kind === "failed" && state.text}
      </p>
    </div>
  );
}
