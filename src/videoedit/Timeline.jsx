// VideoZ's timeline: track headers on the left, lanes of clips on the right,
// a ruler and a playhead — the Sony Vegas layout. Drag a clip to move it (along
// its track or onto another track of the same kind), drag either edge to trim,
// click empty space or the ruler to move the playhead. Every edit is the
// project's (project.js); this only turns pointer moves into times.
// A finger is not a mouse: a swipe scrolls, a tap selects or moves the playhead, a clip is picked up by holding it, and two fingers zoom.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, AudioLines, Eye, EyeOff, Film, Headphones, Image as ImageIcon, Music, Trash2, Type, Volume2, VolumeX } from "lucide-react";
import { clipsOn, endOf, lenOf, snap, trackKindFor, trackName } from "./project.js";
import { duckLine } from "./Duck.jsx";
import { HOLD_MS, SLOP, edgePush, follow, pinched, scrollFor } from "./touch.js";
import { CaptionLane } from "./Captions.jsx";

const LANE = 54;
const GRIP = 22;
const KIND = {
  video: { Icon: Film, cls: "border-mcz-cyan/70 bg-mcz-cyan/20" },
  image: { Icon: ImageIcon, cls: "border-fuchsia-400/70 bg-fuchsia-400/20" },
  text: { Icon: Type, cls: "border-mcz-gold/70 bg-mcz-gold/20" },
  wave: { Icon: AudioLines, cls: "border-mcz-pink/70 bg-mcz-pink/20" },
  audio: { Icon: Music, cls: "border-emerald-400/70 bg-emerald-400/20" },
};

function tickStep(zoom) {
  for (const s of [0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600]) if (s * zoom >= 60) return s;
  return 900;
}
const coarse = () => typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches;

/** A track's switches, at a size a thumb can press. */
function TrackSheet({ project, tk, onTrack, onClose }) {
  const isVideo = tk.kind === "video", same = project.tracks.filter((x) => x.kind === tk.kind), idx = same.indexOf(tk);
  const b = "re-btn !w-auto min-h-[40px] !px-3 !py-2 text-xs disabled:opacity-40";
  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-[#0c0a16] p-3" role="group" aria-label={trackName(project, tk.id)} data-tour="videoz-track">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">{trackName(project, tk.id)}</p>
        <button className="re-link min-h-[40px] px-2 text-xs" onClick={onClose}>Done</button>
      </div>
      <label className="flex items-center gap-2 text-xs text-white/70">{isVideo ? "Opacity" : "Volume"}
        <input type="range" min={0} max={isVideo ? 100 : 200} value={tk.level} className="min-w-0 flex-1 accent-mcz-cyan" onChange={(e) => onTrack("set", tk.id, { level: Number(e.target.value) })} />
        <span className="w-10 text-right tabular-nums">{tk.level}%</span>
      </label>
      <div className="flex flex-wrap gap-1">
        <button className={`${b} ${tk.mute ? "!border-mcz-ember" : ""}`} aria-pressed={!!tk.mute} onClick={() => onTrack("set", tk.id, { mute: !tk.mute })}>{isVideo ? (tk.mute ? "Hidden" : "Hide") : (tk.mute ? "Muted" : "Mute")}</button>
        <button className={`${b} ${tk.solo ? "!border-mcz-gold" : ""}`} aria-pressed={!!tk.solo} onClick={() => onTrack("set", tk.id, { solo: !tk.solo })}>{isVideo ? "Show only this" : "Hear only this"}</button>
        <button className={b} disabled={idx === 0} onClick={() => onTrack("move", tk.id, -1)}><ArrowUp size={14} /> Up</button>
        <button className={b} disabled={idx === same.length - 1} onClick={() => onTrack("move", tk.id, 1)}><ArrowDown size={14} /> Down</button>
        <button className={`${b} text-mcz-ember`} disabled={isVideo && same.length <= 1} onClick={() => onTrack("remove", tk.id)}><Trash2 size={14} /> Remove</button>
      </div>
    </div>
  );
}

const label = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function Timeline({ project, t, zoom, selected, snapOn, onSelect, onSeek, onClipDrag, onClipDone, onTrack, length, compact = false, playing = false, onZoom }) {
  const HEAD = compact ? 62 : 148;
  const [touch] = useState(coarse), grips = touch || compact;
  const [sheet, setSheet] = useState(null);
  const [held, setHeld] = useState(null);           // the clip a finger has picked up
  const markers = project.markers || [];
  const scroller = useRef(null);
  // One function for the life of the timeline, so the caption lane is not redrawn on every playback tick.
  const latestSeek = useRef(onSeek);
  latestSeek.current = onSeek;
  const seekRef = useRef((x) => latestSeek.current(x)).current;
  const span = Math.max(length + 10, 30);
  const width = span * zoom;
  const step = tickStep(zoom);

  // The playhead stays in sight while it plays, and when something else on the screen moves it.
  useEffect(() => { const el = scroller.current, to = follow(t, zoom, el.scrollLeft, el.clientWidth - HEAD); if (to != null) el.scrollLeft = to; }, [t, playing]); // eslint-disable-line react-hooks/exhaustive-deps
  // Zooming keeps one moment still: the one between two fingers, or the playhead when it is a button.
  const anchor = useRef(null), zoomWas = useRef(zoom), tNow = useRef(t);
  tNow.current = t;
  useLayoutEffect(() => {
    const el = scroller.current, was = zoomWas.current;
    if (was === zoom) return;
    zoomWas.current = zoom;
    const a = anchor.current || { time: tNow.current, x: Math.min(Math.max(tNow.current * was - el.scrollLeft, 0), (el.clientWidth - HEAD) / 2) };
    el.scrollLeft = scrollFor(a.time, a.x, zoom);
  }, [zoom, HEAD]);

  // The browser scrolls a swipe by itself. It is told not to only while a clip is held, or two fingers are down.
  const holding = useRef(false), rest = useRef(null), zoomRef = useRef(zoom), zoomTo = useRef(onZoom);
  zoomRef.current = zoom; zoomTo.current = onZoom;
  const letGo = () => { clearTimeout(rest.current?.timer); rest.current = null; };
  useEffect(() => {
    const el = scroller.current;
    let pinch = null;
    const gap = (e) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    const start = (e) => {
      if (e.touches.length !== 2 || holding.current) return;
      letGo();
      const x = (e.touches[0].clientX + e.touches[1].clientX) / 2 - el.getBoundingClientRect().left - HEAD;
      pinch = { d: gap(e), zoom: zoomRef.current };
      anchor.current = { time: Math.max(0, (el.scrollLeft + x) / zoomRef.current), x };
    };
    const move = (e) => {
      if (holding.current) { if (e.cancelable) e.preventDefault(); return; }
      if (pinch && e.touches.length === 2) { if (e.cancelable) e.preventDefault(); zoomTo.current?.(pinched(pinch.zoom, pinch.d, gap(e))); }
    };
    const end = (e) => { if (e.touches.length < 2) { pinch = null; anchor.current = null; } };
    const menu = (e) => { if (rest.current || holding.current) e.preventDefault(); };
    el.addEventListener("touchstart", start, { passive: true }); el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end); el.addEventListener("touchcancel", end); el.addEventListener("contextmenu", menu);
    return () => { letGo(); el.removeEventListener("touchstart", start); el.removeEventListener("touchmove", move); el.removeEventListener("touchend", end); el.removeEventListener("touchcancel", end); el.removeEventListener("contextmenu", menu); };
  }, [HEAD]);

  /** Follow one pointer until it lifts, or the browser takes it away. */
  const track = (id, onMove, onEnd) => {
    const move = (ev) => { if (ev.pointerId === id) onMove(ev); };
    const up = (ev) => {
      if (ev.pointerId !== id) return;
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
      onEnd();
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
  };

  const timeAt = (clientX) => {
    const box = scroller.current.getBoundingClientRect();
    return Math.max(0, (clientX - box.left - HEAD + scroller.current.scrollLeft) / zoom);
  };
  const trackAt = (clientX, clientY) => {
    const el = document.elementFromPoint(clientX, clientY)?.closest?.("[data-lane]");
    return el?.getAttribute("data-lane") || null;
  };

  // One pointer gesture: move the clip, or trim one edge. The project changes
  // live while dragging and becomes ONE undo step when the pointer lifts.
  const startDrag = (e, c, mode) => {
    onSelect(c.id);
    const el = scroller.current, x0 = e.clientX, from = el.scrollLeft;
    const at0 = c.at, end0 = endOf(c);
    let moved = false, x = x0, y = e.clientY, raf = 0;
    const sn = (v) => (snapOn ? snap(project, v, { except: c.id, playhead: t, tol: 10 / zoom }) : v);
    const apply = () => {
      const dt = (x - x0 + el.scrollLeft - from) / zoom;
      if (mode === "move") {
        // Snap whichever edge is nearer something to snap to.
        let at = Math.max(0, at0 + dt);
        const s1 = sn(at), s2 = sn(at + lenOf(c)) - lenOf(c);
        at = Math.abs(s1 - at) <= Math.abs(s2 - at) ? s1 : s2;
        const lane = trackAt(x, y);
        const tk = project.tracks.find((k) => k.id === lane);
        onClipDrag({ type: "move", id: c.id, at: Math.max(0, at), track: tk && tk.kind === trackKindFor(c.kind) ? lane : undefined });
      } else {
        onClipDrag({ type: "trim", id: c.id, edge: mode, time: sn(mode === "start" ? at0 + dt : end0 + dt) });
      }
    };
    // Held at the edge of the lanes, they move along under it.
    const push = () => {
      const box = el.getBoundingClientRect(), by = moved ? edgePush(x, box.left + HEAD, box.right) : 0;
      if (by) { const was = el.scrollLeft; el.scrollLeft += by; if (el.scrollLeft !== was) apply(); }
      raf = requestAnimationFrame(push);
    };
    raf = requestAnimationFrame(push);
    track(e.pointerId, (ev) => {
      x = ev.clientX; y = ev.clientY;
      if (!moved && Math.abs(x - x0) < 3 && Math.abs(y - e.clientY) < 12) return;
      moved = true;
      apply();
    }, () => { cancelAnimationFrame(raf); holding.current = false; setHeld(null); onClipDone(moved); });
  };
  const grab = (e, c, mode) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    if (e.pointerType !== "touch" || mode !== "move") { e.preventDefault(); if (e.pointerType === "touch") holding.current = true; startDrag(e, c, mode); return; }
    letGo();
    const at = { clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId };
    const mine = rest.current = { timer: setTimeout(() => { if (rest.current !== mine) return; rest.current = null; holding.current = true; setHeld(c.id); navigator.vibrate?.(12); startDrag(at, c, mode); }, HOLD_MS) };
    track(e.pointerId, (ev) => { if (rest.current === mine && Math.hypot(ev.clientX - at.clientX, ev.clientY - at.clientY) > SLOP) letGo(); }, () => { if (rest.current === mine) letGo(); });
  };

  // The ruler scrubs with anything. An empty lane scrubs with a mouse; under a finger it scrolls, and a tap puts the playhead there.
  const scrub = (e) => {
    if (e.button !== 0) return;
    onSeek(timeAt(e.clientX));
    track(e.pointerId, (ev) => onSeek(timeAt(ev.clientX)), () => {});
  };
  const laneDown = (e) => { if (e.pointerType !== "touch") scrub(e); };
  const byTouch = (e) => (e.nativeEvent.pointerType || "") === "touch";

  const videoCount = project.tracks.filter((x) => x.kind === "video").length;

  const sheetTrack = compact && project.tracks.find((x) => x.id === sheet);

  return (
    <div className="space-y-2">
    <div ref={scroller} data-tour="videoz-timeline" className="relative isolate overflow-x-auto rounded-xl border border-white/10 bg-black/40 select-none"
         style={{ touchAction: "pan-x pan-y", WebkitTouchCallout: "none", overscrollBehaviorX: "contain" }}>
      <div style={{ width: HEAD + width }} className="relative">
        {/* Ruler */}
        <div className={`sticky top-0 z-20 flex border-b border-white/10 bg-black/70 ${grips ? "h-9" : "h-6"}`}>
          <div style={{ width: HEAD }} className="sticky left-0 z-30 shrink-0 bg-black/90 px-2 text-[10px] leading-6 text-white/55">Tracks</div>
          <div className="relative cursor-pointer" style={{ width, touchAction: "none" }} onPointerDown={scrub} data-ruler="">
            {Array.from({ length: Math.ceil(span / step) + 1 }, (_, i) => i * step).map((s) => (
              <span key={s} className="absolute top-0 h-full border-l border-white/15 pl-1 text-[10px] text-white/60" style={{ left: s * zoom }}>{label(s)}</span>
            ))}
            {markers.map((m) => (
              <button key={m.id} type="button" title={`${m.name} · ${label(m.t)} — go there`} aria-label={`Marker ${m.name}`}
                className="absolute top-0 z-10 flex h-full -translate-x-px items-start border-l-2 border-mcz-gold text-[9px] leading-none text-mcz-gold"
                style={{ left: m.t * zoom }} onPointerDown={(e) => { e.stopPropagation(); onSeek(m.t); }}>
                <span className="ml-0.5 mt-0.5 max-w-[70px] truncate rounded-sm bg-black/70 px-0.5">{m.name}</span>
              </button>
            ))}
          </div>
        </div>
        {project.captions && (
          <div className="flex h-6 border-b border-white/5">
            <div style={{ width: HEAD }} className="sticky left-0 z-10 shrink-0 border-r border-white/10 bg-[#0c0a16] px-2 text-[11px] font-semibold leading-6">{compact ? "💬" : "💬 Captions"}{project.captions.on ? "" : compact ? " off" : " (not drawn)"}</div>
            <div className="relative" style={{ width }} onPointerDown={laneDown} onClick={(e) => { if (byTouch(e)) onSeek(timeAt(e.clientX)); }}><CaptionLane cues={project.captions.cues} zoom={zoom} onSeek={seekRef} /></div>
          </div>
        )}
        {project.tracks.map((tk) => {
          const isVideo = tk.kind === "video";
          const same = project.tracks.filter((x) => x.kind === tk.kind);
          const idx = same.indexOf(tk);
          const clips = clipsOn(project, tk.id);
          return (
            <div key={tk.id} className={`flex border-b border-white/5 ${isVideo ? "" : "bg-emerald-950/10"}`} style={{ height: LANE }}>
              {compact ? (
                <button type="button" style={{ width: HEAD }} aria-expanded={sheet === tk.id} aria-label={`${trackName(project, tk.id)} settings`} onClick={() => setSheet(sheet === tk.id ? null : tk.id)}
                  className={`sticky left-0 z-10 flex shrink-0 flex-col items-start justify-center gap-0.5 border-r border-white/10 px-1.5 text-left text-[11px] font-semibold ${sheet === tk.id ? "bg-[#241c3d]" : "bg-[#0c0a16]"}`}>
                  <span className={tk.mute ? "text-white/40 line-through" : ""}>{trackName(project, tk.id)}</span>
                  <span className="flex items-center gap-1 text-[9px] text-white/60">
                    {isVideo ? <Film size={11} className="text-mcz-cyan" /> : <Headphones size={11} className="text-emerald-300" />}
                    {tk.solo ? "only" : tk.level !== 100 ? `${tk.level}%` : "⚙"}{tk.duck?.by?.length > 0 && ` ↓${tk.duck.db}`}
                  </span>
                </button>
              ) : <div style={{ width: HEAD }} className="sticky left-0 z-10 flex shrink-0 flex-col justify-center gap-1 border-r border-white/10 bg-[#0c0a16] px-2">
                <div className="flex items-center gap-1 text-[11px] font-semibold">
                  {isVideo ? <Film size={11} className="text-mcz-cyan" /> : <Headphones size={11} className="text-emerald-300" />}
                  {trackName(project, tk.id)}
                  {tk.duck?.by?.length > 0 && <span title={duckLine(project, tk)} className="rounded bg-mcz-cyan/20 px-1 text-[9px] text-mcz-cyan">↓{tk.duck.db}</span>}
                </div>
                <div className="flex items-center gap-1">
                  <button title={tk.mute ? "Unmute" : "Mute"} aria-pressed={tk.mute} onClick={() => onTrack("set", tk.id, { mute: !tk.mute })}
                    className={`rounded px-1 text-[10px] ${tk.mute ? "bg-mcz-ember/40" : "bg-white/10"}`}>
                    {isVideo ? (tk.mute ? <EyeOff size={10} /> : <Eye size={10} />) : (tk.mute ? <VolumeX size={10} /> : <Volume2 size={10} />)}
                  </button>
                  <button title="Solo — only soloed tracks of this kind play" aria-pressed={tk.solo} onClick={() => onTrack("set", tk.id, { solo: !tk.solo })}
                    className={`rounded px-1 text-[10px] font-bold ${tk.solo ? "bg-mcz-gold/50 text-black" : "bg-white/10"}`}>S</button>
                  <input type="range" min={0} max={isVideo ? 100 : 200} value={tk.level} aria-label={isVideo ? "Track opacity" : "Track volume"}
                    title={`${isVideo ? "Opacity" : "Volume"} ${tk.level}%`} className="w-12 accent-mcz-cyan"
                    onChange={(e) => onTrack("set", tk.id, { level: Number(e.target.value) })} />
                  <button title="Move up" disabled={idx === 0} onClick={() => onTrack("move", tk.id, -1)} className="text-white/50 disabled:opacity-20"><ArrowUp size={10} /></button>
                  <button title="Move down" disabled={idx === same.length - 1} onClick={() => onTrack("move", tk.id, 1)} className="text-white/50 disabled:opacity-20"><ArrowDown size={10} /></button>
                  <button title="Remove track" disabled={isVideo && videoCount <= 1} onClick={() => onTrack("remove", tk.id)} className="text-white/55 hover:text-mcz-ember disabled:opacity-20"><Trash2 size={10} /></button>
                </div>
              </div>}
              <div data-lane={tk.id} className="relative" style={{ width }} onPointerDown={laneDown} onClick={(e) => { if (byTouch(e)) { onSelect(null); onSeek(timeAt(e.clientX)); } }}>
                {clips.map((c) => {
                  const K = KIND[c.kind];
                  const left = c.at * zoom, w = Math.max(6, lenOf(c) * zoom);
                  const sel = selected === c.id;
                  return (
                    <div key={c.id} data-lane={tk.id}
                      className={`absolute top-1 bottom-1 overflow-hidden rounded-md border text-[10px] ${K.cls} ${sel ? "ring-2 ring-white" : ""} ${held === c.id ? "scale-y-110 opacity-90 shadow-lg shadow-black" : ""}`}
                      style={{ left, width: w, cursor: "grab" }} data-clip={c.id}
                      onPointerDown={(e) => grab(e, c, "move")} onClick={(e) => { e.stopPropagation(); if (byTouch(e)) onSelect(c.id); }}
                      title={`${c.name || c.text || c.kind} · ${lenOf(c).toFixed(1)}s`}>
                      <div className="flex items-center gap-1 truncate px-2 pt-1 font-semibold">
                        <K.Icon size={10} className="shrink-0" />
                        <span className="truncate">{c.kind === "text" ? c.text || "Title" : c.kind === "wave" ? "Visualizer" : c.name || c.kind}{c.lost ? " · file missing" : ""}</span>
                        {c.lip?.on && <span title="Lip-synced">👄</span>}
                        {c.speed !== 1 && <span className="text-white/60">{c.speed}×</span>}
                      </div>
                      {c.filter !== "none" && <div className="truncate px-2 text-white/55">{c.filter}</div>}
                      {/* Fades, drawn as the ramp Vegas draws. */}
                      {c.fadeIn > 0 && <div className="pointer-events-none absolute left-0 top-0 h-full bg-gradient-to-r from-black/50 to-transparent" style={{ width: c.fadeIn * zoom }} />}
                      {(c.keys || []).map((k, i) => (
                        <span key={i} className="pointer-events-none absolute bottom-0.5 h-2 w-2 -translate-x-1 rotate-45 border border-black/60 bg-white" title={`Keyframe at ${k.t.toFixed(1)}s`}
                          style={{ left: k.t * zoom }} />
                      ))}
                      {c.fadeOut > 0 && <div className="pointer-events-none absolute right-0 top-0 h-full bg-gradient-to-l from-black/50 to-transparent" style={{ width: c.fadeOut * zoom }} />}
                      {!grips && <div className="absolute left-0 top-0 h-full w-2 cursor-ew-resize hover:bg-white/30" onPointerDown={(e) => grab(e, c, "start")} aria-label="Trim start" />}
                      {!grips && <div className="absolute right-0 top-0 h-full w-2 cursor-ew-resize hover:bg-white/30" onPointerDown={(e) => grab(e, c, "end")} aria-label="Trim end" />}
                    </div>
                  );
                })}
                {/* A finger needs more than a clip's edge to hold: the picked clip wears a grip outside each end. */}
                {grips && !held && clips.filter((c) => c.id === selected).flatMap((c) => [["start", Math.max(0, c.at * zoom - GRIP), "Trim start"], ["end", Math.max(c.at * zoom - GRIP + GRIP * 2, endOf(c) * zoom), "Trim end"]].map(([mode, left, name]) => (
                  <div key={`${c.id}-${mode}`} data-grip={mode} aria-label={name} onPointerDown={(e) => grab(e, c, mode)} onClick={(e) => e.stopPropagation()}
                    className={`absolute inset-y-1 z-[5] flex cursor-ew-resize items-center justify-center bg-white text-black ${mode === "start" ? "rounded-l-md" : "rounded-r-md"}`} style={{ left, width: GRIP, touchAction: "none" }}>
                    <span className="h-5 w-0.5 rounded bg-black/60" />
                  </div>
                )))}
              </div>
            </div>
          );
        })}
        {/* Playhead */}
        <div className="pointer-events-none absolute top-0 z-20 h-full w-px bg-mcz-ember" style={{ left: HEAD + t * zoom }}>
          <div className="-ml-1.5 h-2 w-3 rounded-b bg-mcz-ember" />
        </div>
      </div>
    </div>
      {sheetTrack && <TrackSheet project={project} tk={sheetTrack} onTrack={onTrack} onClose={() => setSheet(null)} />}
    </div>
  );
}
