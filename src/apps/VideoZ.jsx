// VideoZ — a multitrack video editor in the Sony Vegas mould, on the member's
// own device. Videos, photos, titles and audio on as many tracks as they need;
// drag, trim, split, crossfade, filters and FX, picture-in-picture, and (StatZ)
// a photo's mouth lip-synced to a voice. Then export to a real file.
//
// The cost/gain line is the whole price: FREE, because nothing leaves the
// device until Save, and Save counts against storage the member already has.
// Export runs at playback speed — said beside the button before it is pressed,
// with the format the browser will write.
//
// It decides nothing on its own: edits are project.js's, the look is look.js's,
// the drawing is render.js's. This file is wiring and words.
import SelectAllBar from "../components/SelectAllBar.jsx";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AudioLines, Bookmark, ClipboardPaste, Download, FolderOpen, Loader2, Magnet, MoreHorizontal, Pause, Play, Plus, Redo2, Save, SkipBack, Square, Type, Undo2, Upload, X } from "lucide-react";
import { api } from "../api.js";
import { onHandoff } from "../handoff.js";
import { handOff } from "../handoff.js";
import { IconImg } from "../IconImg.jsx";
import Doors from "../components/Doors.jsx";
import { useStatzTrial } from "../components/StatzSample.jsx";
import { loadLimits, TIER_LABEL } from "../limits.js";
import { goToSpot } from "../goto.js";
import { planWords } from "../tierCount.js";
import Timeline from "../videoedit/Timeline.jsx";
import Inspector from "../videoedit/Inspector.jsx";
import DuckPanel from "../videoedit/Duck.jsx";
import CaptionsPanel from "../videoedit/Captions.jsx";
import {
  ASPECTS, MAX_CLIPS, MAX_MARKERS, MAX_SECONDS, addClips, addMarker, addTrack, canAddTrack, blockedReason, clipsOn, clock, closeGaps, defaultTrack, detachAudio, duplicateClip, freezeFrame, freezeProblem,
  kindOfFile, lengthOf, moveClip, moveTrack, newProject, orderByTaken, pasteClip, removeClip, removeMarker, removeTrack, renameMarker, rippleDelete,
  cleanProject, lenOf, setTrack, splitAll, splitClip, stepMarker, trackName, trimClip, uid, updateClip,
} from "../videoedit/project.js";
import { canRecord, createEngine, fetchAsLocal, grabFrame, probeMedia, recordType } from "../videoedit/render.js";
import Shelf from "../videoedit/Shelf.jsx";
import VoiceOver from "../videoedit/VoiceOver.jsx";
import { ZOOM, cleanZoom, fitZoom } from "../videoedit/touch.js";
import { loadSound, onSounds, soundsFor } from "../videoedit/wave.js";
import { idOf, keepFile, listProjects, openProject, pack, removeProject, saveProject, sweepFiles } from "../videoedit/store.js";
import { askToKeep } from "../daw/store.js";
import { presses, watchPresses } from "../daw/press.js";
import { DEFAULT_BOX, loadVoice, onVoices } from "../videoedit/lipsync.js";

const HISTORY = 100;

function kindOfUpload(u) {
  return kindOfFile(u?.content_type);
}

/** Pick from what the member already has on the platform: FileZ uploads and finished Video ConnectZ renders. */
function Library({ onAdd, onClose }) {
  const [files, setFiles] = useState(null);
  const [renders, setRenders] = useState([]);
  const [pick, setPick] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    api("/api/economy/uploads/").then((d) => setFiles((d.uploads || []).filter((u) => kindOfUpload(u) && u.url))).catch((e) => setErr(e.message));
    api("/api/economy/videoz/").then((d) => setRenders((d.works || []).filter((w) => w.status === "done" && w.video_url))).catch(() => {});
  }, []);
  const rows = [
    ...renders.map((w) => ({ key: `r${w.id}`, url: w.video_url, name: w.title || `${w.label} — ${w.prompt.slice(0, 40)}`, kind: "video", from: "Video ConnectZ" })),
    ...(files || []).map((u) => ({ key: `u${u.id}`, url: u.url, name: u.name, kind: kindOfUpload(u), from: "FileZ", taken: Date.parse(u.created_at) || 0 })),
  ];
  const toggle = (k) => setPick((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  const add = async () => {
    setBusy(true); setErr("");
    try {
      // In the order they were ticked — that is the order they land on the track.
      await onAdd(pick.map((k) => rows.find((r) => r.key === k)));
      onClose();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="neon-frame max-h-[85vh] w-full max-w-lg overflow-y-auto p-4" onClick={(e) => e.stopPropagation()}>
        <p className="mb-2 font-semibold">From your files</p>
        <p className="mb-3 text-xs text-white/55">Tick them in the order you want them — that's the order they go onto the track.</p>
        {!files && !err && <p className="text-xs text-white/50"><Loader2 size={12} className="mr-1 inline animate-spin" />Loading…</p>}
        {files && !rows.length && <p className="text-xs text-white/50">No videos, photos or audio in FileZ yet.</p>}
        <SelectAllBar className="mb-2" all={rows.map((r) => r.key)} picked={pick} onChange={setPick} disabled={busy} />
        <ul className="space-y-1">
          {rows.map((r) => (
            <li key={r.key}>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-white/5 px-2 py-1.5 text-xs">
                <input type="checkbox" checked={pick.includes(r.key)} onChange={() => toggle(r.key)} />
                {pick.includes(r.key) && <span className="rounded bg-mcz-cyan/30 px-1 tabular-nums">{pick.indexOf(r.key) + 1}</span>}
                <span className="truncate">{r.name}</span>
                <span className="ml-auto shrink-0 text-white/55">{r.kind} · {r.from}</span>
              </label>
            </li>
          ))}
        </ul>
        {err && <p className="mt-2 text-xs text-mcz-ember">{err}</p>}
        <div className="mt-3 flex gap-2">
          <button className="neon-btn-primary !w-auto px-4" disabled={!pick.length || busy} onClick={add}>
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Add {pick.length || ""}
          </button>
          <button className="re-btn !w-auto px-4" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

export default function VideoZ() {
  const [project, setProjectRaw] = useState(newProject);
  const past = useRef([]);
  const future = useRef([]);
  const dragStart = useRef(null);
  const [, bumpHistory] = useState(0);
  const [selected, setSelected] = useState(null);
  const [t, setT] = useState(0);
  const [zoom, setZoom] = useState(40);
  const [snapOn, setSnapOn] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");          // what a hand-off left on the timeline, said once
  const [lib, setLib] = useState(false);
  const [exp, setExp] = useState(null);        // { t, total } while exporting
  const [result, setResult] = useState(null);  // { url, blob, ext, hiddenSeconds }
  const [saved, setSaved] = useState(null);    // the FileZ upload once saved
  const [storage, setStorage] = useState(null);
  const [muteExport, setMuteExport] = useState(false);
  const canvasRef = useRef(null);
  // The room this screen really has, which beside another app is not the window's.
  const root = useRef(null);
  const [room, setRoom] = useState({ w: 0, top: 0, pin: false });
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = root.current;
    const measure = () => {
      let own = el.parentElement;
      while (own && own !== document.body && !/(auto|scroll)/.test(getComputedStyle(own).overflowY)) own = own.parentElement;
      const pane = own && own !== document.body && own.scrollHeight > own.clientHeight, head = document.querySelector("header.sticky");
      const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--mcz-addr")) || 0;
      setRoom((was) => { const next = { w: el.clientWidth, top: pane ? 0 : (head?.offsetHeight || 0) + bar, pin: window.innerHeight >= 600 }; return Object.keys(next).every((k) => next[k] === was[k]) ? was : next; });
    };
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el); const head = document.querySelector("header.sticky"); if (head) ro?.observe(head);
    window.addEventListener("resize", measure);
    return () => { ro?.disconnect(); window.removeEventListener("resize", measure); };
  }, []);
  const small = room.w > 0 && room.w < 700;
  const engine = useRef(null);
  const tRef = useRef(0);
  const { s: statz } = useStatzTrial();
  // Corey's numbers for every list: tracks, filters and transitions — the server's own (`imagez_layers`).
  // Read from the server (the same served count ImageZ uses); unknown while it loads, nothing guessed.
  const [lim, setLim] = useState(null);
  useEffect(() => { loadLimits().then(setLim).catch(() => {}); }, []);
  const count = lim && "imagez_layers" in lim ? lim.imagez_layers : null;
  const premiumOn = ["premium", "statz", "debug"].includes(lim?.tier) || !!statz?.active;
  const [scaleOut, setScaleOut] = useState(1);
  const tierName = TIER_LABEL[lim?.tier] || "your tier";
  const above = planWords(lim, "imagez_layers");
  const addTrackChecked = (kind) => {
    if (!canAddTrack(project, count)) { setErr(`${tierName} edits with ${count} tracks ${above ? ` (${above})` : ""}.`); return; }
    commit((p) => addTrack(p, kind));
  };
  const lipAllowed = !!(statz?.is_statz || statz?.active);
  const lipAllowedRef = useRef(lipAllowed);
  lipAllowedRef.current = lipAllowed;

  // ---- history: every committed edit is one undo step ----
  // The project lives in a ref as well as state, so an edit never runs inside a
  // state updater (React may run those twice, and history would double up).
  const pRef = useRef(project);
  const put = (next) => { pRef.current = next; setProjectRaw(next); };
  // One press is one step: a dragged slider is one Undo, not one for every value on the way.
  const press = useRef(null);
  if (!press.current) press.current = presses();
  useEffect(() => watchPresses(press.current), []);
  const commit = useCallback((fn) => {
    const p = pRef.current;
    const next = typeof fn === "function" ? fn(p) : fn;
    if (next === p) return p;
    if (!press.current.joins() || !past.current.length) past.current = [...past.current.slice(-HISTORY + 1), p];
    future.current = [];
    bumpHistory((n) => n + 1);
    put(next);
    return next;
  }, []);
  const live = (fn) => {
    if (!dragStart.current) dragStart.current = pRef.current;
    put(fn(pRef.current));
  };
  const settle = (changed) => {
    const start = dragStart.current;
    dragStart.current = null;
    if (changed && start && start !== pRef.current) {
      past.current = [...past.current.slice(-HISTORY + 1), start];
      future.current = [];
      bumpHistory((n) => n + 1);
    }
  };
  const undo = () => {
    press.current.forget();
    if (!past.current.length) return;
    future.current = [pRef.current, ...future.current];
    put(past.current.pop());
    bumpHistory((n) => n + 1);
  };
  const redo = () => {
    press.current.forget();
    if (!future.current.length) return;
    past.current = [...past.current, pRef.current];
    put(future.current.shift());
    bumpHistory((n) => n + 1);
  };

  // ---- kept on this device (store.js) ----
  const [shelf, setShelf] = useState([]);
  const [vid, setVid] = useState(() => ({ id: uid("v"), name: "Untitled video" }));
  const vidRef = useRef(vid);
  const renameTo = (next) => { vidRef.current = next; setVid(next); };
  const [kept, setKept] = useState({ at: 0, saving: false, err: "" });
  const dirty = useRef(false);
  const arrived = useRef(false);                    // something was handed over as this screen opened: it gets a video of its own
  const refresh = () => listProjects().then(setShelf).catch(() => {});
  const keep = useCallback(async () => {
    const p = pRef.current, v = vidRef.current;
    if (!dirty.current || !p.clips.length) return;
    dirty.current = false; setKept((k) => ({ ...k, saving: true }));
    try {
      for (const c of p.clips) if (c.src) await keepFile(c.src);
      let thumb = "";
      try { const s = document.createElement("canvas"), big = canvasRef.current; if (big) { s.width = 112; s.height = Math.round((112 * big.height) / big.width); s.getContext("2d").drawImage(big, 0, 0, s.width, s.height); thumb = s.toDataURL("image/jpeg", 0.6); } } catch { /* no picture on the shelf, then */ }
      await saveProject({ id: v.id, name: v.name.trim() || "Untitled video", project: pack(p, idOf), length: lengthOf(p), thumb, updated: Date.now() });
      if (vidRef.current.id === v.id) setKept({ at: Date.now(), saving: false, err: "" });
      if (!asked.current) { asked.current = true; askToKeep(); }
      refresh();
    } catch (e) { dirty.current = true; setKept({ at: 0, saving: false, err: e?.name === "QuotaExceededError" ? "this device is out of space." : e?.message || "this browser isn't keeping files for this site." }); }
  }, []);
  const asked = useRef(false);
  const openedRef = useRef(null);                   // the project as it was opened: opening one is not an edit of it
  useEffect(() => {
    if (openedRef.current === project) return undefined;
    dirty.current = true;
    const timer = setTimeout(keep, 900);
    return () => clearTimeout(timer);
  }, [project, vid, keep]);
  useEffect(() => {
    const away = () => { if (document.hidden) keep(); };
    window.addEventListener("pagehide", keep); document.addEventListener("visibilitychange", away);
    return () => { window.removeEventListener("pagehide", keep); document.removeEventListener("visibilitychange", away); keep(); };
  }, [keep]);
  const show = (p, v) => { past.current = []; future.current = []; press.current.forget(); openedRef.current = p; dirty.current = false; put(p); renameTo(v); setSelected(null); tRef.current = 0; setT(0); setResult(null); setSaved(null); bumpHistory((n) => n + 1); };
  const openKept = async (id) => {
    await keep(); setBusy("Opening your video…"); setErr("");
    try { const { row, project: p, lost } = await openProject(id); show(cleanProject(p), { id: row.id, name: row.name }); setKept({ at: row.updated, saving: false, err: "" }); if (lost.length) setErr(`${lost.length === 1 ? `“${lost[0]}” isn't` : `${lost.length} files aren't`} on this device any more. Everything else is as you left it.`); }
    catch (e) { setErr(e.message); } finally { setBusy(""); }
  };
  const startNew = async () => { await keep(); show(newProject(), { id: uid("v"), name: "Untitled video" }); setKept({ at: 0, saving: false, err: "" }); };
  useEffect(() => {
    listProjects().then((rows) => { setShelf(rows); if (rows[0] && !arrived.current && !pRef.current.clips.length) openKept(rows[0].id); sweepFiles().catch(() => {}); })
      .catch(() => setKept({ at: 0, saving: false, err: "this browser isn't keeping files for this site (a private window, or blocked site data)." }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- the engine ----
  useEffect(() => {
    engine.current = createEngine(canvasRef.current);
    api("/api/economy/uploads/").then((d) => setStorage(d)).catch(() => {});
    return () => engine.current?.destroy();
  }, []);
  const redraw = useCallback(() => { if (!engine.current?.isPlaying()) engine.current?.drawAt(tRef.current); }, []);
  useEffect(() => {
    engine.current?.setProject(project);
    engine.current?.setLipAllowed(lipAllowed);
    redraw();
  }, [project, lipAllowed, redraw]);
  useEffect(() => onVoices(redraw), [redraw]);
  useEffect(() => onSounds(redraw), [redraw]);
  useEffect(() => { soundsFor(project).forEach(loadSound); }, [project]);
  // Read every voice a lip-synced photo follows, once per file.
  useEffect(() => {
    const lips = project.clips.filter((c) => c.kind === "image" && c.lip?.on);
    if (!lips.length || !lipAllowed) return;
    const sounding = project.clips.filter((c) => c.kind === "video" || c.kind === "audio");
    lips.forEach((c) => (c.lip.source === "mix" ? sounding : sounding.filter((x) => x.id === c.lip.source)).forEach((x) => loadVoice(x.src)));
  }, [project, lipAllowed]);

  const length = lengthOf(project);
  const seek = (x) => {
    const v = Math.max(0, Math.min(x, Math.max(length, 0)));
    tRef.current = v; setT(v);
    if (!engine.current?.isPlaying()) engine.current?.drawAt(v);
  };

  const play = async () => {
    if (playing) { engine.current.stop(); return; }
    if (!length) return;
    const from = tRef.current >= length - 0.05 ? 0 : tRef.current;
    setPlaying(true); setErr("");
    let last = 0;
    try {
      await engine.current.play({
        from,
        onTick: (now) => { tRef.current = now; if (performance.now() - last > 60) { last = performance.now(); setT(now); } },
      });
    } catch (e) { setErr(e.message); }
    setPlaying(false);
    setT(tRef.current);
    redraw();
  };

  // ---- adding media ----
  const addLocal = async (items, opts = {}) => {
    const probed = await Promise.all(items.map(async (it) => {
      const meta = await probeMedia(it.src, it.kind);
      return { ...it, duration: meta.duration, width: meta.width, height: meta.height };
    }));
    commit((p) => addClips(p, probed, opts));
  };
  const onFiles = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    const ok = files.filter((f) => kindOfFile(f.type));
    if (!ok.length) { if (files.length) setErr("VideoZ takes videos, photos and audio files."); return; }
    setBusy("Opening your files…"); setErr("");
    try {
      await addLocal(ok.map((f) => ({ kind: kindOfFile(f.type), name: f.name, src: URL.createObjectURL(f), taken: f.lastModified })));
    } catch (x) { setErr(x.message); } finally { setBusy(""); }
  };
  const addFromLibrary = async (rows) => {
    setBusy("Fetching your files…");
    try {
      const local = [];
      for (const r of rows) {
        const f = await fetchAsLocal(r.url);
        // AnimeZ hands its scenes over with their timing, camera move and subtitle already decided.
        local.push({ kind: r.kind, name: r.name, src: f.src, taken: r.taken || 0,
          ...(r.seconds ? { seconds: r.seconds } : {}), ...(r.motion ? { motion: r.motion } : {}), ...(r.text ? { text: r.text, textAt: "bottom" } : {}),
          ...(r.lip ? { lip: { on: true, source: "mix", box: DEFAULT_BOX } } : {}) });
      }
      await addLocal(local);
    } finally { setBusy(""); }
  };
  // A finished video handed over from Video ConnectZ (or anywhere with an "Edit in VideoZ").
  useEffect(() => onHandoff("videoz", (p) => {
    if (p) arrived.current = true;
    // MangaZ hands over a page's drawn panels in reading order (a motion comic); others hand one file.
    if (Array.isArray(p?.items) && p.items.length) {
      // A clip made for a phone screen (Song map) says so; a project already under way keeps the shape it has.
      if (ASPECTS[p.aspect]) commit((pr) => (pr.clips.length ? pr : { ...pr, aspect: p.aspect }));
      addFromLibrary(p.items.filter((x) => x?.url).map((x) => ({ url: x.url, name: x.name || "Panel", kind: x.kind || "image",
        seconds: x.seconds, motion: x.motion, text: x.text }))).catch((e) => setErr(e.message));
      return;
    }
    if (!p?.url) return;
    // A FaceZ picture from Image ConnectZ or Video ConnectZ, to lip-sync (StatZ): the photo goes in with its mouth
    // following everything audible, and the track goes under it when one was handed over too.
    if (p.lip) {
      const rows = [{ url: p.url, name: p.name || "Your picture", kind: "image", lip: true, seconds: p.seconds || 30 }];
      if (p.audio?.url) rows.push({ url: p.audio.url, name: p.audio.name || "Your track", kind: p.audio.kind || "audio" });
      addFromLibrary(rows).then(() => setNote(lipAllowedRef.current
        ? "Lip-sync is on for your picture. Select it and drag the box onto the closed lips, then add your track if it isn't here yet — the mouth follows the sound."
        : "Your picture is in. Lip-sync is StatZ's (or the free sample): start the sample on the picture's Lip-sync section to switch it on."))
        .catch((e) => setErr(e.message));
      return;
    }
    addFromLibrary([{ url: p.url, name: p.name || "Video", kind: p.kind || "video" }]).catch((e) => setErr(e.message));
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  const addTitle = () => {
    const id = uid();
    commit((p) => addClips(p, [{ id, kind: "text", text: "Your title", seconds: 3 }], { track: defaultTrack(p, "text"), at: tRef.current }));
    setSelected(id);
  };

  // A visualizer runs from the playhead to the end of the video (or half a minute, when there is nothing yet), over everything.
  const addVisualizer = () => {
    const id = uid(), at = tRef.current >= length - 0.5 ? 0 : tRef.current;
    commit((p) => { const top = p.tracks.find((x) => x.kind === "video"), over = clipsOn(p, top.id).length && canAddTrack(p, count) ? addTrack(p, "video") : p; return addClips(over, [{ id, kind: "wave", color: "#22e6ff", seconds: length ? Math.max(1, length - at) : 30 }], { track: over.tracks.find((x) => x.kind === "video").id, at }); });
    setSelected(id);
  };
  const [talking, setTalking] = useState(false);
  const addTalk = async (blob, at) => {
    const src = URL.createObjectURL(blob), { duration } = await probeMedia(src, "audio"), id = uid();
    let next = pRef.current, room = next.tracks.find((x) => x.kind === "audio" && !clipsOn(next, x.id).some((c) => c.at < at + duration && c.at + lenOf(c) > at));
    if (!room && canAddTrack(next, count)) { next = addTrack(next, "audio"); room = next.tracks.filter((x) => x.kind === "audio").at(-1); }
    commit(() => addClips(next, [{ id, kind: "audio", name: "Voice-over", src, duration }], { track: room?.id, at }));
    setSelected(id); seek(at);
    setNote(`Your voice-over is on ${trackName(pRef.current, pRef.current.clips.find((c) => c.id === id)?.track)} from ${clock(at, true)}. To bring the music down under it, open “Lower the music under a voice” below the timeline.`);
  };

  // ---- selection and keys ----
  const sel = project.clips.find((c) => c.id === selected) || null;
  // S cuts the selected clip; with nothing selected it cuts every clip the playhead crosses, as Vegas does.
  const split = () => commit((p) => (sel ? splitClip(p, sel.id, tRef.current) : splitAll(p, tRef.current)));
  const del = () => { if (sel) { commit((p) => removeClip(p, sel.id)); setSelected(null); } };
  const detach = () => {
    if (!sel) return;
    commit((p) => detachAudio(p, sel.id));
    setNote(`Split the sound of “${sel.name || "the clip"}” onto its own audio track. The picture is silent now; Undo puts them back together.`);
  };
  // Freeze frame: the frame comes from the clip's own file at the playhead (never the composed preview), then the project change is one commit.
  const freeze = async (hold) => {
    if (!sel) return;
    const at = tRef.current, why = freezeProblem(project, sel.id, at, hold);
    if (why) { setErr(why); return; }
    setBusy("Grabbing the frame…"); setErr("");
    try {
      const still = await grabFrame(sel.src, sel.in + (at - sel.at) * sel.speed);
      commit((p) => freezeFrame(p, sel.id, at, still, hold));
      setNote(`Held the frame at ${clock(at)} for ${hold} s. The sound pauses for the hold and later clips on this track moved ${hold} s later. Undo puts it back.`);
    } catch (x) { setErr(x.message || "Couldn't grab that frame."); } finally { setBusy(""); }
  };
  const ripple = () => { if (sel) { commit((p) => rippleDelete(p, sel.id)); setSelected(null); } };
  // The clipboard lives in the tab: a copy is the clip as it was when copied (look, keyframes and all).
  const clip = useRef(null);
  const [haveClip, setHaveClip] = useState(false);
  const copy = () => { if (sel) { clip.current = sel; setHaveClip(true); setNote(`Copied “${sel.kind === "text" ? sel.text || "title" : sel.name || sel.kind}”. Move the playhead and press Paste.`); } };
  const paste = () => {
    if (!clip.current) return;
    if (project.clips.length >= MAX_CLIPS) { setErr(`A video holds up to ${MAX_CLIPS} clips.`); return; }
    const before = pRef.current;
    const next = commit((p) => pasteClip(p, clip.current, tRef.current, sel && sel.kind === clip.current.kind ? sel.track : undefined));
    if (next !== before) setSelected(next.clips.at(-1).id);
  };
  const mark = () => commit((p) => addMarker(p, tRef.current));
  const gotoMarker = (dir) => { const m = stepMarker(pRef.current, tRef.current, dir); if (m) seek(m.t); };
  useEffect(() => {
    const key = (e) => {
      // Typing in a box keeps its keys. A slider or tick box does not: a member who has just dragged one and
      // then clicks a clip would otherwise find S, M and Delete dead until they clicked somewhere else.
      if (e.target.closest?.("input:not([type=range]):not([type=checkbox]), textarea, select, [contenteditable]")) return;
      if (e.code === "Space") { e.preventDefault(); play(); }
      else if (!e.ctrlKey && !e.metaKey && (e.key === "s" || e.key === "S")) split();
      else if ((e.key === "Delete" || e.key === "Backspace") && e.shiftKey) ripple();
      else if (e.key === "Delete" || e.key === "Backspace") del();
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") { if (sel) { e.preventDefault(); copy(); } }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") { if (clip.current) { e.preventDefault(); paste(); } }
      else if (!e.ctrlKey && !e.metaKey && (e.key === "m" || e.key === "M")) mark();
      else if (e.key === "[") gotoMarker(-1);
      else if (e.key === "]") gotoMarker(1);
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const onClipDrag = (d) => live((p) => (d.type === "move" ? moveClip(p, d.id, d.at, d.track) : trimClip(p, d.id, d.edge, d.time)));
  const onTrack = (op, id, arg) => {
    if (op === "set") commit((p) => setTrack(p, id, arg));
    else if (op === "move") commit((p) => moveTrack(p, id, arg));
    else if (op === "remove") {
      const n = clipsOn(project, id).length;
      if (n && !window.confirm(`Remove ${trackName(project, id)} and its ${n} clip${n === 1 ? "" : "s"}? Undo brings it back.`)) return;
      commit((p) => removeTrack(p, id));
    }
  };

  // ---- export ----
  const recorder = canRecord();
  const type = useMemo(() => (recorder ? recordType() : ""), [recorder]);
  const blocked = blockedReason(project, { recorder });
  const doExport = async () => {
    if (blocked || exp) return;
    engine.current.stop();
    setResult((r) => { if (r?.url) URL.revokeObjectURL(r.url); return null; });
    setSaved(null); setErr("");
    setExp({ t: 0, total: length });
    engine.current.setMonitor(!muteExport);
    const k = scaleOut === 2 && premiumOn ? 2 : 1;
    if (k === 2) engine.current.setProject({ ...project, exportScale: 2 });
    let last = 0;
    try {
      const out = await engine.current.play({
        from: 0, record: true,
        onTick: (now, total) => { if (performance.now() - last > 200) { last = performance.now(); setExp({ t: now, total }); } },
      });
      if (out) setResult({ ...out, url: URL.createObjectURL(out.blob) });
    } catch (e) { setErr(e.message); }
    engine.current.setMonitor(true);
    if (k === 2) engine.current.setProject(project);
    setExp(null);
    redraw();
  };
  const stamp = () => new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
  const saveToFileZ = async () => {
    if (!result) return;
    setBusy("Saving to FileZ…"); setErr("");
    try {
      const form = new FormData();
      form.append("file", result.blob, `videoz-${stamp()}.${result.ext}`);
      const res = await api("/api/economy/uploads/", { method: "POST", body: form });
      setSaved(res?.upload || null);
      setStorage(res);
    } catch (e) { setErr(e.message); } finally { setBusy(""); }
  };
  const mb = result ? result.blob.size / 1048576 : 0;

  const { w: W, h: H } = ASPECTS[project.aspect];
  const bottomVideo = project.tracks.filter((x) => x.kind === "video").at(-1)?.id;

  const has = project.clips.length > 0;
  const touching = useMemo(() => typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches, []);
  const fitAll = () => setZoom(fitZoom(length, (small ? room.w - 62 : room.w - 148)));
  // One tree whatever the width, in a different order: the engine draws on this canvas, so it is never taken down and put up again.
  const at = (phone, desk) => ({ order: small ? phone : desk });
  const pinned = small && has && room.pin;
  const shapeRow = (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {Object.entries(ASPECTS).map(([k, a]) => (
              <button key={k} onClick={() => commit((p) => ({ ...p, aspect: k }))}
                className={`rounded-full border px-3 py-1 ${project.aspect === k ? "border-mcz-cyan bg-mcz-cyan/15" : "border-white/15 text-white/60"}`}>{a.label}</button>
            ))}
            <button onClick={() => commit((p) => ({ ...p, fit: p.fit === "cover" ? "contain" : "cover" }))} className="rounded-full border border-white/15 px-3 py-1 text-white/70">
              {project.fit === "cover" ? "Fill the frame (crops)" : "Fit whole picture (black bars)"}
            </button>
            <label className="flex items-center gap-1 text-white/60">Fade from black
              <input type="number" min={0} max={10} step={0.5} value={project.fadeIn} className="neon-input w-14 py-0.5 text-xs"
                onChange={(e) => commit((p) => ({ ...p, fadeIn: Math.max(0, Math.min(10, Number(e.target.value) || 0)) }))} />s
            </label>
            <label className="flex items-center gap-1 text-white/60">Fade to black
              <input type="number" min={0} max={10} step={0.5} value={project.fadeOut} className="neon-input w-14 py-0.5 text-xs"
                onChange={(e) => commit((p) => ({ ...p, fadeOut: Math.max(0, Math.min(10, Number(e.target.value) || 0)) }))} />s
            </label>
          </div>
  );

  return (
    <div ref={root} className={small ? "flex flex-col gap-3" : "grid grid-cols-[minmax(0,1fr)_340px] gap-4"} data-small={small ? "1" : "0"}>
      <header className="col-span-2 flex items-center gap-4" style={at(0, 0)}>
        <IconImg icon="videoz.png" alt="VideoZ" className={`${small ? "h-10 w-10 rounded-xl" : "h-16 w-16 rounded-2xl"} shadow-neon`} />
        <div className="min-w-0">
          <h2 className={`font-display font-extrabold text-mcz-cyan ${small ? "text-xl" : "text-3xl"}`}>VideoZ</h2>
          {small && has
            ? <p className="text-xs text-white/60"><span className="text-emerald-300">Free.</span> Nothing leaves your device until you press Save to FileZ.</p>
            : <p className="text-sm text-white/60">A multitrack editor on your device — finished videos, photos, titles and sound, in the order you want, with filters and FX.</p>}
        </div>
      </header>
      {!(small && has) && (
      <p className="col-span-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/70" style={at(1, 1)}>
        <span className="text-emerald-300">Free.</span> Everything runs on your device and nothing is uploaded until you press Save to FileZ
        {storage?.storage_free_mb != null ? <> (counts against your storage — {storage.storage_free_mb >= 1024 ? `${(storage.storage_free_mb / 1024).toFixed(1)} GB` : `${Math.floor(storage.storage_free_mb)} MB`} free)</> : " (counts against your storage)"}.
      </p>
      )}
      <div className="col-span-2 min-w-0" style={at(has ? 8 : 2, 2)}>
      <Shelf name={vid.name} onName={(name) => renameTo({ ...vidRef.current, name })} state={kept} rows={shelf} current={vid.id} busy={!!busy || !!exp || talking} onOpen={openKept} onNew={startNew}
        onRemove={(id) => removeProject(id).then(refresh).catch((e) => setErr(e.message))} />

      </div>

      {/* Add */}
      <div className="col-span-2 flex flex-wrap items-center gap-2" style={at(has ? 6 : 3, 3)} data-tour="videoz-add">
        <label className="neon-btn-primary !w-auto cursor-pointer px-4">
          <Upload size={14} /> Add videos, photos or audio
          <input type="file" multiple accept="video/*,image/*,audio/*" className="hidden" onChange={onFiles} />
        </label>
        <button className="re-btn !w-auto px-3" onClick={() => setLib(true)}><FolderOpen size={14} /> From FileZ / Video ConnectZ</button>
        <button className="re-btn !w-auto px-3" onClick={addTitle}><Type size={14} /> Title at playhead</button>
        <button className="re-btn !w-auto px-3" onClick={addVisualizer} title="A picture that moves with your sound. Free."><AudioLines size={14} /> Visualizer · free</button>
        <button className="re-btn !w-auto px-3" onClick={() => addTrackChecked("video")}>+ Video track</button>
        <button className="re-btn !w-auto px-3" onClick={() => addTrackChecked("audio")}>+ Audio track</button>
        {busy && <span className="text-xs text-white/55"><Loader2 size={12} className="mr-1 inline animate-spin" />{busy}</span>}
      </div>

      <div className={`min-w-0 space-y-2 ${pinned ? `sticky z-20 rounded-b-xl bg-mcz-bg py-2 shadow-lg shadow-black/60 ${room.top ? "-mx-2 px-2" : ""}` : ""}`} style={{ ...at(4, 4), ...(pinned ? { top: room.top } : {}) }} data-tour="videoz-stage">
          <div className={`mx-auto overflow-hidden rounded-xl bg-black ${small ? "flex justify-center" : project.aspect === "9:16" ? "max-w-xs" : project.aspect === "1:1" ? "max-w-md" : ""}`}>
            <canvas ref={canvasRef} width={W} height={H} className={small ? "block h-auto w-auto max-w-full" : "block h-auto w-full"} style={small ? { maxHeight: room.pin ? "30vh" : "70vh" } : undefined} aria-label="Preview" />
          </div>
          <div className={`flex items-center text-sm ${small ? "gap-1.5 [&>button]:!px-2.5" : "flex-wrap gap-2"}`}>
            <button className="re-btn !w-auto px-3" onClick={() => seek(0)} aria-label="Go to start" title="Go to start"><SkipBack size={14} /></button>
            <button className="neon-btn-primary !w-auto px-4" onClick={play} disabled={!length || !!exp} aria-label={playing ? "Pause" : "Play"} title="Play / pause (Space)">
              {playing ? <Pause size={14} /> : <Play size={14} />} {small ? null : playing ? "Pause" : "Play"}
            </button>
            <span className={`tabular-nums text-white/70 ${small ? "min-w-0 flex-1 text-[11px]" : ""}`}>{clock(t, true)} / {clock(length, true)}</span>
            {!small && <span className="mx-1 h-4 w-px bg-white/15" />}
            <button className="re-btn !w-auto px-2" onClick={undo} disabled={!past.current.length} aria-label="Undo" title="Undo (Ctrl+Z)"><Undo2 size={14} /></button>
            <button className="re-btn !w-auto px-2" onClick={redo} disabled={!future.current.length} aria-label="Redo" title="Redo (Ctrl+Shift+Z)"><Redo2 size={14} /></button>
            {small && <button className={`re-btn !w-auto px-2 ${more ? "!border-mcz-cyan" : ""}`} aria-expanded={more} aria-label="More tools" onClick={() => setMore(!more)}><MoreHorizontal size={14} /></button>}
            {!small && <>
            <button className="re-btn !w-auto px-2" onClick={mark} disabled={(project.markers || []).length >= MAX_MARKERS} aria-label="Marker at the playhead" title="Marker at the playhead (M) — [ and ] jump between them"><Bookmark size={14} /></button>
            <button className="re-btn !w-auto px-2" onClick={paste} disabled={!haveClip} aria-label="Paste at the playhead" title="Paste at the playhead (Ctrl+V)"><ClipboardPaste size={14} /></button>
            <button className={`re-btn !w-auto px-2 ${snapOn ? "!border-mcz-cyan" : ""}`} onClick={() => setSnapOn(!snapOn)} aria-pressed={snapOn} aria-label="Snap" title="Snap to edges and the playhead"><Magnet size={14} /></button>
            <label className="flex items-center gap-1 text-xs text-white/60">Zoom
              <input type="range" min={Math.log2(ZOOM.min)} max={Math.log2(ZOOM.max)} step={0.05} value={Math.log2(zoom)} onChange={(e) => setZoom(cleanZoom(2 ** Number(e.target.value)))} className="w-24 accent-mcz-cyan" />
            </label>
            <button className="re-btn !w-auto px-2 text-xs" onClick={fitAll} disabled={!length} title="Show the whole video on the timeline">Fit</button>
            <button className="re-btn !w-auto px-3 text-xs" title="Open the frame at the playhead in ImageZ — free"
              onClick={() => {
                try { handOff("imagez", "", { url: canvasRef.current.toDataURL("image/png"), name: `Frame at ${clock(t)}` }); }
                catch { setErr("This frame can't be copied out — a clip from another site is in it."); }
              }}>Frame → ImageZ</button>
            </>}
          </div>
          {!small && shapeRow}
      </div>
      {small && more && (
        <div className="space-y-3 rounded-xl border border-white/10 bg-white/5 p-3" style={at(4, 5)} data-tour="videoz-more">
          <div className="flex flex-wrap items-center gap-2">
            <button className="re-btn !w-auto px-2" onClick={mark} disabled={(project.markers || []).length >= MAX_MARKERS} aria-label="Marker at the playhead" title="Marker at the playhead (M) — [ and ] jump between them"><Bookmark size={14} /> Marker</button>
            <button className="re-btn !w-auto px-2" onClick={paste} disabled={!haveClip} aria-label="Paste at the playhead" title="Paste at the playhead (Ctrl+V)"><ClipboardPaste size={14} /> Paste</button>
            <button className={`re-btn !w-auto px-2 ${snapOn ? "!border-mcz-cyan" : ""}`} onClick={() => setSnapOn(!snapOn)} aria-pressed={snapOn} aria-label="Snap" title="Snap to edges and the playhead"><Magnet size={14} /> Snap</button>
            <button className="re-btn !w-auto px-3 text-xs" title="Open the frame at the playhead in ImageZ — free"
              onClick={() => {
                try { handOff("imagez", "", { url: canvasRef.current.toDataURL("image/png"), name: `Frame at ${clock(t)}` }); }
                catch { setErr("This frame can't be copied out — a clip from another site is in it."); }
              }}>Frame → ImageZ</button>
            <label className="flex items-center gap-1 text-xs text-white/60">Zoom
              <input type="range" min={Math.log2(ZOOM.min)} max={Math.log2(ZOOM.max)} step={0.05} value={Math.log2(zoom)} onChange={(e) => setZoom(cleanZoom(2 ** Number(e.target.value)))} className="w-24 accent-mcz-cyan" />
            </label>
            <button className="re-btn !w-auto px-2 text-xs" onClick={fitAll} disabled={!length} title="Show the whole video on the timeline">Fit</button>
          </div>
          {shapeRow}
        </div>
      )}
      <div className={`neon-frame min-w-0 p-3 ${small ? "" : "max-h-[70vh] overflow-y-auto"}`} style={at(5, 4)}>
          <Inspector project={project} tabbed={small} clip={sel} t={t} lipAllowed={lipAllowed} count={count} tierName={tierName} above={above}
            onChange={(patch) => commit((p) => updateClip(p, sel.id, patch))}
            onLive={(patch, done) => (done ? settle(true) : live((p) => updateClip(p, sel.id, patch)))}
            onSplit={split} onDuplicate={() => commit((p) => duplicateClip(p, sel.id))} onDelete={del}
            onRipple={ripple} onDetach={detach} onFreeze={freeze} onCopy={copy} onSeek={seek} />
      </div>

      <div className="col-span-2 min-w-0" style={at(4, 5)}>
      <Timeline project={project} compact={small} playing={playing} onZoom={setZoom} t={t} zoom={zoom} selected={selected} snapOn={snapOn} length={length}
        onSelect={setSelected} onSeek={seek} onClipDrag={onClipDrag} onClipDone={settle} onTrack={onTrack} />
        {touching && has && <p className="mt-1 text-[11px] text-white/55">Swipe to look along it, pinch to zoom. Tap a clip to pick it, then drag its white ends to trim. Hold a clip to move it. <button className="re-link" onClick={fitAll}>Show it all</button></p>}
      </div>
      <div className="col-span-2 min-w-0 space-y-4" style={at(7, 7)}>
      <VoiceOver engine={engine} from={Math.min(t, length)} length={length} disabled={!!busy || !!exp || playing} onTick={(now) => { tRef.current = now; setT(now); }} onTake={addTalk} onBusy={setTalking} />
      <CaptionsPanel project={project} t={t} length={length} playing={playing} getTime={() => tRef.current}
        onChange={(fn) => commit(fn)} onSeek={seek} onPlay={play} />
      <DuckPanel project={project} onChange={(fn) => commit(fn)} />
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="text-white/60">Upper video tracks play over lower ones. Overlap two clips on one track to crossfade. {touching ? "" : "S splits at the playhead (every clip it crosses when none is selected), Space plays, M drops a marker, Shift+Del deletes and closes the gap, Ctrl+C / Ctrl+V copies and pastes."}</span>
        {bottomVideo && clipsOn(project, bottomVideo).length > 1 && (
          <>
            <button className="re-link" onClick={() => commit((p) => orderByTaken(p, bottomVideo))}>Put {trackName(project, bottomVideo)} in the order they were taken</button>
            <button className="re-link" onClick={() => commit((p) => closeGaps(p, bottomVideo))}>Close the gaps on {trackName(project, bottomVideo)}</button>
          </>
        )}
      </div>

      {(project.markers || []).length > 0 && (
        <ul className="flex flex-wrap gap-2 text-xs" aria-label="Markers" data-tour="videoz-markers">
          {project.markers.map((m) => (
            <li key={m.id} className="flex items-center gap-1 rounded-full border border-mcz-gold/50 bg-mcz-gold/10 py-0.5 pl-2 pr-1">
              <button className="tabular-nums text-mcz-gold" onClick={() => seek(m.t)} title="Go to this marker">{clock(m.t, true)}</button>
              <input aria-label={`Name for the marker at ${clock(m.t)}`} defaultValue={m.name} maxLength={40} className="w-24 bg-transparent text-white/80 outline-none"
                onBlur={(e) => { if (e.target.value !== m.name) commit((p) => renameMarker(p, m.id, e.target.value)); }} />
              <button className="text-white/55 hover:text-mcz-ember" aria-label={`Delete marker ${m.name}`} onClick={() => commit((p) => removeMarker(p, m.id))}><X size={11} /></button>
            </li>
          ))}
        </ul>
      )}

      {/* Export */}
      <div className="neon-frame space-y-3 p-4" data-tour="videoz-export">
        <div className="flex flex-wrap items-center gap-3">
          <button className="neon-btn-primary !w-auto px-5" disabled={!!blocked || !!exp} onClick={doExport}>
            {exp ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />} Export the video
          </button>
          {exp && <button className="re-btn !w-auto px-3" onClick={() => engine.current.stop(false)}><Square size={12} /> Cancel</button>}
          <span className="text-xs text-white/60">
            {blocked || <>Free · makes {type.startsWith("video/mp4") ? "an MP4" : "a WebM"} at {W * (scaleOut === 2 && premiumOn ? 2 : 1)}×{H * (scaleOut === 2 && premiumOn ? 2 : 1)} · takes as long as the video ({clock(length)}) — keep this tab on screen while it runs</>}
          </span>
        </div>
        <label className="flex flex-wrap items-center gap-2 text-xs text-white/60">
          Size
          <select className="neon-input !w-auto !py-1 text-xs" data-nomemo="true" value={scaleOut} onChange={(e) => setScaleOut(+e.target.value)}>
            <option value={1}>1× — {W}×{H}</option>
            <option value={2} disabled={!premiumOn}>2× — {W * 2}×{H * 2}{premiumOn ? "" : " — Premium"}</option>
          </select>
          {!premiumOn && <button className="re-link" onClick={() => goToSpot("membershipz", "")}>2× is Premium</button>}
        </label>
        <label className="flex items-center gap-2 text-xs text-white/60">
          <input type="checkbox" checked={muteExport} onChange={(e) => setMuteExport(e.target.checked)} /> Silence my speakers while it exports (the file keeps its sound)
        </label>
        {exp && (
          <div>
            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full bg-mcz-cyan" style={{ width: `${exp.total ? (exp.t / exp.total) * 100 : 0}%` }} />
            </div>
            <p className="mt-1 text-xs tabular-nums text-white/55">{clock(exp.t)} of {clock(exp.total)}</p>
          </div>
        )}
        {result && (
          <div className="space-y-2">
            <video src={result.url} controls playsInline className={`w-full rounded-xl bg-black ${project.aspect === "9:16" ? "mx-auto max-w-xs" : ""}`} />
            {result.hiddenSeconds > 0 && (
              <p className="text-xs text-mcz-gold">The tab was hidden for about {result.hiddenSeconds}s while it exported, and a browser stops drawing a hidden tab — those parts may stutter. Export again with the tab on screen.</p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <a className="re-btn !w-auto px-4" href={result.url} download={`videoz-${stamp()}.${result.ext}`}><Download size={14} /> Download ({mb.toFixed(1)} MB)</a>
              {!saved && (
                <button className="neon-btn-primary !w-auto px-4" disabled={!!busy} onClick={saveToFileZ}>
                  <Save size={14} /> Save to FileZ <span className="text-white/60">· uses {mb.toFixed(1)} MB of your storage</span>
                </button>
              )}
            </div>
            {saved?.url && (
              <>
                <p className="text-xs text-emerald-300">Saved to FileZ.</p>
                <Doors item={{ title: "My video", url: saved.url, kind: "video", uploadId: saved.id }} />
              </>
            )}
          </div>
        )}
        {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
        {note && <p role="status" className="text-sm text-emerald-300">{note} <button className="re-link" onClick={() => setNote("")}>OK</button></p>}
        <p className="text-[11px] text-white/55">Up to {clock(MAX_SECONDS)} per export. The editor is free at every tier. Tracks, filters and transitions: {!lim || !("imagez_layers" in lim) ? "as many as your plan holds" : count == null ? `every one on ${tierName}` : `the first ${count} on ${tierName}${above ? ` (${above})` : ""}`}; 2× export is Premium; lip-sync is StatZ.</p>
      </div>

      </div>

      {lib && <Library onAdd={addFromLibrary} onClose={() => setLib(false)} />}
    </div>
  );
}
