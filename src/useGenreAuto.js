import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api.js";
import { GENRES } from "./genres.js";
import { genreClip } from "./genreClip.js";

// Auto-detect as a choice in the Genre menu. On until the member picks a genre themselves; both choices are remembered on this device.
// `file` is what to listen to, `onDetect` sets the genre without counting it as the member's own pick.
const OFF_KEY = "mcz_genre_detect_off";
const isOff = () => { try { return localStorage.getItem(OFF_KEY) === "1"; } catch { return false; } };

export function useGenreAuto({ file, onDetect, enabled = true }) {
  const [on, setOn] = useState(() => !isOff());
  const [state, setState] = useState({ kind: "idle" });
  const run = useRef(null);          // resolves to the genre heard, or ""
  const tell = useRef(onDetect);
  tell.current = onDetect;
  const live = enabled && on;

  useEffect(() => {
    run.current = null;
    if (!file || !live) { setState({ kind: "idle" }); return undefined; }
    let stale = false;
    const say = (s) => { if (!stale) setState(s); };
    say({ kind: "listening" });
    run.current = (async () => {
      try {
        const clip = await genreClip(file);
        if (stale) return "";
        if (!clip) { say({ kind: "failed", text: "Couldn't read the sound in that file." }); return ""; }
        const form = new FormData();
        form.append("clip", clip, clip.name || "clip.wav");
        const out = await api("/api/economy/genredetect/", { method: "POST", body: form, timeoutMs: 60000 });
        if (stale) return "";
        if (!GENRES.includes(out?.genre)) { say({ kind: "unsure" }); return ""; }
        tell.current(out.genre);
        say({ kind: "set", genre: out.genre });
        return out.genre;
      } catch (e) { say({ kind: "failed", text: e.message }); return ""; }
    })();
    return () => { stale = true; };
  }, [file, live]);

  const choose = useCallback((next) => {
    setOn(next);
    try { next ? localStorage.removeItem(OFF_KEY) : localStorage.setItem(OFF_KEY, "1"); } catch { /* not remembered */ }
  }, []);
  // A genre that came with something (a draft, this week's challenge) stands for this visit; the member's own choice isn't changed.
  const pin = useCallback(() => setOn(false), []);
  // Send was pressed while it is still listening: give it a moment, never hold the take for it.
  const heard = useCallback((ms = 12000) => (run.current
    ? Promise.race([run.current, new Promise((r) => { setTimeout(() => r(""), ms); })]) : Promise.resolve("")), []);
  return { on: live, state, choose, pin, heard };
}
