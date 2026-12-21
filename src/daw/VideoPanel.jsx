// The Video window: a picture to score to. Pick a video file and it follows the transport (Play, Stop and every seek), with an offset for where
// the song sits against it. It lives on this device, is never uploaded, never exported with the bounce and changes nothing in the song. Free.
// videoSync.js is the logic (tested); this only holds the <video> and calls it.
import { useEffect, useRef, useState } from "react";
import { OFFSET_MAX, cleanOffset, frameClock, syncAction } from "./videoSync.js";

export default function VideoPanel({ playhead, playing }) {
  const ref = useRef(null);
  const [src, setSrc] = useState(null);
  const [name, setName] = useState("");
  const [offset, setOffset] = useState(0);
  const [sound, setSound] = useState(false);
  const [err, setErr] = useState("");
  const [dur, setDur] = useState(null);
  useEffect(() => () => { if (src) URL.revokeObjectURL(src); }, [src]);
  useEffect(() => {
    const v = ref.current; if (!v || !src) return;
    const a = syncAction({ playhead, offset, duration: dur ?? v.duration, current: v.currentTime, playing });
    if (a.seek != null && Number.isFinite(a.seek)) { try { v.currentTime = a.seek; } catch { /* not seekable yet */ } }
    if (a.play) v.play().catch(() => { /* the browser held it until a tap; the transport's own Play is that tap */ });
    else if (a.pause) v.pause();
  }, [playhead, playing, offset, src, dur]);
  const pick = (e) => {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    if (!/^video\//.test(f.type || "")) { setErr("That is not a video file. Pick an MP4, WebM or MOV."); return; }
    setErr(""); setDur(null); setName(f.name); setSrc(URL.createObjectURL(f));
  };
  return (
    <section className="space-y-2 rounded-xl border border-white/10 bg-black/40 p-3" aria-label="Video" data-tour="daw-video">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold">Video</span>
        <span className="text-white/55">free · stays on this device · not in the bounce · the song is not changed</span>
      </div>
      <label className="re-btn !w-auto inline-block cursor-pointer px-3 py-2 text-xs">
        {src ? "Pick a different video" : "Pick a video to score to"}
        <input type="file" accept="video/*" className="sr-only" onChange={pick} />
      </label>
      {err && <p className="text-xs text-mcz-ember" role="alert">{err}</p>}
      {src ? (
        <>
          <video ref={ref} src={src} muted={!sound} playsInline preload="auto" className="max-h-[320px] w-full rounded-lg bg-black"
                 onLoadedMetadata={(e) => setDur(e.currentTarget.duration)} onError={() => setErr("This browser could not play that video. Try an MP4 (H.264) or WebM.")} />
          <p className="text-[11px] text-white/60">{name}{dur ? ` · ${frameClock(dur)} long` : ""} · playhead {frameClock(playhead)}</p>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-2">Song starts at
              <input type="number" step="0.1" min={-OFFSET_MAX} max={OFFSET_MAX} value={offset} aria-label="Seconds into the video where the song starts" className="neon-input !w-24 !py-1"
                     onChange={(e) => setOffset(cleanOffset(e.target.value))} /> s into the picture
            </label>
            <label className="flex items-center gap-1"><input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> Hear the video's own sound</label>
          </div>
          <p className="text-[10px] text-white/50">The picture follows Play, Stop and every jump of the playhead. Before it begins and after it ends it holds still. Its own sound is off by default so it never doubles the mix.</p>
        </>
      ) : <p className="text-xs text-white/65">Pick a video and use the transport as usual: the picture plays along so you can score to it. Nothing is uploaded.</p>}
    </section>
  );
}
