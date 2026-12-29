// One DAW workspace, shared by every DAW in DawZ. A DAW app (Arsenal, and the ones that follow) passes
// its WORKFLOW — name, mark, which windows it opens and its default edit mode — and this does the rest
// on the shared engine. Everything runs on the member's device; nothing is uploaded until they press
// Save to FileZ, and the screen says so before anything else.
import AppText from "../AppText.jsx";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import KeyBadge from "../components/KeyBadge.jsx";
import { detectKeyFromChannels } from "../songKey.js";
import { detectTempoFromChannels } from "../tempo.js";
import { instrumentalTracks, keyOfSession, keySentence, rhythmTracks, sessionKeyFor, tempoSentence } from "./instrumentalKey.js";
import {
  ArrowLeftRight, ChevronLeft, ChevronRight, Circle, Copy, Download, FolderOpen, Loader2, Minus, Play, Plus, Redo2, Save, Scissors,
  SkipBack, Square, Trash2, Undo2, Upload, Wand2,
} from "lucide-react";
import { api } from "../api.js";
import { IconImg } from "../IconImg.jsx";
import Doors from "../components/Doors.jsx";
import { handInPlace, handOff, onHandoff } from "../handoff.js";
import { mediaError } from "../recorder.js";
import { useRecordingHold, useTabActive } from "../useRecordingHold.js";
import { createDaw } from "./engine.js";
import { nameInArt } from "../appIcons.js";
import ChannelRack from "./ChannelRack.jsx";
import { renderPattern } from "./rack.js";
import { applyRender, liveCounts, placeLive, refreshSnapshots, stalePatterns, unlinkRegion } from "./livepat.js";
import SlicerPanel from "./SlicerPanel.jsx";
import EdisonPanel from "./EdisonPanel.jsx";
import PitchEditorPanel from "./PitchEditorPanel.jsx";
import ShowPage from "./ShowPage.jsx";
import VideoPanel from "./VideoPanel.jsx";
import StemSplitPanel from "./StemSplitPanel.jsx";
import EditWindow from "./EditWindow.jsx";
import { PCT_MAX, PCT_MIN, TRACK_SIZES, ZOOM_MAX, ZOOM_MIN, clampZoom, zoomFromPct, zoomPct } from "./view.js";
import SynthEditor from "./synth/SynthEditor.jsx";
import PostBounce from "../components/PostBounce.jsx";
import { swipeComp, startComp, clearComp } from "./comp.js";
import DragonBrowser from "./DragonBrowser.jsx";
import ScratchPads from "./ScratchPads.jsx";
import { savePad, openPad, renamePad, deletePad } from "./scratch.js";
import { moveSection, duplicateSection, deleteSectionWithMusic, appendSection, addSection, updateSection, removeSection, sectionProblem } from "./arranger.js";
import { loopById, renderLoop, loopFileName } from "./loopRender.js";
import { STARTERS, chainNeedsStatz, chainToInserts } from "./tonePresets.js";
import { presses, watchPresses } from "./press.js";
import { applyNotes, fitOf, followTempo, inSongBeats, isNotes, onFit, shiftNotes, staleNotes } from "./noteClip.js";
import { PLUGINS } from "./plugins.js";
import CoachMix from "../components/CoachMix.jsx";
import { PutInCollab, SharedBar } from "./SharedBar.jsx";
import { useShared } from "./useShared.js";
import { openShared, pull as pullShared } from "./shared.js";
import SendToCoach from "../components/SendToCoach.jsx";
import PartLabels from "../components/PartLabels.jsx";
import CreditsWaiting from "../components/CreditsWaiting.jsx";
import { partKey, labelsOf } from "./partby.js";
import { isUserSound, registerTemp, setUserPatches, userPatch, userRows } from "./synth/userPatches.js";
import { INSTRUMENTS, renderNotes, renderPatchNotes } from "./instruments.js";
import MixWindow from "./MixWindow.jsx";
import { bandCap, bandsAbove } from "../eqbands.js";
import MidiImport from "./MidiImport.jsx";
import AudioToMidiPanel from "./AudioToMidiPanel.jsx";
import ModulatorPanel from "./ModulatorPanel.jsx";
import { writeInto } from "./modulator.js";
import LoopLibrary from "./LoopLibrary.jsx";
import PerformancePanel from "./PerformancePanel.jsx";
import KeyActions from "./KeyActions.jsx";
import VstRack from "./VstRack.jsx";
import { pitchShift, rangeFor } from "./pitch.js";
import { startTempo, tempoMapFrom, trackBeats, MIN_HITS } from "./followTempo.js";
import { findTransients, nextMark, parseSpot, transientsInRegion } from "./transients.js";
import { loadLimits } from "../limits.js";
import { normalizeGain, NORMALIZE_TARGET_DB } from "./normalize.js";
import { actionFor, loadKeymap, loadSkin, saveKeymap, saveSkin, skinFilter } from "./keymap.js";
import SmartDrummer from "./SmartDrummer.jsx";
import Songwriter from "./Songwriter.jsx";
import SessionPlayers from "./SessionPlayers.jsx";
import ChordStrips from "./ChordStrips.jsx";
import {
  BPM, EDIT_MODES, GRIDS, countInPlan, snapTime, MAX_PLAYLISTS, addRegion, addSource, addTrack, armTrack, armedTracks, inputClash, barsBeats, cleanSession, deletePlaylist,
  beatSeconds, duplicateRegion, healRegions, crossfadeRegions, rippleDelete, splitAtTimes, conformRegion, setVca, consolidateSpan, consolidateRegions, freezeTrack, unfreezeTrack, commitTrack, repeatRegion, stripRegion, setTrackGrouped, findRegion, lengthOf, minSec, moveRegion, newPlaylist, newSession, nudgeRegion, recordInto, regionsOf,
  removeRegion, removeTrack, setSession, setTrack, splitRegion, switchPlaylist, trimRegion, updateRegion, uid, setAuto, audible, playlistOf,
  cloneBlockedBy, cloneTrack, cleanRazor, razorTouches, razorSplit, razorCut, razorRipple,
  addMarker, COUNT_INS, punchPlan, emptyTakeCount, removeEmptyTakes, dropIfEmptied, setLoop, toggleLoop, endOf, updateMarker, removeMarker, snapIf, SESSION_KEYS, projectTitle,
} from "./session.js";
import { sliceChannels, takeFileName, wavBytes } from "./takeFile.js";
import { batchPlan, batchMb } from "./batchRender.js";
import { cleanInserts, onlySettingsChanged, stillMods } from "./plugins.js";
import { fxKey, laneOf, specOf as specOfFx, trimPass, writePass } from "./automation.js";
import { fmtBpm, hasTempoChanges, meterAt, tempoAt, tempoSummary, timeAtBar } from "./tempoMap.js";
import { OVERLAP_MODES } from "./overlap.js";
import TempoMapEditor from "./TempoMapEditor.jsx";
import { useStatzTrial } from "../components/StatzSample.jsx";
import { goToSpot } from "../goto.js";
import { isLimitMessage } from "../limitHint.js";
import { fineCap, fineNote, fineOk } from "./pitchSteps.js";
import { guessRole } from "../mastering/multitrack.js";
import StagePanel from "./StagePanel.jsx";
import TimingPanel from "./TimingPanel.jsx";
import AutotunePanel from "./AutotunePanel.jsx";
import DawTuner from "./DawTuner.jsx";
import { setProjectBpm } from "../dawTempo.js";
import { keepSegments } from "./stripSilence.js";
import { foldTempo, stretchChannels, stretchFor } from "./tempoMatch.js";
import { cleanMarkers as cleanWarpMarkers, isIdentity, quantizeMarkers, recordingTime, renderWarp, warpSegments } from "./warp.js";
import WarpEditor from "./WarpEditor.jsx";
import MixCheck from "./MixCheck.jsx";
import SitVocals from "./SitVocals.jsx";
import { withMove } from "./sitVocals.js";
import { duckPoints, shiftFader } from "./mixcheck.js";
import { envelopeOf, sameAudioGroups } from "./dupes.js";
import SelectAllBar from "../components/SelectAllBar.jsx";
import { newInsert } from "./plugins.js";
import { shiftTrack } from "./align.js";
import SkillsUsed from "../SkillsUsed.jsx";
import AudioSettings from "./AudioSettings.jsx";
import OutputPick from "./OutputPick.jsx";
import { holdPeak, latencyMs, levelFromSamples, meterPos } from "./audioIO.js";
import { GENRES, GENRE_GROUPS } from "../genres.js";
import DawCompare from "../components/DawCompare.jsx";
import { askToKeep, getSource, journalDiscard, journalPending, journalRead, keepStems, listSessions, loadSession, putSource, removeSession, saveSession } from "./store.js";
import { assembleJournal, createJournal } from "./takeJournal.js";
import { autoAccountOn, listCloud, markOpened, pullSession, removeCloud, sizeToSend, syncSession } from "./cloud.js";
import { inputs as readInputs, onAndroid, openInput, saveInput, whichInput } from "../inputChoice.js";
import { channelWord, pluggedInput } from "../inputPick.js";
import RecordingDesk from "../components/RecordingDesk.jsx";
import RecentSessions, { DAW_NAMES } from "./RecentSessions.jsx";
import { mb, mergeLists, originNote } from "./cloudList.js";

const MODE_LABEL = {
  slip: { label: "Slip", what: "regions go exactly where you drop them" },
  grid: { label: "Grid", what: "region starts snap to the grid" },
  shuffle: { label: "Shuffle", what: "regions on a track butt up against each other; deleting one closes the gap" },
};
const WINDOW_NAME = { edit: "Edit", mix: "Mix", rack: "Channel Rack", drummer: "Drummer", song: "Songwriter", players: "Players", strips: "Chord strips", midi: "MIDI", loops: "Loops", perform: "Perform", slicer: "Slicer", show: "Show", actions: "Actions", vst: "VST", synth: "Synth", pitched: "Pitch Editor", video: "Video", split: "Stem Split" };
const isMedia = (u) => /^(audio|video)\//i.test(u?.content_type || "") || /\.(wav|mp3|m4a|aac|ogg|oga|opus|flac|webm|mp4|mov)$/i.test(u?.name || "");

function Library({ onPick, onClose }) {
  const [files, setFiles] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api("/api/economy/uploads/").then((d) => setFiles((d.uploads || []).filter((u) => isMedia(u) && u.url && !u.missing))).catch((e) => setErr(e.message));
  }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="neon-frame max-h-[85vh] w-full max-w-lg overflow-y-auto p-4" onClick={(e) => e.stopPropagation()}>
        <p className="mb-2 font-semibold">From FileZ</p>
        <p className="mb-3 text-xs text-white/55">Audio and video you've saved. A video brings in its sound.</p>
        {!files && !err && <p className="text-xs text-white/50"><Loader2 size={12} className="mr-1 inline animate-spin" />Loading…</p>}
        {files && !files.length && <p className="text-xs text-white/50">No audio or video in FileZ yet.</p>}
        <ul className="space-y-1">
          {(files || []).map((u) => (
            <li key={u.id}>
              <button type="button" className="flex w-full items-center gap-2 rounded-lg bg-white/5 px-2 py-1.5 text-left text-xs hover:bg-white/10" onClick={() => onPick(u)}>
                <span className="truncate">{u.name}</span>
              </button>
            </li>
          ))}
        </ul>
        {err && <p className="mt-2 text-xs text-mcz-ember">{err}</p>}
        <button className="re-btn mt-3 !w-auto px-4" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}


export default function Workspace({ workflow }) {
  const daw = useMemo(() => createDaw(), []);
  const [session, setRaw] = useState(() => setSession(newSession(), { editMode: workflow.editMode || "slip" }));
  const sRef = useRef(session);
  const past = useRef([]);
  const future = useRef([]);
  // How many edits back Undo reaches. The plan decides (server `daw_undo_steps`); a ref because `commit` is memoised and must read the
  // current number, not the one from the render it was made in.
  const undoCapRef = useRef(100);
  const HIST_KEEP = 25;      // steps kept on the device for after a crash: each is a whole session snapshot, written at every autosave
  const histOf = () => ({ past: past.current.slice(-Math.min(undoCapRef.current, HIST_KEEP)), future: future.current.slice(0, HIST_KEEP) });
  const [, bump] = useState(0);
  const [sessionId, setSessionId] = useState(() => uid("ses"));
  const stemIn = useRef(null);
  const [others, setOthers] = useState([]);       // sessions made in the other DAWs
  const [saved, setSaved] = useState([]);         // sessions on this device
  const [storeErr, setStoreErr] = useState("");
  const [rows, setRows] = useState([]);           // every session, all DAWs and devices, last used first
  const [listErr, setListErr] = useState(false);  // the account didn't answer, so the list is this device's only
  const openSeq = useRef(0);                      // a newer Open wins over one still loading
  const handed = useRef(false);                   // another screen named the session to open, so the last one isn't opened as well
  const asOpened = useRef(null);                  // the arrangement exactly as it was opened: nothing to save until it changes
  const asSent = useRef(false);                   // …and the account already has it
  const shared = useShared(sessionId, session, (x) => x === asOpened.current);      // the open session, when it belongs to a collab
  const setSharedRef = useRef(shared.setInfo);
  const remoteRef = useRef([]);                       // the merged picker rows, for open() to read
  const [cloudOn, setCloudOn] = useState(false);      // this session is also kept on the account
  const [cloudMsg, setCloudMsg] = useState("");
  const [cloudBusy, setCloudBusy] = useState(false);
  const [optedOut, setOptedOut] = useState(false);   // the member took this session off the account: automatic keeping leaves it alone
  // Automatic keeping on the account, StatZ only. On by default on each device: the account copy is what survives losing the device.
  const [autoAccount, setAutoAccountRaw] = useState(autoAccountOn);
  const setAutoAccount = (on) => { setAutoAccountRaw(on); try { localStorage.setItem("mcz_daw_auto_account", on ? "1" : "0"); } catch { /* blocked: this session only */ } };
  // A copy that did not reach the account is tried again, rather than forgotten until the next edit.
  const pendingSync = useRef(false);
  const failures = useRef(0);
  const [syncAgain, setSyncAgain] = useState(0);
  const [cloudBytes, setCloudBytes] = useState(0);    // what turning it on would add to storage
  const [selected, setSelected] = useState(null);
  const [view, setView] = useState(() => workflow.windows?.[0] || "edit");
  const [zoom, setZoomRaw] = useState(40);        // pixels per second
  const [trackSizeKey, setTrackSizeRaw] = useState(() => { try { const v = localStorage.getItem("mcz_daw_tracksize"); return TRACK_SIZES.some((x) => x.key === v) ? v : localStorage.getItem("mcz_daw_compact") === "1" ? "compact" : "normal"; } catch { return "normal"; } });
  const setTrackSize = (k) => { setTrackSizeRaw(k); try { localStorage.setItem("mcz_daw_tracksize", k); } catch { /* not remembered */ } };
  const zoomedByHand = useRef(false);             // once the member zooms, we stop fitting for them
  const setZoom = (v) => { zoomedByHand.current = true; setZoomRaw(v); };
  const [playhead, setPlayhead] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  useEffect(() => {                                   // the tab itself says it too, for when another window is in front
    if (!recording) return undefined;
    const was = document.title; document.title = `● REC — ${was.replace(/^● REC — /, "")}`;
    return () => { document.title = was; };
  }, [recording]);
  const [recBoost, setRecBoostRaw] = useState(() => { try { const v = Number(localStorage.getItem("mcz_daw_recboost")); return [0, 6, 12, 18].includes(v) ? v : 0; } catch { return 0; } });
  const setRecBoost = (v) => { setRecBoostRaw(v); try { localStorage.setItem("mcz_daw_recboost", String(v)); } catch { /* per-visit */ } };
  useEffect(() => { setProjectBpm(session.bpm); }, [session.bpm]);        // MetZ beside the DAW plays the project's tempo
  useEffect(() => () => setProjectBpm(null), []);
  // Effects on a track, or on the master track (the pseudo-track id "__master").
  const setInserts = (id, list) => {
    const rack = (s) => (id === "__master" ? s.masterInserts : String(id).startsWith("__bus:") ? (s.buses || []).find((b) => b.id === id.slice(6))?.inserts : s.tracks.find((t) => t.id === id)?.inserts) || [];
    const turned = onlySettingsChanged(rack(sRef.current), list), tr = sRef.current.tracks.find((t) => t.id === id);
    commit((s) => {
      if (id === "__master") return setSession(s, { masterInserts: cleanInserts(list) });
      if (String(id).startsWith("__bus:")) { const bid = id.slice(6); return setSession(s, { buses: (s.buses || []).map((b) => (b.id === bid ? { ...b, inserts: cleanInserts(list) } : b)) }); }
      return setTrack(s, id, { inserts: cleanInserts(list) });
    });
    // Turning a knob while it plays reaches the effect live (engine setLive) and, with Write on, is written to that setting's
    // lane; anything that changes WHICH effects run (added, removed, bypassed, reordered, bands) rebuilds the playback.
    if (turned) { if (tr && playing) recordFxWrite(tr, list); return; }
    restartIfPlaying();
  };
  // Send buses: a shared reverb or delay many tracks can feed by an amount (the Pro Tools "aux" idea).
  const addBus = (kind) => commit((s) => {
    if ((s.buses || []).length >= 4) return s;
    const ins = newInsert(kind); ins.params = { ...ins.params, mix: 100 };
    const id = `bus${Date.now().toString(36)}`;
    return setSession(s, { buses: [...(s.buses || []), { id, name: kind === "reverb" ? "Reverb" : "Delay", inserts: [ins], level: 0 }] });
  });
  // A summing stack (Logic's Track Stack): several tracks play THROUGH one bus, with its own fader and effects, before the master.
  const addStack = () => commit((s) => {
    if ((s.buses || []).length >= 4) return s;
    const n = (s.buses || []).filter((b) => b.stack).length + 1;
    return setSession(s, { buses: [...(s.buses || []), { id: `stack${Date.now().toString(36)}`, name: `Stack ${n}`, inserts: [], level: 0, stack: true }] });
  });
  const removeBus = (id) => commit((s) => setSession({ ...s, tracks: s.tracks.map((t) => { const { [id]: _gone, ...rest } = t.sends || {}; const { out: o, ...t2 } = t; return { ...t2, ...(o && o !== id ? { out: o } : {}), sends: rest }; }) }, { buses: (s.buses || []).filter((b) => b.id !== id) }));
  const busLevel = (id, db) => commit((s) => setSession(s, { buses: (s.buses || []).map((b) => (b.id === id ? { ...b, level: Math.max(-60, Math.min(12, db)) } : b)) }));
  // The buses in the order the member puts them. The bus rows and every track's send sliders follow this array.
  const busOrder = (ids) => commit((s) => {
    const by = new Map((s.buses || []).map((b) => [b.id, b]));
    const next = ids.map((id) => by.get(id)).filter(Boolean);
    return next.length === (s.buses || []).length ? setSession(s, { buses: next }) : s;
  });
  const [stripDb, setStripDb] = useState(-40);
  // Strip Silence: split the selected clip where it is quiet for long enough and drop the dead air. Free, on this device;
  // the sound itself is untouched (the pieces point into it), so Undo and trimming back out both work.
  const stripSilenceNow = () => {
    const hit = selected && findRegion(sRef.current, selected);
    if (!hit) return;
    const buf = daw.buffer(hit.region.src);
    if (!buf) { setErr("That clip's sound isn't loaded — reopen the session and try again."); return; }
    const rate = buf.sampleRate, a = Math.round(hit.region.in * rate), b = Math.round(hit.region.out * rate);
    const chans = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c).subarray(a, b));
    const segs = keepSegments(chans, rate, { thresholdDb: stripDb }).map((g) => ({ from: g.from + hit.region.in, to: g.to + hit.region.in }));
    if (!segs.length) { setMsg(`Nothing in that clip is louder than ${stripDb} dB, so nothing was changed. Try a lower number.`); return; }
    const kept = segs.reduce((n, g) => n + (g.to - g.from), 0), total = hit.region.out - hit.region.in;
    if (segs.length === 1 && total - kept < 0.2) { setMsg(`No silence of 0.4 s or more at ${stripDb} dB in that clip. Try a higher number.`); return; }
    commit((x) => stripRegion(x, hit.region.id, segs));
    setMsg(`Stripped ${minSec(total - kept)} of silence: the clip is now ${segs.length} piece${segs.length === 1 ? "" : "s"} (${stripDb} dB threshold, gaps of 0.4 s or more). Undo puts it back.`);
  };
  // Commit (Pro Tools): bake a track's effects into audio. The track is rendered on its own with its effects (not its fader, pan,
  // sends, the master's effects or a send bus's), laid down as a NEW take, and its effects are cleared so they are not applied twice.
  // The original take is the previous one in the track's take menu and Undo puts the effects back, so nothing is lost.
  const commitFx = async (trackId) => {
    const cur = sRef.current;
    const t = cur.tracks.find((x) => x.id === trackId);
    if (!t || !(t.inserts || []).length) { setMsg("That track has no effects to commit."); return; }
    if (!playlistOf(t).regions.length) { setMsg("That track has no audio yet — there is nothing to commit."); return; }
    setErr(""); setMsg(""); setBusy(`Committing ${t.name}'s effects…`);
    try {
      const solo = { ...cur, master: 0, masterInserts: [], buses: [], tracks: cur.tracks.map((x) => ({ ...x, solo: x.id === t.id, mute: x.id === t.id ? false : x.mute, ...(x.id === t.id ? { gain: 0, group: "", pan: 0, auto: {}, sends: {} } : {}) })) };
      const buf = await daw.bounce(solo, { tail: 2 });
      const name = `${t.name} (effects committed)`.slice(0, 80);
      const wav = daw.toWav(buf, 24);
      const meta = await daw.decode(await wav.arrayBuffer(), name);
      commit((x) => {
        const out = recordInto(addSource(x, { id: meta.id, name, duration: meta.duration, channels: meta.channels, rate: meta.rate }), t.id, { src: meta.id, at: 0, name });
        return setTrack(out.session, t.id, { inserts: [] });
      });
      try { await putSource(meta.id, wav); } catch { setStoreErr("The committed take is in this session but couldn't be kept on the device — bounce or save before closing the tab."); }
      setMsg(`Committed ${t.name}'s ${t.inserts.length} effect${t.inserts.length === 1 ? "" : "s"} into audio: it is a new take now, with the effects cleared so they aren't applied twice. The original is the previous take in the track's take menu. Undo puts the effects back.`);
      restartIfPlaying();
    } catch (e) { setErr(`Couldn't commit: ${e.message}`); } finally { setBusy(""); }
  };
  // Pre-roll and post-roll (Pro Tools): hear the song before the take starts, and keep hearing it after you stop.
  const rollPref = (key) => { try { const v = Number(localStorage.getItem(key)); return [0, 2, 4, 8].includes(v) ? v : 0; } catch { return 0; } };
  const [preRoll, setPreRollRaw] = useState(() => rollPref("mcz_daw_preroll"));
  const [postRoll, setPostRollRaw] = useState(() => rollPref("mcz_daw_postroll"));
  const setPreRoll = (v) => { setPreRollRaw(v); try { localStorage.setItem("mcz_daw_preroll", String(v)); } catch { /* per-visit */ } };
  const setPostRoll = (v) => { setPostRollRaw(v); try { localStorage.setItem("mcz_daw_postroll", String(v)); } catch { /* per-visit */ } };
  const [repeatN, setRepeatN] = useState(4);
  const [clipBpm, setClipBpm] = useState("");          // what the member says the selected clip's tempo is; blank = detect it
  const [stretching, setStretching] = useState(false);
  // Time-stretch the selected clip so its tempo is the project's, pitch kept. The original sound stays on the device
  // (Undo puts the clip back on it); the stretched copy is a new sound and replaces the clip in place.
  const matchClipTempo = async () => {
    const hit = selected && findRegion(sRef.current, selected);
    if (!hit) return;
    const r = hit.region, proj = Math.round(tempoAt(sRef.current, r.at) * 100) / 100;          // the tempo map's tempo where the clip starts
    setErr(""); setMsg(""); setStretching(true);
    try {
      const buf = daw.buffer(r.src);
      if (!buf) throw new Error("That clip's sound isn't loaded — reopen the session and try again.");
      const channels = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
      let from = Number(clipBpm), how = "you said";
      if (!(from > 0)) {
        await new Promise((res) => setTimeout(res, 0));
        const a = Math.round(r.in * buf.sampleRate), b = Math.round(r.out * buf.sampleRate);
        const found = detectTempoFromChannels({ channels: channels.map((c) => c.subarray(a, b)), rate: buf.sampleRate });
        if (!found?.bpm) throw new Error("I couldn't find a steady beat in that clip. Type its BPM in the box and press again.");
        from = foldTempo(found.bpm, proj); how = "heard";
      }
      const ratio = stretchFor(from, proj);
      if (!ratio) throw new Error(`A ${Math.round(from)} BPM clip can't be stretched to ${proj} BPM without sounding like a different recording (the limit is half to double). Change the project tempo or the clip's BPM.`);
      if (Math.abs(ratio - 1) < 0.005) { setMsg(`That clip is already at ${proj} BPM.`); return; }
      setBusy("Stretching the clip…"); await new Promise((res) => setTimeout(res, 0));
      const out = stretchChannels(channels, buf.sampleRate, r.in, r.out, ratio);
      const nb = new AudioBuffer({ numberOfChannels: out.length, length: out[0].length, sampleRate: buf.sampleRate });
      out.forEach((c, i) => nb.copyToChannel(c, i));
      const name = `${r.name} @ ${proj} BPM`.slice(0, 80);
      const wav = daw.toWav(nb, 24);
      const meta = await daw.decode(await wav.arrayBuffer(), name);
      commit((x) => updateRegion(addSource(x, { id: meta.id, name, duration: meta.duration, channels: meta.channels, rate: meta.rate }), r.id, { src: meta.id, in: 0, out: meta.duration, name, warp: undefined }));   // a warp is baked into the stretch
      try { await putSource(meta.id, wav); } catch { setStoreErr("The stretched clip is in this session but couldn't be kept on the device — bounce or save before closing the tab."); }
      setMsg(`Stretched “${r.name}” from ${Math.round(from * 10) / 10} BPM (${how}) to the project's ${proj} BPM — ${ratio > 1 ? "slowed" : "sped up"} ${Math.round(Math.abs(ratio - 1) * 100)}%, pitch kept. Undo puts the original back.`);
    } catch (e) { setErr(e.message); } finally { setStretching(false); setBusy(""); }
  };
  const [dummyRepeat] = useState(0);
  const [recFrom, setRecFrom] = useState(0);           // where on the timeline the take in progress began (for the recording path)
  const [click, setClick] = useState(false);
  const [countBars, setCountBarsRaw] = useState(() => { try { const v = Number(localStorage.getItem("mcz_daw_countin")); return COUNT_INS.includes(v) ? v : 0; } catch { return 0; } });
  const [punchOn, setPunchRaw] = useState(() => { try { return localStorage.getItem("mcz_daw_punch") === "1"; } catch { return false; } });
  const setPunch = (v) => { setPunchRaw(v); try { localStorage.setItem("mcz_daw_punch", v ? "1" : "0"); } catch { /* not remembered */ } };
  const [cycleOn, setCycleRaw] = useState(() => { try { return localStorage.getItem("mcz_daw_cycle") === "1"; } catch { return false; } });
  const setCycle = (v) => { setCycleRaw(v); try { localStorage.setItem("mcz_daw_cycle", v ? "1" : "0"); } catch { /* not remembered */ } };
  const cycleInfo = useRef(null);                 // { t0, len } of the cycle being recorded, for the pass counter
  const [cyclePass, setCyclePass] = useState(0);
  const punchRef = useRef(null);                  // the plan of the take being recorded, if it is a punch
  const recordRef = useRef(null);                 // always the latest record(), for the auto punch-out
  const setCountBars = (v) => { setCountBarsRaw(v); try { localStorage.setItem("mcz_daw_countin", String(v)); } catch { /* not remembered */ } };
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [lib, setLib] = useState(false);
  const [note, setNote] = useState("");
  const [bounced, setBounced] = useState(null);   // { blob, url, seconds }
  const [upload, setUpload] = useState(null);     // the FileZ row once saved
  const [storage, setStorage] = useState(null);
  const [missing, setMissing] = useState(0);
  const [stilled, setStilled] = useState([]);   // settings that lost an old modulator when this session opened
  const fileIn = useRef(null);
  const headRef = useRef(0);

  const put = (s) => { sRef.current = s; setRaw(s); };
  // One press is one step (press.js): a dragged fader is one Undo, not one for every value on the way.
  const press = useRef(null);
  if (!press.current) press.current = presses();
  useEffect(() => watchPresses(press.current), []);
  const commit = useCallback((fn) => {
    const next = followTempo(sRef.current, fn(sRef.current));     // a clip of notes stays on its bar when the tempo changes
    if (next === sRef.current) return;
    if (!press.current.joins() || !past.current.length) past.current = [...past.current, sRef.current].slice(-undoCapRef.current);
    future.current = [];
    put(next);
    bump((n) => n + 1);
  }, []);
  // The words on the reader are not an edit of the music: picking them is no Undo step, and Undo never takes them away.
  const withLyrics = (s) => { const { lyrics: _was, ...rest } = s, now = sRef.current.lyrics; return now ? { ...rest, lyrics: now } : rest; };
  const setLyrics = useCallback((lyrics) => { put({ ...sRef.current, lyrics }); bump((n) => n + 1); }, []);
  const undo = () => { press.current.forget(); if (!past.current.length) return; future.current = [sRef.current, ...future.current]; put(withLyrics(past.current.pop())); bump((n) => n + 1); };
  const redo = () => { press.current.forget(); if (!future.current.length) return; past.current = [...past.current, sRef.current]; put(withLyrics(future.current.shift())); bump((n) => n + 1); };

  // ---- the device: sessions and their audio ----
  // This device's sessions, plus the ones kept on the account (made on another device, or newer there). A failed
  // account fetch just means this device's list: the DAW never waits on the network to open what is already here.
  const refreshList = useCallback(() => listSessions().then(async (local) => {
    let failed = false;
    const remote = await listCloud().catch(() => { failed = true; return []; });
    const rows = mergeLists(local, remote);
    remoteRef.current = rows;
    setRows(rows); setListErr(failed);
    setSaved(rows.filter((r) => r.app === workflow.app));
    setOthers(rows.filter((r) => r.app !== workflow.app));
  }).catch(() => { setRows([]); setSaved([]); setOthers([]); }), [workflow.app]);
  // Coming back to this screen: what was opened or changed on another device meanwhile is in the list.
  useEffect(() => {
    const back = () => { if (document.visibilityState === "visible") refreshList(); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [refreshList]);

  // asCopy: a session made in another DAW comes in as a NEW session of this one. The original stays
  // where it was, untouched; the audio is shared (sources are keyed by id), so nothing is duplicated.
  const open = useCallback(async (id, asCopy = false) => {
    const mine = ++openSeq.current;
    setBusy("Opening the session…"); setErr(""); setMsg("");
    try {
      // Made on another device, or newer on the account: bring it here first (arrangement and every sound).
      const there = remoteRef.current.find((r) => r.id === id);
      if (there?.remote) {
        setBusy("Bringing it from your account…");
        try { await pullSession(id); } catch (e) { throw new Error(`Couldn't bring that session from your account: ${e.message}`); }
      }
      let row = await loadSession(id);
      if (!row) throw new Error("That session isn't on this device any more.");
      if (row.shared && !asCopy) {                     // in a collab: the newest first, whoever made it
        setBusy("Getting the newest from the collab…");
        try { await openShared(row.shared.deal, row.shared.file, (pct) => setBusy(`Getting the newest from the collab… ${pct}%`)); row = await loadSession(id); }
        catch (e) { setMsg(`This is the copy on this device. The collab said: ${e.message}`); }
      }
      const raw = row.session || {};
      const still = [...new Set([...(raw.tracks || []), ...(raw.buses || [])].flatMap((x) => stillMods(x?.inserts)).concat(stillMods(raw.masterInserts)))];
      const s = cleanSession(row.session);
      if (asCopy) s.name = `${s.name} (from ${DAW_NAMES[row.app] || "another DAW"})`.slice(0, 60);
      s.tracks = s.tracks.map((t) => ({ ...t, inserts: cleanInserts(t.inserts) }));
      s.masterInserts = cleanInserts(s.masterInserts);
      s.buses = (s.buses || []).map((b) => ({ ...b, inserts: cleanInserts(b.inserts) }));
      let lost = 0;
      for (const sid of Object.keys(s.sources)) {
        if (daw.buffer(sid)) continue;
        const blob = await getSource(sid);
        if (!blob) { lost += 1; continue; }
        try {
          const meta = await daw.decode(await blob.arrayBuffer(), s.sources[sid].name);
          daw.adopt(sid, daw.buffer(meta.id));
        } catch { lost += 1; }
      }
      if (mine !== openSeq.current) return;
      setMissing(lost); setStilled(still);
      // The steps that were there when it was last saved (a crash or a reload keeps Undo), cleaned like the session itself.
      const again = (x) => { const y = cleanSession(x); y.tracks = y.tracks.map((t) => ({ ...t, inserts: cleanInserts(t.inserts) })); y.masterInserts = cleanInserts(y.masterInserts); y.buses = (y.buses || []).map((b) => ({ ...b, inserts: cleanInserts(b.inserts) })); return y; };
      try {
        past.current = asCopy ? [] : (row.history?.past || []).slice(-undoCapRef.current).map(again);
        future.current = asCopy ? [] : (row.history?.future || []).map(again);
      } catch { past.current = []; future.current = []; }
      setCloudOn(!asCopy && !!row.cloud?.on); setOptedOut(!asCopy && !!row.cloud?.optedOut); setCloudMsg("");
      asOpened.current = asCopy ? null : s; asSent.current = !asCopy && !!row.cloud?.of && row.cloud.of === row.updated;
      setSharedRef.current(asCopy ? null : row.shared || null);
      put(s); setSessionId(asCopy ? uid("ses") : id); setSelected(null); setPlayhead(0); setBounced(null); setUpload(null);
    } catch (e) { if (mine === openSeq.current) setErr(e.message); } finally { if (mine === openSeq.current) setBusy(""); }
  }, [daw]);

  useEffect(() => {
    refreshList().then(() => listSessions().then((rows) => {
      const last = rows.find((r) => r.app === workflow.app);
      if (last && !handed.current) open(last.id);
    }).catch(() => setStoreErr("This browser isn't keeping sessions here (private window or blocked site data), so this session lasts until the tab closes.")));
    api("/api/economy/dawz/").then((d) => setNote(d?.plugin_note || "")).catch(() => {});
    api("/api/economy/uploads/").then(setStorage).catch(() => {});
    return () => daw.destroy();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Autosave, a moment after the last edit. `dirty` is true from an edit until the device has it, so leaving in that moment can say so,
  // and the same save is run at once when the tab is hidden or closed and when this screen is left — an edit made in the last 800 ms
  // used to be dropped by the timer's own cleanup when the member switched app.
  const dirty = useRef(false);
  const sidRef = useRef(sessionId);
  sidRef.current = sessionId;
  const isBlank = (x) => !lengthOf(x) && !Object.keys(x.sources).length && x.tracks.length === 1;
  const flushNow = useCallback(() => {
    if (!dirty.current || isBlank(sRef.current)) return Promise.resolve();
    return saveSession(sidRef.current, workflow.app, sRef.current, undefined, histOf()).then(() => { dirty.current = false; }).catch(() => {});
  }, [workflow.app]);
  useEffect(() => {
    if (session === asOpened.current) { dirty.current = false; return undefined; }     // only opened: not an edit, so its time stays as it was
    dirty.current = true;
    const t = setTimeout(() => {
      if (isBlank(session)) { dirty.current = false; return; }
      saveSession(sessionId, workflow.app, session, undefined, histOf()).then(() => {
        if (sRef.current === session) dirty.current = false;
        setStoreErr(""); setSavedAt(Date.now()); refreshList();
        // Ask once for storage the browser will not clear to make room: without it, a phone short on space may drop a session.
        if (!askedKeep.current) { askedKeep.current = true; askToKeep().then((ok) => { if (!ok) setKeepNote(true); }); }
      }).catch((e) => setStoreErr(`Couldn't keep this session on the device: ${e.message}`));
    }, 800);
    return () => clearTimeout(t);
  }, [session, sessionId, workflow.app, refreshList]);
  const askedKeep = useRef(false);
  const [keepNote, setKeepNote] = useState(false);
  useEffect(() => {
    const out = () => { if (document.visibilityState === "hidden") flushNow(); };
    document.addEventListener("visibilitychange", out);
    window.addEventListener("pagehide", flushNow);
    return () => { document.removeEventListener("visibilitychange", out); window.removeEventListener("pagehide", flushNow); flushNow(); };
  }, [flushNow]);
  // Closing or reloading in the middle of a take loses it (the take is held in memory until Stop), and closing in the moment before the
  // device has the last edit loses that: both ask first.
  useEffect(() => {
    const ask = (e) => { if (recording || dirty.current) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [recording]);

  // Kept on the account: shortly after the last edit (after the device's own save has landed), send it up. A send that fails is
  // tried again — after 30 seconds, when the connection returns, or when the tab is hidden — so a dropped connection delays the
  // copy rather than ending it. Three failures in a row stop the timed retries and say so; the next change tries again.
  useEffect(() => {
    if (!cloudOn || (session === asOpened.current && asSent.current)) { pendingSync.current = false; return undefined; }
    pendingSync.current = true;
    const t = setTimeout(() => {
      syncSession(sessionId, (pct) => { if (sidRef.current === sessionId) setCloudMsg(`Sending it to your account… ${pct}%`); }).then(() => {
        pendingSync.current = false; failures.current = 0;
        setCloudMsg(`On your account · ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`);
      }).catch((e) => {
        failures.current += 1;
        const again = failures.current < 3;
        setCloudMsg(`Not on your account yet: ${e.message}${again ? " It will try again." : " It will try again after your next change."}`);
        if (again) setTimeout(() => setSyncAgain((n) => n + 1), 30000);
      });
    }, 2000);
    return () => clearTimeout(t);
  }, [session, sessionId, cloudOn, syncAgain]);
  // A dropped connection coming back is a reason to send now, not at the next edit.
  useEffect(() => {
    const back = () => setSyncAgain((n) => n + 1);
    window.addEventListener("online", back);
    return () => window.removeEventListener("online", back);
  }, []);
  // A hidden tab (another app in front, a locked phone) sends what is pending now: the device copy first, then the account.
  useEffect(() => {
    const hidden = () => {
      if (document.visibilityState !== "hidden" || !cloudOn || !pendingSync.current) return;
      saveSession(sessionId, workflow.app, sRef.current).then(() => syncSession(sessionId))
        .then(() => { pendingSync.current = false; failures.current = 0; }).catch(() => {});
    };
    document.addEventListener("visibilitychange", hidden);
    return () => document.removeEventListener("visibilitychange", hidden);
  }, [cloudOn, sessionId, workflow.app]);
  // Closing or reloading while a change has not reached the account yet asks first.
  useEffect(() => {
    const ask = (e) => { if (cloudOn && pendingSync.current) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [cloudOn]);
  // What turning it on would add to storage, said before the switch.
  useEffect(() => {
    if (cloudOn) return undefined;
    let live = true;
    sizeToSend(session).then((n) => { if (live) setCloudBytes(n); }).catch(() => {});
    return () => { live = false; };
  }, [session.sources, cloudOn]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- automation writing (latch): while it plays with Write on, a fader or pan the member moves
  // is recorded at the playhead; that param follows the hand, not its lane, until playback stops,
  // and then the pass is written into the lane (automation.js writePass). ----
  const [lim, setLim] = useState(null);
  useEffect(() => { loadLimits().then(setLim).catch(() => {}); }, []);
  // Undo reaches back as far as the plan says: Free 3, Premium 6, StatZ unlimited. "Unlimited" runs to the engine's own bound, so a long
  // session cannot grow without end. If the number cannot be read (limits not loaded, or an older server without the key) it stays at the
  // old 100: a limit that fails closed would cut Undo down for everybody on one failed request. Redo is never counted against it.
  const HISTORY_MAX = 1000;
  const undoSteps = lim && "daw_undo_steps" in lim ? lim.daw_undo_steps : 100;     // a number, or null = unlimited
  undoCapRef.current = undoSteps == null ? HISTORY_MAX : undoSteps;
  const undoTitle = undoSteps == null
    ? "Undo: your plan goes back as far as you like"
    : `Undo: your plan goes back ${undoSteps} edit${undoSteps === 1 ? "" : "s"} (${past.current.length} available now).${lim?.tier === "free" ? ` Premium goes back ${lim?.tiers?.premium?.daw_undo_steps ?? 6}, StatZ as far as you like.` : lim?.tier === "premium" ? " StatZ goes back as far as you like." : ""}`;
  // Tracks per session are the tier's (Corey: Free 3, Premium 6, StatZ unlimited — the shared count).
  // A session already over it keeps every track; only adding is refused, and the screen says so.
  const trackCapLine = (lead = "") => `${lead ? `${lead} ` : ""}${tierCap} tracks is your plan's limit${lim?.tier === "free" ? ` — Premium has ${lim?.tiers?.premium?.imagez_layers ?? 6}, StatZ unlimited` : " — StatZ is unlimited"}.`;
  const addOneTrack = () => {
    if (tierCap != null && sRef.current.tracks.length >= tierCap) { setMsg(trackCapLine("Couldn't add a track:")); return; }
    commit((s) => addTrack(s, undefined, tierCap));
  };
  // A clone is one more track, so the plan's count refuses it exactly as it refuses Add, with the same sentence. A copy with no
  // room for its clips is said plainly. The rule is session.js's (cloneBlockedBy), read here and by the button alike.
  const cloneWhy = (id) => cloneBlockedBy(sRef.current, id, tierCap);
  const cloneOne = (id) => {
    const why = cloneWhy(id);
    if (why === "cap") { setMsg(trackCapLine("Couldn't clone a track:")); return; }
    if (why) { setMsg(why === "gone" ? "That track isn't in this session." : "There's no room in this session for another copy of these clips."); return; }
    const name = nameOf(id);
    commit((s) => cloneTrack(s, id, tierCap));
    restartIfPlaying();
    setMsg(`Cloned ${name}. The copy sits after it — mute it to keep the original alone, or leave both playing.`);
  };
  // Automation is StatZ's (or the daily sample's) — Corey's call. A lane drawn while it was
  // allowed keeps playing and bouncing after; only drawing and writing lock.
  const { s: statz } = useStatzTrial();
  const autoAllowed = !!(statz?.is_statz || statz?.active);
  // A session with sound in it goes on the account by itself, on every plan, unless the member took that session off the
  // account (optedOut) or switched automatic keeping off. A new session stays off until it has something in it. The plan
  // sets how much storage the sounds may take, never whether they are kept.
  const hasContent = lengthOf(session) > 0 || Object.keys(session.sources || {}).length > 0 || session.tracks.length > 1;
  useEffect(() => {
    if (!autoAccount || cloudOn || optedOut || !hasContent) return;
    setCloudOn(true);
    setCloudMsg("Kept on your account automatically: each change is saved there within a few seconds.");
  }, [autoAccount, cloudOn, optedOut, hasContent]);
  const [writeAuto, setWriteAuto] = useState(false);
  const writeBuf = useRef({});                    // "trackId|param" -> [{ t, v }]
  // Latch keeps writing from your first move until Stop; Touch writes only while you hold the control and goes back to the
  // lane the moment you let go (a pause of 0.4 s with no movement counts as letting go).
  // Trim (Pro Tools): writes like Latch, but a volume move shifts the lane by how far the fader went instead of replacing it.
  const [autoMode, setAutoModeRaw] = useState(() => { try { const m = localStorage.getItem("mcz_daw_automode"); return m === "touch" || m === "trim" ? m : "latch"; } catch { return "latch"; } });
  const writeStart = useRef({});                  // "trackId|volume" -> the fader's dB when the pass began (Trim's zero)
  const setAutoMode = (m) => { setAutoModeRaw(m); try { localStorage.setItem("mcz_daw_automode", m); } catch { /* per-visit */ } };
  const touchTimers = useRef({});
  const tierCap = lim && "imagez_layers" in lim ? lim.imagez_layers : undefined;
  const liveView = (s) => {
    const keys = Object.keys(writeBuf.current);
    if (!keys.length) return s;
    return { ...s, tracks: s.tracks.map((t) => {
      const mine = keys.filter((k) => k.startsWith(`${t.id}|`)).map((k) => k.split("|")[1]);
      if (!mine.length) return t;
      const auto = { ...(t.auto || {}) };
      for (const p of mine) auto[p] = { ...laneOf(t, p), on: false };
      return { ...t, auto };
    }) };
  };
  // One pass written onto its lane: Trim shifts a volume lane by the fader's offset, everything else replaces what was there.
  const passInto = (tr, param, pts, k) => (autoMode === "trim" && param === "volume" && k in writeStart.current
    ? trimPass(laneOf(tr, param), pts, writeStart.current[k])
    : writePass(param, laneOf(tr, param), pts));
  const flushWrites = () => {
    const buf = writeBuf.current;
    writeBuf.current = {};
    const keys = Object.keys(buf).filter((k) => buf[k].length);
    if (!keys.length) { writeStart.current = {}; return; }
    commit((s) => keys.reduce((acc, k) => {
      const [id, param] = k.split("|");
      const tr = acc.tracks.find((t) => t.id === id);
      return tr ? setAuto(acc, id, param, passInto(tr, param, buf[k], k)) : acc;
    }, s));
    writeStart.current = {};
    setMsg(`Wrote ${keys.length === 1 ? "an automation pass" : `${keys.length} automation passes`}${autoMode === "trim" ? " (Trim: a volume lane kept its shape and moved by your fader)" : ""}. In Tracks, pick the lane on a track to see the line and move its points.`);
  };
  const flushKey = (k) => {
    const pts = writeBuf.current[k];
    delete writeBuf.current[k];
    if (!pts || !pts.length) return;
    const [id, param] = k.split("|");
    commit((s) => {
      const tr = s.tracks.find((t) => t.id === id);
      return tr ? setAuto(s, id, param, passInto(tr, param, pts, k)) : s;
    });
    setMsg("Wrote a touch pass: the lane takes over again where you let go. Undo takes it away.");
  };
  const recordWrite = (id, patch) => {
    if (!writeAuto || recording || !autoAllowed) return;
    const pos = daw.position();
    if (pos == null) return;
    for (const [key, param] of [["gain", "volume"], ["pan", "pan"]]) {
      if (!(key in patch)) continue;
      const k = `${id}|${param}`;
      if (!writeBuf.current[k]) {
        writeBuf.current[k] = [];
        const tr = sRef.current.tracks.find((t) => t.id === id);
        if (param === "volume" && tr) writeStart.current[k] = tr.gain;      // where the fader sat when the pass began
      }
      writeBuf.current[k].push({ t: pos, v: Number(patch[key]) });
      if (autoMode === "touch") {
        clearTimeout(touchTimers.current[k]);
        touchTimers.current[k] = setTimeout(() => flushKey(k), 400);
      }
    }
  };

  // An effect's knob turned while it plays, with Write on: each changed setting is written to its own lane, Latch or Touch as
  // the faders are (Trim only shifts volume, so an effect setting writes as Latch in Trim).
  const recordFxWrite = (tr, list) => {
    if (!writeAuto || recording || !autoAllowed) return;
    const pos = daw.position();
    if (pos == null) return;
    for (const ins of list) {
      const was = (tr.inserts || []).find((i) => i.id === ins.id);
      if (!was) continue;
      for (const [p, v] of Object.entries(ins.params || {})) {
        if (was.params?.[p] === v) continue;
        const key = fxKey(ins, p);
        if (!specOfFx(key)) continue;
        const k = `${tr.id}|${key}`;
        (writeBuf.current[k] ||= []).push({ t: pos, v: Number(v) });
        if (autoMode === "touch") {
          clearTimeout(touchTimers.current[k]);
          touchTimers.current[k] = setTimeout(() => flushKey(k), 400);
        }
      }
    }
  };

  // Faders and pans reach a playing session without a restart (automation included).
  useEffect(() => { daw.setLive(liveView(session)); }, [daw, session]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fit the whole session on screen. Automatic when a session opens or first gets audio (until the member zooms by hand);
  // the Fit button does it on demand. Free at every tier: seeing your own session is not a feature.
  const fitZoom = (byHand = false) => {
    const len = lengthOf(sRef.current);
    const w = (document.querySelector("[data-timeline]")?.clientWidth || 0) - 24;
    if (len <= 0 || w <= 0) return;
    setZoomRaw(clampZoom(w / (len * 1.05)));
    zoomedByHand.current = byHand;
  };
  const sessionLen = lengthOf(session);
  // Loops, the drummer, the rack and the songwriter make their audio at the tempo where it lands (the playhead), so a part placed after
  // a tempo change is made at that tempo. One tempo per part: a part that crosses a change does not follow it.
  const bpmHere = Math.round(tempoAt(session, playhead));
  useEffect(() => {
    zoomedByHand.current = false;
  }, [sessionId]);                                 // a different session: fit again
  useEffect(() => {
    if (zoomedByHand.current || !sessionLen || recording) return undefined;   // never rescale under a take being recorded
    const id = requestAnimationFrame(() => fitZoom(false));
    return () => cancelAnimationFrame(id);
  }, [sessionLen, sessionId, view]);               // eslint-disable-line react-hooks/exhaustive-deps
  // Rotating a phone or resizing the window re-fits too, until the member has zoomed by hand.
  useEffect(() => {
    const on = () => { if (!zoomedByHand.current && !recording) fitZoom(false); };
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, [recording]); // eslint-disable-line react-hooks/exhaustive-deps
  // Loop exactly the selected region (its start to its end), on. No selection says so rather than guessing.
  const loopSelected = () => {
    const r = selected && session.tracks.flatMap((t) => regionsOf(t)).find((x) => x.id === selected);
    if (!r) { setMsg("Select a region first (click it), then press Shift+L — or drag in the loop lane above the ruler."); return; }
    commit((s) => setLoop(s, r.at, endOf(r)));
    setMsg(`Looping ${minSec(r.at)} to ${minSec(endOf(r))}. Press L to turn it off, Space to hear it.`);
  };
  const lockLoop = useRef(false);
  // The playhead while playing.
  useEffect(() => {
    if (!playing) return undefined;
    let raf = 0; let last = 0;
    const tick = (now) => {
      const p = daw.position();
      if (p != null && punchRef.current && p >= punchRef.current.out) { punchRef.current = null; recordRef.current?.(); return; }       // punch out: the take stops itself
      if (cycleInfo.current) { const c = cycleInfo.current; setCyclePass(Math.floor((performance.now() - c.t0) / 1000 / c.len) + 1); }
      if (p != null) { headRef.current = p; if (now - last > 50) { setPlayhead(p); last = now; } }
      const sp = !recording && p != null ? lockSpan() : null;
      if (sp && p >= sp.end && !lockLoop.current) {
        if (lockLoopOn) { lockLoop.current = true; startPlay(sp.start).finally(() => { lockLoop.current = false; }); }       // held to the selection: round again
        else { stopPlay(); setPlayhead(sp.start); headRef.current = sp.start; return; }                                          // loop off: stop at the end, ready to play it again
      }
      if (!recording && p != null && !(sRef.current.loop?.on && p <= sRef.current.loop.end + 0.05) && p > lengthOf(sRef.current) + 2 && lengthOf(sRef.current) > 0) { stopPlay(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, recording]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- transport ----
  const startPlay = async (from = playhead) => {
    setErr("");
    flushWrites();
    try { daw.resetPeak(); setClipDb(null); await daw.play(sRef.current, clampHead(from), { click }); setPlaying(true); } catch (e) { setErr(e.message); }
  };
  // Copies of the same audio on several tracks. Stacked copies of one recording comb and partly cancel, which
  // sounds like static — and a folder of exports often holds several. Each track's envelope is worked out once
  // per region and kept, so this costs nothing on the next render.
  const envCache = useRef(new Map());
  const copies = useMemo(() => {
    const items = [];
    for (const t of session.tracks) {
      if (t.mute) continue;
      const r = playlistOf(t).regions[0];
      const buf = r && daw.buffer(r.src);
      if (!buf) continue;
      const key = `${r.src}|${r.in}|${r.out}`;
      if (!envCache.current.has(key)) envCache.current.set(key, envelopeOf(buf, r.in, r.out));
      items.push({ id: t.id, env: envCache.current.get(key) });
    }
    return sameAudioGroups(items);
  }, [session.tracks, session.sources, daw]); // eslint-disable-line react-hooks/exhaustive-deps
  const nameOf = (id) => session.tracks.find((t) => t.id === id)?.name || "a track";
  // Ticked tracks, for doing one thing to many. Ticking is free; "Select all" is StatZ's (SelectAllBar).
  const [picked, setPicked] = useState([]);
  const pickedLive = picked.filter((id) => session.tracks.some((t) => t.id === id));
  const toPicked = (patch, word) => {
    commit((s) => pickedLive.reduce((acc, id) => setTrack(acc, id, patch), s));
    setMsg(`${word} ${pickedLive.length} track${pickedLive.length === 1 ? "" : "s"}. Undo puts them back.`);
  };
  const removePicked = () => {
    if (pickedLive.length >= session.tracks.length) { setErr("A session keeps at least one track — leave one unticked."); return; }
    if (!window.confirm(`Remove ${pickedLive.length} track${pickedLive.length === 1 ? "" : "s"}? Undo puts them back.`)) return;
    commit((s) => pickedLive.reduce((acc, id) => removeTrack(acc, id), s));
    setPicked([]);
  };
  // Every copy but the first of each group: what the AI prompt and the checks leave out, so they work on the
  // fewest tracks that still hold every recording once.
  const copyIds = useMemo(() => new Set(copies.flatMap((g) => g.slice(1))), [copies]);
  // StatZ (or the sample): copies that arrive with an import are removed by themselves, said, and undoable.
  // Only right after an import — copies a member made on purpose later are theirs to keep.
  const justImported = useRef(0);
  const [cleaned, setCleaned] = useState(null);    // { n, names } — what StatZ removed, on its own line
  useEffect(() => {
    // Watch the whole import, not just its first copy: files land one by one, and a third copy arriving after
    // the first clean-up must be caught too. The window closes 20 s after the import started.
    if (!copies.length || !justImported.current || Date.now() - justImported.current > 20000) return;
    if (!(statz?.is_statz || statz?.active)) return;
    const n = copies.reduce((a, g) => a + g.length - 1, 0);
    const names = copies.map((g) => nameOf(g[0]));
    commit((s) => copies.flatMap((g) => g.slice(1)).reduce((acc, id) => removeTrack(acc, id), s));
    setCleaned((c) => ({ n: (c?.n || 0) + n, names: [...new Set([...(c?.names || []), ...names])] }));
  }, [copies]); // eslint-disable-line react-hooks/exhaustive-deps
  const muteCopies = (g) => { commit((s) => g.slice(1).reduce((acc, id) => setTrack(acc, id, { mute: true }), s)); setMsg(`Muted ${g.length - 1} cop${g.length === 2 ? "y" : "ies"} — ${nameOf(g[0])} plays on its own. Undo puts them back.`); };
  const removeCopies = (g) => { commit((s) => g.slice(1).reduce((acc, id) => removeTrack(acc, id), s)); setMsg(`Removed ${g.length - 1} cop${g.length === 2 ? "y" : "ies"} of ${nameOf(g[0])}. Undo puts them back.`); };

  // Clipping, said while it happens: the loudest peak since Play, checked four times a second. Over 0 dBFS the
  // output distorts, and across a whole song that is static, not music.
  const [clipDb, setClipDb] = useState(null);
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => { const p = daw.peak(); if (p > 0.05) setClipDb(Math.round(p * 10) / 10); }, 250);
    return () => clearInterval(t);
  }, [playing, daw]);
  const fixClip = () => {
    const down = Math.ceil((clipDb || 0) + 1);
    commit((s) => ({ ...s, tracks: s.tracks.map((t) => ({ ...t, gain: shiftFader(t.gain, -down) })) }));
    setClipDb(null);
    setMsg(`Every fader down ${down} dB — the balance between tracks is the same. Undo puts it back.`);
    if (playing) { stopPlay(); }
  };
  const stopPlay = () => {
    const p = daw.stop();
    setPlaying(false);
    flushWrites();
    if (p != null) setPlayhead(p);
  };
  // Lock the playhead to the selected clips: while on, the playhead stays inside the span of what is selected (the rectangle's clips, or the
  // clicked clip). Selecting jumps it to the start, clicks outside land on the nearest edge, and playing loops that span. Off, nothing is held.
  const [lockHead, setLockHeadRaw] = useState(() => { try { return localStorage.getItem("mcz_daw_lockhead") === "1"; } catch { return false; } });
  const setLockHead = (on) => { setLockHeadRaw(on); try { localStorage.setItem("mcz_daw_lockhead", on ? "1" : "0"); } catch { /* this session only */ } };
  const [lockLoopOn, setLockLoopRaw] = useState(() => { try { return localStorage.getItem("mcz_daw_lockloop") !== "0"; } catch { return true; } });
  const setLockLoop = (on) => { setLockLoopRaw(on); try { localStorage.setItem("mcz_daw_lockloop", on ? "1" : "0"); } catch { /* this session only */ } };
  const lockSpan = () => {
    if (!lockHead) return null;
    const ids = multi.length ? multi : selected ? [selected] : [];
    const rs = ids.map((id) => findRegion(sRef.current, id)?.region).filter(Boolean);
    return rs.length ? { start: Math.min(...rs.map((r) => r.at)), end: Math.max(...rs.map((r) => endOf(r))) } : null;
  };
  const clampHead = (t) => { const sp = lockSpan(); return sp ? Math.min(sp.end, Math.max(sp.start, t)) : t; };
  const seek = (t) => {
    const at = clampHead(Math.max(0, t));
    setPlayhead(at); headRef.current = at;
    if (playing && !recording) startPlay(at);
  };
  // A click on the timeline lands on the grid while Snap is on; a jump to a marker never does (it goes exactly there).
  const seekClick = (t) => seek(snapIf(sRef.current || session, t));
  // Clips selected by a rectangle on the timeline (EditWindow). Ids; the actions below act on every one.
  const [multi, setMulti] = useState([]);
  // Clicking a clip opens its menu (EditWindow): split here, mute, normalize. Shared by every DAW, since they all draw this window.
  const onSplitAt = (id, t) => {
    const s0 = sRef.current;
    const at = snapIf(s0, t);
    if (splitRegion(s0, id, at) === s0) { setMsg("Can't cut there: too close to the edge of the clip, or the session is at its clip limit."); return; }
    commit((s) => splitRegion(s, id, at));
    restartIfPlaying();
    setMsg("Cut. Undo joins the pieces back.");
  };
  const onClipPatch = (id, patch) => { commit((s) => updateRegion(s, id, patch)); restartIfPlaying(); };
  // Normalize one clip: measure it alone (every other track silenced, its own level at 0), then set its level so the loudest
  // moment sits at the target. Peak, not loudness, like the track version.
  const normalizeClip = async (id) => {
    setErr("");
    const cur = sRef.current;
    const owner = cur.tracks.find((t) => playlistOf(t).regions.some((r) => r.id === id));
    if (!owner) { setMsg("That clip isn't in this session."); return; }
    const clip = playlistOf(owner).regions.find((r) => r.id === id);
    const solo = { ...cur, master: 0, masterInserts: [], buses: [], tracks: cur.tracks.map((x) => (x.id === owner.id
      ? { ...x, solo: true, mute: false, gain: 0, playlists: x.playlists.map((p, i) => (i === x.active ? { ...p, regions: [{ ...clip, gain: 0, mute: false }] } : p)) }
      : { ...x, solo: false, mute: true, soloSafe: false })) };
    const buf = await daw.bounce(solo, { tail: 0 });
    const channels = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
    const res = normalizeGain(channels);
    if (!res) { setMsg("That clip is silent, so there's nothing to normalize."); return; }
    commit((s) => updateRegion(s, id, { gain: res.gain }));
    restartIfPlaying();
    setMsg(`Normalized the clip: its loudest moment was ${res.peakDb} dB and is now ${NORMALIZE_TARGET_DB} dBFS${res.clamped ? " (the fader's limit, so not quite there)" : ""}. Undo puts the old level back.`);
  };
  // Choosing clips (or turning the lock on) takes the playhead to the start of them when it is outside.
  useEffect(() => {
    const sp = lockSpan();
    if (!sp || recording) return;
    const at = headRef.current ?? playhead;
    if (at < sp.start - 0.001 || at > sp.end + 0.001) seek(sp.start);
  }, [lockHead, selected, multi.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  const restartIfPlaying = () => { if (playing && !recording) startPlay(headRef.current); };

  // ---- stem transposition: a track up or down in key, its tempo kept (pitch.js) ----
  // The range is the tier's (Corey's numbers: Free ±3, Premium ±6, StatZ ±12), read from the server.
  const keyRange = rangeFor(lim && "imagez_layers" in lim ? lim.imagez_layers : 12);
  // Arsenal's Pro Tools edits are a few times a day (server `dawpro.py`: Free 3, Premium 6, StatZ 12; pitch has its own count).
  // Asked BEFORE the press so the button says what is left; recorded AFTER the edit finished, so a failed one costs nothing.
  // If the numbers can't be read nothing is blocked — a limit that fails closed would be a door out.
  const [pro, setPro] = useState(null);
  useEffect(() => { api("/api/economy/dawz/pro/").then(setPro).catch(() => {}); }, []);
  const proFor = (kind) => (pro ? (kind === "pitch" ? pro.pitch : pro) : null);
  // `compact` is for the track header, which is narrow: "· 12 left" there, the full "12 of 12 left today" in the wide clip panel.
  const proLeft = (kind, compact = false) => { const st = proFor(kind); return st ? (st.unlimited ? "" : compact ? ` · ${st.left} left` : ` · ${st.left} of ${st.limit} left today`) : ""; };
  const proOk = (kind) => {
    const st = proFor(kind);
    if (!st || st.can !== false) return true;
    const nxt = st.next_limit;
    setErr(`You've used ${st.used} of ${st.limit} ${kind === "pitch" ? "pitch changes" : "Pro Tools edits"} in the last ${st.window_hours} hours — your plan's number.${nxt === false ? "" : ` The next plan up allows ${nxt === null ? "any number" : nxt} a day.`} Nothing was changed.`);
    return false;
  };
  const proRecord = (kind) => api("/api/economy/dawz/pro/", { method: "POST", body: { kind } })
    .then((d) => setPro((p) => (kind === "pitch" ? { ...(p || {}), pitch: d.pro } : { ...d.pro, pitch: p?.pitch })))
    .catch(() => {});
  const fineLimit = fineCap(lim ? lim.daw_pitch_tenths : undefined);
  const transposeTrack = async (trackId, semis, { counted = false } = {}) => {
    const tr = sRef.current.tracks.find((t) => t.id === trackId);
    if (!tr) return;
    if (!fineOk(semis, fineLimit)) { setErr(fineNote(fineLimit)); return; }
    if (Math.abs(semis) > keyRange) { setErr(`Your tier moves a stem up to ±${keyRange} semitones — Premium ±6, StatZ a full octave.`); return; }
    const regions = tr.playlists[tr.active]?.regions || [];
    if (!regions.length) {
      // Nothing to shift yet: the pitch is the track's, and the next take or file that lands on it is shifted to match (keepPitch).
      commit((s) => setTrack(s, trackId, { semis }));
      setErr(""); setMsg(semis ? `${tr.name} is set to ${semis > 0 ? "+" : ""}${semis} semitone${Math.abs(semis) === 1 ? "" : "s"}. Whatever you record or drop on it next is shifted by that; set it to 0 for the original.` : `${tr.name} is back in its original key.`);
      return;
    }
    if (counted && semis && !proOk("pitch")) return;
    setErr(""); setBusy(`Moving ${tr.name} ${semis > 0 ? "up" : "down"} ${Math.abs(semis)} semitone${Math.abs(semis) === 1 ? "" : "s"}…`);
    try {
      const made = new Map();   // original source -> shifted source, so a source shared by regions is shifted once
      const patches = [];
      for (const r of regions) {
        const base = r.orig || r.src;
        if (!semis) { patches.push([r.id, { src: base, orig: undefined, semis: 0 }]); continue; }
        if (r.orig && r.semis === semis) continue;   // already made at this pitch: a new take on the track must not re-shift the old ones
        if (!made.has(base)) {
          const buf = daw.buffer(base);
          if (!buf) throw new Error("A recording on that track isn't loaded — reopen the session and try again.");
          await new Promise((res) => setTimeout(res, 0));   // let the busy line paint before the work
          const chans = pitchShift(Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i)), buf.sampleRate, semis);
          const out = new AudioBuffer({ numberOfChannels: chans.length, length: chans[0].length, sampleRate: buf.sampleRate });
          chans.forEach((c, i) => out.copyToChannel(c, i));
          const id = `${base}k${semis < 0 ? "m" : "p"}${String(Math.abs(semis)).replace(".", "d")}`;
          daw.adopt(id, out);
          made.set(base, { id, out, name: `${sRef.current.sources[base]?.name || "Audio"} (${semis > 0 ? "+" : ""}${semis})` });
        }
        patches.push([r.id, { src: made.get(base).id, orig: base, semis }]);
      }
      commit((s) => {
        let cur = s;
        for (const { id, out, name } of made.values()) cur = addSource(cur, { id, name, duration: out.duration, channels: out.numberOfChannels, rate: out.sampleRate });
        for (const [rid, patch] of patches) cur = updateRegion(cur, rid, patch);
        return setTrack(cur, trackId, { semis });
      });
      for (const { id, out } of made.values()) { try { await putSource(id, daw.toWav(out, 24)); } catch { setStoreErr("The new key is in this session but couldn't be kept on the device — bounce or save before closing the tab."); } }
      if (counted && semis && made.size) proRecord("pitch");
      setMsg(semis ? `${tr.name} is now ${semis > 0 ? "+" : ""}${semis} semitone${Math.abs(semis) === 1 ? "" : "s"}, same tempo. Set it back to 0 for the original.` : `${tr.name} is back in its original key.`);
    } catch (e) { setErr(e.message || "Couldn't transpose that track."); } finally { setBusy(""); }
  };

  // A track's pitch covers everything that lands on it afterwards, not only what was there when it was set: record a take or
  // drop a file on a track at +0.9 and it is shifted for you, from the recording, which is kept (0 gives it back).
  const keepPitch = async (trackIds) => {
    for (const id of trackIds) {
      const tr = sRef.current.tracks.find((t) => t.id === id);
      if (!tr || !tr.semis) continue;
      const waiting = (tr.playlists[tr.active]?.regions || []).some((r) => !(r.orig && r.semis === tr.semis));
      if (waiting) await transposeTrack(id, tr.semis);
    }
  };

  // Several clips at once. Each action is one edit (Undo reverses it); normalize and transpose are per clip, as the single-clip ones are.
  const deleteMany = (ids) => {
    const live = ids.filter((id) => findRegion(sRef.current, id));
    if (!live.length) return;
    commit((s) => live.reduce((a, id) => removeRegion(a, id), s));
    setMulti([]); restartIfPlaying();
    setMsg(`Deleted ${live.length} clip${live.length === 1 ? "" : "s"}. Undo brings ${live.length === 1 ? "it" : "them"} back.`);
  };
  // Dragging a selected clip moves every selected clip by the same amount of time, keeping their spacing.
  const moveMany = (ids, dt) => {
    const cur = sRef.current;
    const moves = ids.map((id) => ({ id, at: Math.max(0, (findRegion(cur, id)?.region.at ?? 0) + dt) })).filter((m) => findRegion(cur, m.id));
    if (!moves.length) return;
    commit((s) => moves.reduce((a, m) => moveRegion(a, m.id, m.at), s));
    restartIfPlaying();
  };
  const normalizeMany = async (ids) => {
    for (const id of ids.filter((x) => findRegion(sRef.current, x))) await normalizeClip(id);
  };
  const transposeMany = async (ids, delta) => {
    for (const id of ids) {
      const h = findRegion(sRef.current, id);
      if (h) await transposeClip(id, (h.region.semis || 0) + delta);
    }
  };

  // ---- clip pitch edit: one region up or down (semitones + cents), its length kept. Same engine and tier range as
  // the track transpose; always made from the original recording, so 0 / 0 gives it back exactly. Free, on the device.
  const [clipSemi, setClipSemi] = useState(0);
  const [clipCents, setClipCents] = useState(0);
  // One clip to a pitch (semitones, from its original recording). Used by the clip editor and the clip menu alike, so both obey
  // the same tier range, the same daily pitch count and the same "0 gives the original back".
  const transposeClip = async (regionId, want) => {
    const hit = regionId && findRegion(sRef.current, regionId);
    if (!hit) return;
    const r = hit.region, semis = Math.round(want * 100) / 100;
    if (isNotes(r) && r.midi.sound !== "drums" && Number.isInteger(semis)) {      // notes move as notes: exact, and not a pitch change of the day's
      if (!semis) return;
      const notes = shiftNotes(r.midi, semis);
      if (!notes) { setErr("That would push a note off the end of the keyboard, so nothing moved."); return; }
      await remakeClip(regionId, { ...r.midi, notes }, `${r.name.replace(/\.wav$/i, "")} is ${Math.abs(semis)} semitone${Math.abs(semis) === 1 ? "" : "s"} ${semis > 0 ? "higher" : "lower"}. Undo puts it back.`);
      return;
    }
    if (!fineOk(semis, fineLimit)) { setErr(fineNote(fineLimit)); return; }
    if (Math.abs(semis) > keyRange) { setErr(`Your tier moves a clip up to ±${keyRange} semitones — Premium ±6, StatZ a full octave.`); return; }
    const base = r.orig || r.src;
    if (semis && !proOk("pitch")) return;
    setErr(""); setMsg("");
    if (!semis) { commit((s) => updateRegion(s, r.id, { src: base, orig: undefined, semis: 0 })); setMsg(`“${r.name}” is back at its original pitch.`); return; }
    const buf = daw.buffer(base);
    if (!buf) { setErr("That clip's sound isn't loaded — reopen the session and try again."); return; }
    setBusy("Shifting the clip's pitch…");
    try {
      await new Promise((res) => setTimeout(res, 0));
      const chans = pitchShift(Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i)), buf.sampleRate, semis);
      const out = new AudioBuffer({ numberOfChannels: chans.length, length: chans[0].length, sampleRate: buf.sampleRate });
      chans.forEach((c, i) => out.copyToChannel(c, i));
      const id = `${base}c${semis < 0 ? "m" : "p"}${String(Math.abs(semis)).replace(".", "_")}`;
      daw.adopt(id, out);
      const label = `${semis > 0 ? "+" : ""}${semis}`;
      commit((s) => updateRegion(addSource(s, { id, name: `${sRef.current.sources[base]?.name || "Audio"} (${label})`, duration: out.duration, channels: out.numberOfChannels, rate: out.sampleRate }), r.id, { src: id, orig: base, semis }));
      try { await putSource(id, daw.toWav(out, 24)); } catch { setStoreErr("The new pitch is in this session but couldn't be kept on the device — bounce or save before closing the tab."); }
      proRecord("pitch");                       // counted once the shift has finished, so a failed one costs nothing
      setMsg(`“${r.name}” is now ${label} semitones, same length. Set 0 and 0 to get the original back; Undo works too.`);
    } catch (e) { setErr(e.message || "Couldn't shift that clip."); } finally { setBusy(""); }
  };
  const pitchClip = () => transposeClip(selected, clipSemi + clipCents / 100);

  // The inputs this device offers (labels appear once the browser has allowed a mic once).
  const [devices, setDevices] = useState([]);
  const [rawInputs, setRawInputs] = useState([]);
  const [inputTick, setInputTick] = useState(0);              // the member picked another input in Input & output
  const recNow = useRef(false); recNow.current = recording;
  const refreshDevices = useCallback(() => readInputs().then((ds) => {
    if (recNow.current) return;                               // a take keeps the input it started on: nothing is reopened under it
    const ins = ds.filter((d) => d.kind === "audioinput");
    // Only a real change redraws (and re-opens the armed meters), because this is asked every few seconds on a phone.
    setRawInputs((was) => (was.map((d) => d.deviceId + d.label).join() === ins.map((d) => d.deviceId + d.label).join() ? was : ins));
    setDevices(ins.filter((d) => d.deviceId !== "default").map((d, i) => ({ id: d.deviceId, label: d.label || `Input ${i + 1}` })));
  }), []);
  useEffect(() => {
    refreshDevices();
    navigator.mediaDevices?.addEventListener?.("devicechange", refreshDevices);
    // Android doesn't always tell the page that a mixer was plugged in, so it is asked while this is on screen.
    const t = onAndroid() ? setInterval(() => { if (document.visibilityState === "visible") refreshDevices(); }, 4000) : 0;
    return () => { navigator.mediaDevices?.removeEventListener?.("devicechange", refreshDevices); clearInterval(t); };
  }, [refreshDevices]);
  const inputFor = (asked = "") => whichInput(rawInputs, asked);
  const plugged = useMemo(() => pluggedInput(rawInputs), [rawInputs]);

  // A live level on every ARMED track, opened the moment it is armed: so a mic that is blocked, held by another app, or simply the wrong
  // device shows up as a flat bar and a sentence on the track, BEFORE a take is wasted on it. One stream per device, shared by the
  // tracks reading it; nothing is recorded or heard (monitoring is the 🎧). Opened here rather than at Record so the permission prompt
  // and any failure arrive when somebody arms, which is when they are looking at the track.
  // The mix's own output level while it plays — so "it moves but I hear nothing" has an answer on screen: a moving bar means the app is
  // producing sound and the silence is the output device (or the volume); a flat bar means the app is not, and says so.
  const [outDb, setOutDb] = useState(null);
  const [silentFor, setSilentFor] = useState(0);
  useEffect(() => {
    if (!playing) { setOutDb(null); setSilentFor(0); return undefined; }
    let quiet = 0;
    const id = setInterval(() => {
      const db = daw.meters().master;
      const v = Number.isFinite(db) ? db : -90;
      setOutDb(v); quiet = v < -60 ? quiet + 0.1 : 0; setSilentFor(quiet);
    }, 100);
    return () => clearInterval(id);
  }, [playing, daw]);
  const [levels, setLevels] = useState({});
  const armedKey = session.tracks.filter((t) => t.armed).map((t) => `${t.id}|${t.input?.device || ""}|${inputFor(t.input?.device).id}|${inputTick}`).join(",");
  useEffect(() => {
    const list = armedKey ? armedKey.split(",").map((x) => x.split("|")) : [];
    if (!list.length) { setLevels({}); return undefined; }
    let dead = false, raf = 0, wakeOff = () => {};
    const open = new Map();
    const held = {};
    (async () => {
      for (const [, dev] of list) {
        if (open.has(dev)) continue;
        try {
          const stream = await daw.openMic(dev);
          if (dead) { stream.getTracks().forEach((x) => x.stop()); return; }
          const got = stream.getAudioTracks()[0], word = channelWord(got?.getSettings?.().channelCount);
          open.set(dev, { stream, meter: daw.inputMeter(stream), from: [stream.mczInput?.label || got?.label, word].filter(Boolean).join(" · ") });
        } catch (e) { open.set(dev, { err: mediaError(e, false).msg || e.message }); }
      }
      if (dead) return;
      refreshDevices();
      // The first tap or key anywhere wakes a suspended engine: until then a meter reads silence however loud the room is.
      const wake = () => { const c = daw.context(); if (c.state !== "running") c.resume().catch(() => {}); };
      wake();
      window.addEventListener("pointerdown", wake); window.addEventListener("keydown", wake);
      wakeOff = () => { window.removeEventListener("pointerdown", wake); window.removeEventListener("keydown", wake); };
      let last = performance.now(), painted = 0;
      const tick = (now) => {
        const next = {};
        for (const [id, dev] of list) {
          const o = open.get(dev);
          if (!o) continue;
          if (o.err) { next[id] = { err: o.err }; continue; }
          const l = levelFromSamples(o.meter.read());
          held[id] = holdPeak(held[id], l.peakDb, (now - last) / 1000);
          next[id] = { peakDb: l.peakDb, held: held[id], clipped: l.clipped, from: o.from };
        }
        last = now;
        if (now - painted > 66) { painted = now; setLevels(next); }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    })();
    return () => { dead = true; wakeOff(); cancelAnimationFrame(raf); for (const o of open.values()) { o.meter?.stop(); o.stream?.getTracks().forEach((x) => x.stop()); } };
  }, [armedKey, daw]); // eslint-disable-line react-hooks/exhaustive-deps
  // The input picked in Input & output is this device's (inputChoice.js), so an armed track drops one of its own and follows it. An id
  // written into the session would name nothing when the session is opened on another device.
  const useInputForArmed = () => { setInputTick((n) => n + 1); if (sRef.current.tracks.some((t) => t.armed && t.input?.device)) commit((s) => s.tracks.filter((t) => t.armed).reduce((cur, t) => setTrack(cur, t.id, { input: { ...(t.input || {}), device: "" } }), s)); };
  const recordFromPlugged = () => { saveInput(plugged.deviceId, plugged.label); useInputForArmed(); };

  // Monitor: hear the armed track's input through the output. One track at a time, off by default, and only while the track is
  // armed. It is the DIRECT input (before the track's effects), so it adds no processing delay of ours; the browser's own audio
  // delay is said beside the button. A mic beside speakers feeds back, so turning it on asks about headphones first.
  const [monitorTrack, setMonitorTrack] = useState(null);
  const [monitorLat, setMonitorLat] = useState(null);
  const monStream = useRef(null);
  const stopMonitor = useCallback(() => {
    daw.monitorOff(); monStream.current?.getTracks().forEach((x) => x.stop()); monStream.current = null; setMonitorTrack(null);
  }, [daw]);
  const toggleMonitor = async (trackId) => {
    if (monitorTrack === trackId) { stopMonitor(); return; }
    const tr = sRef.current.tracks.find((x) => x.id === trackId);
    if (!tr) return;
    if (!window.confirm("Hear this track's input through your output while you record? Use headphones: a mic beside speakers will squeal. You may also hear a small delay.")) return;
    setErr("");
    try {
      stopMonitor();
      monStream.current = await daw.openMic(tr.input?.device || "");
      await daw.monitorOn(monStream.current);
      setMonitorTrack(trackId); setMonitorLat(latencyMs(daw.context()));
    } catch (e) { stopMonitor(); setErr(mediaError(e, false).msg || e.message); }
  };
  // Disarming the track (or leaving) ends the monitor: nothing keeps listening to a mic the member is not recording from.
  useEffect(() => { if (monitorTrack && !session.tracks.some((t) => t.id === monitorTrack && t.armed)) stopMonitor(); }, [session, monitorTrack, stopMonitor]);
  useEffect(() => stopMonitor, [stopMonitor]);

  // The take being recorded is also written to this device as it arrives (takeJournal.js), so a crash mid-take costs the last second, not
  // the take. It is removed once the finished take is kept, and what a crash leaves behind is offered back here.
  const journalRef = useRef(null);
  const endJournal = () => { const j = journalRef.current; journalRef.current = null; return j ? j.discard() : Promise.resolve(); };
  const [lost, setLost] = useState([]);
  useEffect(() => { journalPending().then((rows) => setLost(rows.filter((r) => Date.now() - r.startedAt < 7 * 864e5))).catch(() => {}); }, []);
  const recoverTake = async (id, keep = true) => {
    setErr(""); setMsg("");
    try {
      if (keep) {
        setBusy("Rebuilding the interrupted take…");
        const row = await journalRead(id);
        const parts = row ? assembleJournal(row) : [];
        if (!parts.length) throw new Error("There was nothing usable in that take.");
        for (const part of parts) {
          const buf = new AudioBuffer({ numberOfChannels: part.ch.length, length: part.ch[0].length, sampleRate: part.rate });
          part.ch.forEach((c, i) => buf.copyToChannel(c, i));
          const trackId = sRef.current.tracks.some((t) => t.id === part.key) ? part.key : null;
          await bring([{ name: "Recovered take", blob: daw.toWav(buf, 24) }], { at: row.meta.from || 0, trackId, own: true });
        }
        setMsg(`Recovered ${minSec(parts[0].seconds)} of the interrupted take${parts.length > 1 ? "s" : ""}. It stops where the recording was last written, a second or so before the interruption.`);
      }
      await journalDiscard(id);
      setLost((l) => l.filter((r) => r.id !== id));
    } catch (e) { setErr(e.message || "Couldn't recover that take."); } finally { setBusy(""); }
  };

  const record = async () => {
    setErr(""); setMsg("");
    if (recording) {
      punchRef.current = null; cycleInfo.current = null; setCyclePass(0);
      setBusy("Finishing the take…");
      try {
        const takes = await daw.stopRecording();
        setUnsaved(true); setRecording(false); setPlaying(false);
        const good = takes.filter((t) => !t.empty && !t.silent);
        const byId = Object.fromEntries(sRef.current.tracks.map((t) => [t.id, t]));
        const silent = takes.filter((t) => t.silent).map((t) => byId[t.key]?.name).filter(Boolean);
        if (!good.length) { endJournal(); setErr(takes.some((t) => t.silent) ? "That take is silent — check the microphone isn't muted, then record again. It was not added." : "Nothing was captured — the microphone sent no sound."); return; }
        let kept = 0, longest = 0;
        commit((s) => {
          let cur = s;
          for (const take of good) {
            const tr = byId[take.key];
            if (!tr) continue;
            const cyc = take.pass != null;                          // a pass of a cycle: always its own take lane, whatever the track's mode
            const name = cyc ? `${tr.name} take ${take.pass}` : `${tr.name} take`;
            cur = addSource(cur, { id: take.id, name, duration: take.duration, channels: take.channels, rate: take.rate });
            if (cyc) cur = setTrack(cur, tr.id, { recMode: "takes" });
            const out = recordInto(cur, tr.id, { src: take.id, at: take.from, name });
            if (out.keptPrevious) kept++;
            cur = out.session;
            if (cyc) cur = setTrack(cur, tr.id, { recMode: tr.recMode });
            longest = Math.max(longest, take.from + take.duration);
          }
          return cur;
        });
        setPlayhead(longest || playhead);
        const names = good.map((t) => byId[t.key]?.name).filter(Boolean);
        const lined = good[0].offsetMs > 0 ? ` Lined up ${good[0].offsetMs} ms earlier for this device's own audio delay.` : "";
        const passes = good[0].pass != null ? good.filter((t) => t.key === good[0].key).length : 0;
        if (passes) { setMsg(`Cycle recorded ${passes} pass${passes === 1 ? "" : "es"} onto ${[...new Set(names)].join(", ")}, each as its own take. The last one is playing; pick another from the track's take menu to hear it.${silent.length ? " A silent pass was not added." : ""}`); }
        else setMsg(`Recorded ${minSec(good[0].duration)} onto ${names.join(", ")}.${kept ? " What was under it is kept as the previous take in the playlist menu." : ""}${silent.length ? ` ${silent.join(", ")} came in silent and ${silent.length === 1 ? "was" : "were"} not added.` : ""}${lined}`);
        // A take far below a normal level is the mic's, not the singer's: say so, with the two fixes, while it is fresh.
        try {
          let peak = 0;
          for (const take of good) { const b = daw.buffer(take.id); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i += 7) { const v = Math.abs(d[i]); if (v > peak) peak = v; } } }
          const db = peak > 0 ? 20 * Math.log10(peak) : -120;
          if (db < -24) setErr(`That take is very quiet — the loudest moment is ${db < -90 ? "silence" : `${Math.round(db)} dB`}. That's the microphone level, not you: raise it in Windows (Settings → Sound → Input → your mic) or your interface's gain, record again, or press 📏 Normalize on the track to bring it up (free).`);
        } catch { /* the check is a courtesy; the take is already kept */ }
        if (postRoll > 0) { startPlay(longest || headRef.current); setTimeout(() => stopPlay(), postRoll * 1000); }        // keep hearing the song for a moment after the take
        let storeFailed = false;
        for (const take of good) {
          try { await putSource(take.id, daw.toWav(daw.buffer(take.id), 24)); } catch { storeFailed = true; setStoreErr("The take is in this session but couldn't be kept on the device — bounce or save before closing the tab."); }
        }
        if (!storeFailed) endJournal();   // the take is kept on the device: the journal that protected it is no longer needed
        await keepPitch([...new Set(good.map((t) => t.key))]);   // a track with a pitch set shifts its new take
      } catch (e) { setErr(e.message); } finally { setBusy(""); setTimeout(() => setUnsaved(false), 1500); }
      return;
    }
    const armed = armedTracks(sRef.current);
    if (!armed.length) { setErr("Arm a track first — press R on the track (or tracks) you want to record onto."); return; }
    // Compared by what will really be opened: two inputs chosen on another device are both this device's own one here.
    const clash = inputClash(armed.map((t) => ({ ...t, input: { ...(t.input || {}), device: inputFor(t.input?.device).id } })));
    if (clash) { setErr(`${clash[0].name} and ${clash[1].name} are set to the same input, so they'd record the same sound twice — give each its own input (a different device, or Left and Right of a stereo one).`); return; }
    // Say what it is doing while it waits. A microphone that is slow to open (another app holding it — Windows Voice Access, Zoom,
    // Teams, OBS, a second tab) used to look like a button that only glowed; now every stage is on screen, a slow one says why, and
    // a mic that never answers ends in a sentence instead of silence.
    const SLOW = "Still waiting for the microphone… Another app may be holding it (Windows Voice Access, Zoom, Teams, OBS, another tab). Close it, or pick another input in Audio settings.";
    const slow = setTimeout(() => setBusy(SLOW), 4000);
    const giveUp = (p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("The microphone didn't answer in 15 seconds. Another app is probably holding it (Windows Voice Access, Zoom, Teams, OBS, another tab). Close it, or choose a different input in Audio settings, then press Record again.")), 15000))]);
    const streams = new Map();
    try {
      setBusy("Opening the microphone…");
      // One stream per device; the tracks reading it take their own channel of it.
      for (const t of armed) {
        const dev = t.input?.device || "";
        if (streams.has(dev)) continue;
        let stream;
        try { stream = await giveUp(daw.openMic(dev)); } catch (e) {
          const m = mediaError(e, false);
          if (!m.retry) throw new Error(m.msg || e.message);
          stream = await giveUp(openInput({ asked: dev }));
        }
        streams.set(dev, stream);
      }
      clearTimeout(slow);
      refreshDevices();
      if (countBars > 0) {
        const at = headRef.current, ci = countInPlan(sRef.current, countBars, at);           // the tempo and meter of the bar the take starts in
        setBusy(`Count-in: ${countBars} bar${countBars === 1 ? "" : "s"} (${Math.round(ci.seconds)} s at ${fmtBpm(tempoAt(sRef.current, at))} BPM), then recording…`);
        await daw.countIn(sRef.current, countBars, at);
      }
      setBusy("Starting playback and recording…");
      const lp = sRef.current.loop;
      const cyc = cycleOn && lp && lp.end - lp.start >= 0.5 ? { start: lp.start, end: lp.end } : null;      // cycle: every pass of the loop is a take
      let plan = cyc ? null : punchPlan(sRef.current, punchOn);
      // A region the member selected is the part they mean to record over: start THERE, not wherever the playhead was left.
      const selR = !plan && !cyc && selected ? sRef.current.tracks.flatMap((t) => regionsOf(t)).find((x) => x.id === selected) : null;
      // Pre-roll: the song plays for a few seconds BEFORE the take starts (you hear what you come in on); what the mic hears
      // during it is not kept, and the take begins at the start point. It never ends the take by itself (out is far away).
      if (!plan && !cyc && preRoll > 0) { const base = selR ? selR.at : playhead; plan = { from: Math.max(0, base - preRoll), in: base, out: 1e9, preroll: true }; }
      punchRef.current = plan;
      const startAt = plan ? plan.from : cyc ? cyc.start : selR ? selR.at : playhead;
      if (plan || cyc || selR) setPlayhead(startAt);
      journalRef.current = createJournal({ sessionId: sidRef.current, app: workflow.app });
      await daw.startRecording(sRef.current, startAt, { journal: journalRef.current, click, boostDb: recBoost, cycle: cyc, punch: plan ? { in: plan.in, out: plan.out } : null,
        inputs: armed.map((t) => ({ key: t.id, stream: streams.get(t.input?.device || ""), channel: t.input?.channel || "both" })) });
      if (cyc) { cycleInfo.current = { t0: performance.now(), len: cyc.end - cyc.start }; setCyclePass(1); }
      setRecFrom(plan?.preroll ? plan.in : startAt);
      setRecording(true); setPlaying(true);
    } catch (e) {
      // Whatever stopped the take must not leave the app half-way: playback running with nothing recording, and the
      // browser still showing the mic as open (the red dot on the tab).
      try { daw.stop(); } catch { /* nothing was playing */ }
      streams.forEach((st) => st.getTracks().forEach((t) => t.stop()));
      setPlaying(false); setRecording(false); endJournal();
      setErr(`Recording did not start: ${e.message}`);
    } finally { clearTimeout(slow); setBusy(""); }
  };

  // A take keeps running when the member opens another app (recordingHold.js):
  // the shell keeps this workspace mounted, and its bar's Stop lands here. The
  // hold outlasts the take by the moment it takes to autosave, or leaving would
  // unmount the session before the new take was written to the device.
  const [unsaved, setUnsaved] = useState(false);
  useRecordingHold({ recording: recording || unsaved, label: `a take in ${workflow.name}`, stop: () => { if (recording) record(); } });
  const onScreen = useTabActive();
  const [reading, setReading] = useState(false);              // the recording desk is open

  const [padsLive, setPadsLive] = useState(false), stopPads = useRef(null);
  // What a launcher pad can be filled with: every clip on the tracks, as it is now.
  const padClips = useMemo(() => session.tracks.flatMap((track) => regionsOf(track).map((region) => ({ region, track }))), [session.tracks]);

  // ---- getting audio in ----
  const targetTrack = (s) => {
    const sel = selected && findRegion(s, selected);
    if (sel) return sel.track.id;
    const empty = s.tracks.find((t) => !regionsOf(t).length);
    return empty?.id || null;
  };
  const bring = async (items, { own = false, stems = false, at: atGiven, mix = null, trackId = null, midi = null } = {}) => {
    setErr(""); setMsg("");
    const landedIds = [];
    for (const it of items) {
      setBusy(`Reading ${it.name}…`);
      try {
        const meta = await daw.decode(await it.blob.arrayBuffer(), it.name);
        try { await putSource(meta.id, it.blob); } catch { setStoreErr("This audio couldn't be kept on the device — it plays now but won't be here after the tab closes."); }
        const at = stems ? 0 : atGiven ?? playhead;   // stems line up from the top of the song; a take recorded alongside goes where it started
        let landed = null;
        commit((s) => {
          let next = addSource(s, meta);
          let track = trackId && next.tracks.some((t) => t.id === trackId) ? trackId : items.length === 1 && !own && !stems ? targetTrack(next) : null;
          if (!track) {
            const more = addTrack(next, it.name.replace(/\.[a-z0-9]+$/i, "").slice(0, 40), tierCap);
            if (more !== next) { next = more; track = next.tracks.at(-1).id; if (mix) next = setTrack(next, track, mix); if (stems) next = setTrack(next, track, { role: guessRole(it.name) }); }
            else {
              // At the tier's track count: it goes on an empty track if there is one, else the last track.
              track = next.tracks.find((t) => !regionsOf(t).length)?.id || next.tracks.at(-1).id;
              const tn = next.tracks.find((t) => t.id === track)?.name;
              setTimeout(() => setMsg(trackCapLine(`"${it.name}" went onto ${tn} instead of a new track.`)), 0);
            }
          }
          landed = track;
          return addRegion(next, track, { src: meta.id, at, name: it.name, midi });
        });
        if (landed) landedIds.push(landed);
        if (landed) await keepPitch([landed]);   // dropped onto a track with a pitch set: it is shifted like the rest of that track
      } catch {
        setErr(`"${it.name}" couldn't be read as audio. WAV, MP3, M4A, OGG, FLAC and most videos work.`);
      }
    }
    setBusy("");
    return landedIds;
  };
  // ---- Live patterns (livepat.js): a Playlist clip that stays linked to a Channel Rack pattern ----
  const rackNow = useRef(null);                       // the rack as the Channel Rack last reported it
  const [rackTick, setRackTick] = useState(0);
  const [adoptReq, setAdoptReq] = useState(null);     // { pattern, n }: "Edit pattern" on a clip hands its pattern to the rack
  const syncing = useRef(false);
  const patFailed = useRef(new Set());
  const renderLive = async (pattern, swing, bars, bpm, name) => {
    const buf = await renderPattern(pattern, { bpm, swing, bars, rate: daw.sampleRate() });
    const blob = daw.toWav(buf, 24);
    const meta = await daw.decode(await blob.arrayBuffer(), `${name}.wav`);
    try { await putSource(meta.id, blob); } catch { setStoreErr("This pattern's sound couldn't be kept on the device — it plays now but won't be here after the tab closes."); }
    return meta;
  };
  /** Play a clip's notes through its sound, at a fit (noteClip.js). -> the new sound, kept on this device. */
  const playNotes = async ({ notes, sound, patch }, fit, name) => {
    let own = patch || (isUserSound(sound) ? userPatch(sound) : null);
    if (!own && isUserSound(sound)) { try { setUserPatches((await api("/api/economy/tonez/")).presets); own = userPatch(sound); } catch { /* said below */ } }
    if (!own && isUserSound(sound)) throw new Error("the synth patch it was made with isn't on this device.");
    const at = { bpm: fit.bpm, rate: daw.sampleRate() }, buf = own ? await renderPatchNotes(onFit(notes, fit), own, at) : await renderNotes(onFit(notes, fit), sound, at), blob = daw.toWav(buf, 24), meta = await daw.decode(await blob.arrayBuffer(), name);
    try { await putSource(meta.id, blob); } catch { setStoreErr("This clip's sound couldn't be kept on the device — it plays now but won't be here after the tab closes."); }
    return meta;
  };
  /** Play a clip afresh from notes, where it is and trimmed as it is. One step of Undo. */
  const remakeClip = async (id, midi, said, name) => {
    setErr(""); setMsg(""); setBusy("Playing the notes…");
    try {
      const r = findRegion(sRef.current, id)?.region;
      if (!r?.midi) throw new Error("That clip isn't on the timeline any more.");
      const fit = fitOf(sRef.current, r, midi.notes), meta = await playNotes(midi, fit, name || r.name);
      commit((s) => applyNotes(s, [id], meta, { ...midi, fit, name })); restartIfPlaying(); setMsg(said);
    } catch (e) { setErr(`Couldn't play those notes: ${e.message}`); } finally { setBusy(""); }
  };
  const noteSounds = useMemo(() => [...INSTRUMENTS.map(([k, label], i) => [k, label, tierCap != null && i >= tierCap]), ...userRows().map(([k, label]) => [k, label, false])], [tierCap, view]); // eslint-disable-line react-hooks/exhaustive-deps
  const clipSound = (id, sound) => {
    const r = findRegion(sRef.current, id)?.region; if (!r?.midi || r.midi.sound === sound) return;
    const label = noteSounds.find(([k]) => k === sound)?.[1] || "that sound", part = r.name.replace(/\.wav$/i, "").split(" · ")[0];
    remakeClip(id, { notes: r.midi.notes, sound, ...(isUserSound(sound) && userPatch(sound) ? { patch: userPatch(sound) } : {}) }, `${part} is played by ${label} now, where it was. Undo puts the old sound back.`, `${part} · ${label}`);
  };
  const placeLiveClip = async (pattern, swing, bars) => {
    setErr(""); setMsg(""); setBusy(`Making ${pattern.name}…`);
    try {
      const bpm = tempoAt(sRef.current, playhead);
      const meta = await renderLive(pattern, swing, bars, bpm, `${pattern.name} ×${bars}`);
      let placed = false;
      commit((s) => { const next = placeLive(s, { pattern, swing, bars, bpm, meta, at: playhead, name: pattern.name, tierCap }); placed = next !== s; return next; });
      setMsg(placed ? `${pattern.name} is on the Playlist at ${minSec(playhead)}, live: change the pattern in the Channel Rack and this clip follows. Undo takes it off.` : "Couldn't add the clip — the session holds the most clips or live patterns it can.");
    } catch (e) { setErr(e.message || "Couldn't make the pattern clip."); } finally { setBusy(""); }
  };
  // Keep live clips in step: the session's snapshot of a pattern follows the rack, and a clip whose pattern or tempo moved is rendered again.
  // This is housekeeping, not an edit of the member's, so it does not add an Undo step (a step would just be put back by the next pass).
  useEffect(() => {
    if (recording || playing || syncing.current) return undefined;
    const timer = setTimeout(async () => {
      let s = sRef.current;
      if (rackNow.current) {
        const next = refreshSnapshots(s, rackNow.current.patterns, rackNow.current.swing);
        if (next !== s) { put(next); s = next; }
      }
      const need = stalePatterns(s).filter((n) => !patFailed.current.has(n.key)), late = staleNotes(s, (id) => !!daw.buffer(id)).filter((n) => !patFailed.current.has(n.key));
      if (!need.length && late.length) {              // clips made from notes, the same way (noteClip.js)
        syncing.current = true; setBusy("Playing the note clips again at this tempo…");
        try {
          for (const n of late) {
            try {
              const meta = await playNotes(n.midi, n.fit, n.name), cur = staleNotes(sRef.current, (id) => !!daw.buffer(id)).find((x) => x.key === n.key);
              if (cur) { put(applyNotes(sRef.current, cur.regions, meta, { ...n.midi, fit: n.fit })); bump((k) => k + 1); }
            } catch (e) { patFailed.current.add(n.key); setErr(`“${n.name}” keeps its last sound: ${e.message}`); }
          }
          setMissing(Object.keys(sRef.current.sources).filter((id) => !daw.buffer(id)).length);
        } finally { syncing.current = false; setBusy(""); }
        return;
      }
      if (!need.length) return;
      syncing.current = true; setBusy("Updating live patterns…");
      try {
        for (const n of need) {
          try {
            const meta = await renderLive(n.pattern, n.swing, n.bars, n.bpm, `${n.pattern.name} ×${n.bars}`);
            const cur = stalePatterns(sRef.current).find((x) => x.key === n.key);
            if (cur) { put(applyRender(sRef.current, cur, meta)); bump((k) => k + 1); }
          } catch { patFailed.current.add(n.key); setErr(`Couldn't update the live clips of ${n.pattern.name}. They keep their last sound.`); }
        }
      } finally { syncing.current = false; setBusy(""); setRackTick((k) => k + 1); }
    }, 700);
    return () => clearTimeout(timer);
  }, [session, rackTick, recording, playing]); // eslint-disable-line react-hooks/exhaustive-deps
  const liveUse = useMemo(() => liveCounts(session), [session]);
  const editLivePattern = (region) => {
    const snap = sRef.current.patterns?.[region.pat?.id];
    if (!snap) return;
    setAdoptReq((a) => ({ pattern: snap, n: (a?.n || 0) + 1 }));
    setView("rack");
  };

  // ---- Studio Dragon: drag and drop, and the arranger ----
  const [dragonTones, setDragonTones] = useState(null);
  const savedToneIds = (dragonTones?.presets || []).filter((p) => p.kind === "tone").map((p) => p.id);
  const dragonEffect = (trackId, type) => {
    const spec = PLUGINS[type]; const tr = sRef.current.tracks.find((t) => t.id === trackId);
    if (!spec || !tr) return;
    if (spec.statz && !autoAllowed) { setErr(`${spec.label} is a StatZ effect. Try StatZ free from MembershipZ — it was not added.`); return; }
    const before = tr.inserts || [];
    const list = cleanInserts([...before, newInsert(type)]);
    if (list.length === before.length) { setMsg(`${tr.name} already holds the most effects a track can.`); return; }
    commit((s) => setTrack(s, trackId, { inserts: list })); restartIfPlaying();
    setErr(""); setMsg(`${spec.label} is on ${tr.name}. Undo takes it off.`);
  };
  const dragonTone = (trackId, ref) => {
    const tr = sRef.current.tracks.find((t) => t.id === trackId); if (!tr) return;
    let chain = null, name = "";
    if (ref.source === "starter") { const st = STARTERS.find((x) => x.key === ref.key); if (st) { chain = st.chain(); name = st.name; } }
    else { const p = (dragonTones?.presets || []).find((x) => x.kind === "tone" && String(x.id) === String(ref.id)); if (p) { chain = p.chain; name = p.name; } }
    const inserts = chainToInserts(chain);
    if (!inserts.length) { setErr("That tone has nothing in it, so nothing changed."); return; }
    if (chainNeedsStatz(inserts) && !autoAllowed) { setErr(`${name} uses StatZ effects. Try StatZ free from MembershipZ — nothing changed.`); return; }
    commit((s) => setTrack(s, trackId, { inserts })); restartIfPlaying();
    setErr(""); setMsg(`${name} is on ${tr.name}, in place of its effects. Undo brings them back.`);
  };
  const dragonLoop = async (loopId, trackId, at) => {
    const loop = loopById(loopId); if (!loop) return;
    setErr(""); setBusy(`Making ${loop.label}…`);
    try {
      const bars = 8;
      const buf = await renderLoop(loop, { bpm: sRef.current.bpm, sessionKey: sRef.current.key, bars, rate: daw.sampleRate() });
      const whereAt = at == null ? playhead : snapIf(sRef.current, at);
      await bring([{ name: loopFileName(loop, sRef.current.key, bars), blob: daw.toWav(buf, 24) }], { own: true, at: whereAt, trackId });
      setMsg(`${loop.label} is on ${trackId ? "that track" : "a new track"} at ${minSec(whereAt)}, ${bars} bars at ${sRef.current.bpm} BPM. Undo takes it off.`);
    } catch (e) { setErr(e.message || "Couldn't make that loop."); } finally { setBusy(""); }
  };
  const dragonDrop = (trackId, item, at) => {
    if (item.kind === "effect") dragonEffect(trackId, item.type);
    else if (item.kind === "tone") dragonTone(trackId, item);
    else if (item.kind === "loop") dragonLoop(item.id, trackId, at);
  };
  const dragonFiles = async (files, trackId, at, skipped) => {
    if (!files.length) { setErr(skipped ? "Only audio and video files can be dropped on a track." : ""); return; }
    justImported.current = Date.now();
    await bring(files.map((f) => ({ name: f.name, blob: f })), { own: true, at: at == null ? playhead : snapIf(sRef.current, at), trackId });
    if (skipped) setMsg(`${skipped} file${skipped === 1 ? " was" : "s were"} not audio or video and was left out.`);
    setTimeout(() => { justImported.current = 0; }, 1500);
  };
  const arranger = workflow.arranger ? {
    add: () => { const before = sRef.current; const name = ["Intro", "Verse", "Chorus", "Bridge", "Outro"][(before.sections || []).length % 5]; const next = appendSection(before, name, 8); if (next === before) setErr("The song map is full."); else commit(() => next); },
    fromLoop: () => { const lp = sRef.current.loop; if (!lp) return; const why = sectionProblem(sRef.current, lp.start, lp.end); if (why) { setErr(why); return; } commit((s) => addSection(s, { name: `Section ${(s.sections || []).length + 1}`, start: lp.start, end: lp.end })); },
    move: (id, to) => { commit((s) => moveSection(s, id, to)); restartIfPlaying(); setMsg("Section moved, with the music inside it. Undo puts it back."); },
    duplicate: (id) => { commit((s) => duplicateSection(s, id)); restartIfPlaying(); setMsg("Copied straight after the original; everything after it moved along. Undo removes the copy."); },
    cut: (id) => { commit((s) => deleteSectionWithMusic(s, id)); restartIfPlaying(); setMsg("Cut, and the gap closed. Undo brings it back."); },
    unlabel: (id) => commit((s) => removeSection(s, id)),
    update: (id, patch) => commit((s) => updateSection(s, id, patch)),
  } : null;

  const fromDevice = async (files) => {
    justImported.current = Date.now();
    await bring([...files].map((f) => ({ name: f.name, blob: f })));
    setTimeout(() => { justImported.current = 0; }, 1500);
  };
  // Stems: every file on its own track, all starting at 0:00 so they play in time, each with a guessed
  // role (vocal, bass, drums…) that the gain-staging panel reads.
  const fromStems = async (files) => {
    const list = [...files];
    if (!list.length) return;
    justImported.current = Date.now();
    await bring(list.map((f) => ({ name: f.name, blob: f })), { stems: true });
    // The watch ends shortly after the import lands, so an Undo of the clean-up is the member's and sticks.
    setTimeout(() => { justImported.current = 0; }, 1500);
    setMsg(`${list.length} stem${list.length === 1 ? "" : "s"} on ${list.length === 1 ? "its own track" : "their own tracks"}, all lined up from 0:00.`);
  };
  const fromFileZ = async (u) => {
    setLib(false);
    setBusy(`Fetching ${u.name}…`);
    try {
      const r = await fetch(u.url);
      if (!r.ok) throw new Error(r.status === 404 || r.status === 410 ? "That file isn't on the server any more." : `Couldn't fetch it (${r.status}).`);
      await bring([{ name: u.name, blob: await r.blob() }]);
    } catch (e) { setErr(e.message); setBusy(""); }
  };
  // A track handed over from another app (a post, a take, a master) arrives as a URL.
  // A MIDI file handed over (Instrumental ConnectZ's .mid) opens in the MIDI window; anything else is audio.
  const [midiIn, setMidiIn] = useState(null);
  useEffect(() => onHandoff(workflow.app, (p) => {
    if (p?.sessionId) { handed.current = true; if (!p.copy) markOpened(p.sessionId); refreshList().then(() => open(p.sessionId, !!p.copy)); return; }       // a saved session opened from FileZ
    if (p?.midi) { setMidiIn({ url: p.midi, name: p.name || "Imported.mid", sounds: p.sounds }); setView("midi"); return; }
    if (p?.url) fromFileZ({ url: p.url, name: p.title || p.name || "Imported audio" });
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- region edits ----
  const sel = selected ? findRegion(session, selected) : null;
  const onCommit = (op) => {
    if (op.type === "move") commit((s) => moveRegion(s, op.id, op.at, op.track));
    if (op.type === "trim") commit((s) => trimRegion(s, op.id, op.edge, op.t));
    restartIfPlaying();
  };
  // A take as a file: the clip as trimmed, written as a 24-bit WAV from the recording already on this device.
  const takeWav = () => {
    if (!sel) return null;
    const buf = daw.buffer(sel.region.src);
    if (!buf) return null;
    const chans = sliceChannels(Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i)), buf.sampleRate, sel.region.in, sel.region.out);
    if (!chans) return null;
    const made = { numberOfChannels: chans.length, sampleRate: buf.sampleRate, getChannelData: (i) => chans[i] };
    return { blob: daw.toWav(made, 24), name: takeFileName(sel.track?.name, sel.region.name) };
  };
  const takeBytes = () => {
    const buf = sel && daw.buffer(sel.region.src);
    return buf ? wavBytes(Math.max(0, Math.round((sel.region.out - sel.region.in) * buf.sampleRate)), buf.numberOfChannels, 24) : 0;
  };
  const saveTakeFile = () => {
    setErr("");
    const t = takeWav();
    if (!t) { setErr("That take has no audio on this device to save — it may have been cleared. Re-record or re-import it."); return; }
    const url = URL.createObjectURL(t.blob);
    const a = document.createElement("a");
    a.href = url; a.download = t.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setMsg(`Saved “${t.name}” (${(t.blob.size / 1048576).toFixed(1)} MB) to your downloads.`);
  };
  const saveTakeToFileZ = async () => {
    setErr("");
    const t = takeWav();
    if (!t) { setErr("That take has no audio on this device to save — it may have been cleared."); return; }
    setBusy("Saving the take to FileZ…");
    try {
      const form = new FormData();
      form.append("file", t.blob, t.name);
      const res = await api("/api/economy/uploads/", { method: "POST", body: form });
      setStorage(res);
      setMsg(`“${t.name}” is in your FileZ.`);
    } catch (e) { setErr(e.message); } finally { setBusy(""); }
  };
  const split = () => sel && commit((s) => splitRegion(s, sel.region.id, headRef.current || playhead));
  // Pause where you want the cut, then split: every clip the playhead is inside (on every track), or only the ones you pass.
  const clipsUnder = (at) => session.tracks.flatMap((t) => playlistOf(t).regions.filter((r) => at > r.at + 0.001 && at < endOf(r) - 0.001).map((r) => r.id));
  const underHead = clipsUnder(headRef.current || playhead);
  const splitAtPlayhead = (ids = null) => {
    const at = headRef.current || playhead;
    const cur = sRef.current;
    const pool = ids ? ids.filter((id) => findRegion(cur, id)) : cur.tracks.flatMap((t) => playlistOf(t).regions.map((r) => r.id));
    let probe = cur, n = 0;
    for (const id of pool) { const after = splitRegion(probe, id, at); if (after !== probe) { probe = after; n += 1; } }
    if (!n) { setMsg("The playhead isn't inside any of those clips, or it's too close to an edge. Pause where you want the cut, then split."); return; }
    commit((s) => pool.reduce((a, id) => splitRegion(a, id, at), s));
    restartIfPlaying();
    setMsg(`Cut ${n} clip${n === 1 ? "" : "s"} at the playhead (${minSec(at)}). Undo joins ${n === 1 ? "it" : "them"} back.`);
  };

  // ---- Pro Tools edit essentials: Heal Separation, hit-to-hit navigation, Separate at hits, Spot ----
  const [hitSens, setHitSens] = useState(0.5);
  const [rippleScope, setRippleScope] = useState("all");
  // Razor edits (Reaper's area edit, Azrael): a rectangle across tracks and time, then one of four things done to exactly that. Nothing moves until a button is pressed.
  const [razorOn, setRazorOn] = useState(false);
  const [razor, setRazorRaw] = useState(null);
  const setRazor = (a) => setRazorRaw(a ? cleanRazor(sRef.current, { ...a, start: snapIf(sRef.current, a.start), end: snapIf(sRef.current, a.end) }) : null);
  const razorNow = razor ? cleanRazor(session, razor) : null;
  const razorCount = razorNow ? razorTouches(session, razorNow) : { clips: 0, crossing: 0 };
  const razorDo = (what) => {
    const z = razor && cleanRazor(sRef.current, razor); if (!z) return;
    const names = z.trackIds.length === 1 ? "that track" : `${z.trackIds.length} tracks`;
    if (what === "loop") { commit((s) => setLoop(s, z.start, z.end)); setMsg(`The loop is now that area (${minSec(z.start)} to ${minSec(z.end)}). Undo puts the old one back.`); return; }
    if (what === "ripple" && !proOk("ripple")) return;
    const out = what === "split" ? razorSplit(sRef.current, z) : what === "cut" ? razorCut(sRef.current, z) : razorRipple(sRef.current, z);
    if (!out.made) { setMsg(what === "split" ? "Nothing to cut: no clip crosses either edge of that area." : "Nothing in that area to take out."); return; }
    commit(() => out.session); if (what === "ripple") proRecord("ripple"); setSelected(null); restartIfPlaying();
    setMsg(what === "split" ? `Cut ${out.cuts} clip${out.cuts === 1 ? "" : "s"} at the area's edges on ${names}. Nothing was removed. Undo puts them back.`
      : what === "cut" ? `Took that area out of ${names} and left the gap. Clips across its edges keep their outside part. Undo puts it all back.`
      : `Took that area out of ${names} and closed the gap there. Other tracks stayed where they were. Undo puts it all back.`);
    if (what !== "split") setRazorRaw(null);
  };
  const rippleNow = () => {
    if (!sel) return;
    const lp = sRef.current.loop;
    const range = lp && lp.end > lp.start ? { from: lp.start, to: lp.end, what: "the loop" } : { from: sel.region.at, to: endOf(sel.region), what: "the selected clip" };
    if (!proOk("ripple")) return;
    const out = rippleDelete(sRef.current, { from: range.from, to: range.to, trackIds: rippleScope === "all" ? null : [sel.track.id] });
    if (!out.made) { setMsg("Nothing to take out: that stretch is empty."); return; }
    commit(() => out.session); proRecord("ripple"); setSelected(null); restartIfPlaying();
    setMsg(`Took ${minSec(out.length)} out (${range.what}) and closed the gap on ${rippleScope === "all" ? "every track" : sel.track.name}. Markers, sections and automation moved with it. Undo puts it all back.`);
  };
  const [xfLen, setXfLen] = useState(0.05);
  const [xfCurve, setXfCurve] = useState("power");
  const crossfadeClip = () => {
    if (!sel) return;
    const out = crossfadeRegions(sRef.current, sel.region.id, { length: xfLen, curve: xfCurve });
    if (!out.made) {
      setMsg(out.why === "shuffle" ? "Crossfades need Slip or Grid mode — Shuffle packs clips end to end, so there is nothing to overlap. Switch the edit mode and try again."
        : out.why === "no-audio" ? "There isn't enough recording either side of that cut to fade across. Try a shorter crossfade."
        : "Pick a clip that touches another one: a crossfade is across the join between two clips.");
      return;
    }
    if (!proOk("crossfade")) return;
    commit(() => out.session); proRecord("crossfade"); restartIfPlaying();
    setMsg(`Crossfaded the join over ${Math.round(out.length * 1000)} ms (${xfCurve === "power" ? "equal power — no dip in level" : "linear"}). Undo puts it back.`);
  };
  // Where the hits in the selected clip are, on the timeline. Found from the clip's own audio each time it is asked (a few
  // milliseconds a second of audio), so it is never stale after an edit.
  const hitsOfClip = () => {
    if (!sel) return null;
    const r = sel.region, buf = daw.buffer(r.src);
    if (!buf) return null;
    const rate = buf.sampleRate, i0 = Math.max(0, Math.floor(r.in * rate)), i1 = Math.min(buf.length, Math.ceil(r.out * rate));
    const chans = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c).subarray(i0, i1));
    return transientsInRegion(findTransients(chans, rate, { sensitivity: hitSens }).map((t) => t + r.in), r);
  };
  const jumpHit = (dir) => {
    const hits = hitsOfClip();
    if (!hits) { setErr("That clip's audio isn't loaded — reopen the session and try again."); return; }
    const t = nextMark(hits, headRef.current ?? playhead, dir);
    if (t == null) { setMsg(`No ${dir > 0 ? "more" : "earlier"} hits in this clip${hits.length ? "" : " — try Many hits"}.`); return; }
    seek(t); setMsg(`Hit at ${barsBeats(sRef.current, t)} (${minSec(t)}).`);
  };
  const splitAtHits = () => {
    const hits = hitsOfClip();
    if (!hits) { setErr("That clip's audio isn't loaded — reopen the session and try again."); return; }
    if (!hits.length) { setMsg("No hits found in this clip. Try Many hits, or it may be a sustained sound with nothing to cut on."); return; }
    const out = splitAtTimes(sRef.current, sel.region.id, hits);
    if (!out.count) { setMsg("The hits are too close to the clip's edges to cut on."); return; }
    if (!proOk("cuthits")) return;
    commit(() => out.session); proRecord("cuthits");
    setMsg(`Cut the clip into ${out.count + 1} pieces at its ${out.count} hit${out.count === 1 ? "" : "s"}. Undo puts it back; Heal rejoins them.`);
  };
  // Beat Detective's Conform: cut at the hits and pull each one toward the grid. Strength keeps some of the feel.
  const [conformStrength, setConformStrength] = useState(1);
  const conformClip = () => {
    const hits = hitsOfClip();
    if (!hits) { setErr("That clip's audio isn't loaded — reopen the session and try again."); return; }
    const out = conformRegion(sRef.current, sel.region.id, hits, { strength: conformStrength });
    if (!out.made) {
      setMsg(out.why === "shuffle" ? "Conform needs Slip or Grid mode — Shuffle would pack the pieces back together. Switch the edit mode and try again."
        : out.why === "no-hits" ? "No hits found in this clip. Try Many hits, or it may be a sustained sound with no beat to line up."
        : out.why === "on-grid" ? `Every hit in this clip is already on the ${session.grid} grid. Nothing was moved and nothing was counted.`
        : out.why === "full" ? "This session holds as many clips as it can. Merge or delete some, then try again."
        : "The hits are too close together to cut on. Try Few hits.");
      return;
    }
    if (!proOk("conform")) return;
    commit(() => out.session); proRecord("conform"); restartIfPlaying();
    setMsg(`Conformed ${out.moved} hit${out.moved === 1 ? "" : "s"} to the ${session.grid} grid at ${Math.round(conformStrength * 100)}% (the biggest move ${Math.round(out.maxShift * 1000)} ms)${out.kept ? `; ${out.kept} already on it stayed put` : ""}. The clip's start stays where it was. Each cut has a 5 ms crossfade before the hit, so the attack isn't faded. Undo puts it back; Heal won't rejoin moved pieces.`);
  };
  // ---- Warp markers (warp.js): Elastic Audio / Flex Time. Always rendered again from the recording the clip was made from. ----
  const [warpStrength, setWarpStrength] = useState(1);
  const warpBaseOf = (r) => (r.warp ? { base: r.warp.base, in: r.warp.in, len: r.warp.len } : { base: r.src, in: r.in, len: r.out - r.in });
  const warpClip = async (regionId, markers, how = "") => {
    const hit = regionId && findRegion(sRef.current, regionId);
    if (!hit) return;
    const r = hit.region;
    if (r.semis) { setErr("Set this clip's pitch back to 0 first, warp it, then pitch it again — a warp is made from the recording as it was, and would lose the pitch."); return; }
    const w = warpBaseOf(r);
    const list = cleanWarpMarkers(markers, w.len);
    if (!list.length || isIdentity(list)) { setMsg(r.warp ? "Every pin is back where it was recorded — use Unwarp to put the original back." : "Move a pin first: a pin where the moment was recorded changes nothing."); return; }
    const buf = daw.buffer(w.base);
    if (!buf) { setErr("That clip's recording isn't loaded — reopen the session and try again."); return; }
    if (!proOk("warp")) return;
    setErr(""); setMsg(""); setBusy("Warping the clip…");
    try {
      await new Promise((res) => setTimeout(res, 0));
      const chans = renderWarp(Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c)), buf.sampleRate, w.in, w.len, list);
      const nb = new AudioBuffer({ numberOfChannels: chans.length, length: chans[0].length, sampleRate: buf.sampleRate });
      chans.forEach((c, i) => nb.copyToChannel(c, i));
      const name = `${(sRef.current.sources[w.base]?.name || r.name || "Audio").replace(/ \(warped\)$/, "")} (warped)`.slice(0, 80);
      const wav = daw.toWav(nb, 24);
      const meta = await daw.decode(await wav.arrayBuffer(), name);
      const keep = r.warp ? { in: r.in, out: r.out } : { in: 0, out: w.len };     // a re-warp keeps the clip's trims: it is the same length
      commit((x) => updateRegion(addSource(x, { id: meta.id, name, duration: meta.duration, channels: meta.channels, rate: meta.rate }), r.id,
        { src: meta.id, ...keep, warp: { base: w.base, in: w.in, len: w.len, markers: list } }));
      try { await putSource(meta.id, wav); } catch { setStoreErr("The warped clip is in this session but couldn't be kept on the device — bounce or save before closing the tab."); }
      proRecord("warp"); restartIfPlaying();
      const most = Math.max(...warpSegments(list, w.len).map((g) => Math.abs(g.ratio - 1)));
      setMsg(`Warped “${r.name}”${how}: ${list.length} pin${list.length === 1 ? "" : "s"}, the most any stretch moved is ${Math.round(most * 100)}%, pitch kept, same length. Undo or Unwarp puts the original back.`);
    } catch (e) { setErr(e.message || "Couldn't warp that clip."); } finally { setBusy(""); }
  };
  const warpToGrid = (strength) => {
    if (!sel) return;
    const r = sel.region, w = warpBaseOf(r);
    const buf = daw.buffer(w.base);
    if (!buf) { setErr("That clip's recording isn't loaded — reopen the session and try again."); return; }
    const rate = buf.sampleRate, i0 = Math.max(0, Math.floor(w.in * rate)), i1 = Math.min(buf.length, Math.ceil((w.in + w.len) * rate));
    const hits = findTransients(Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c).subarray(i0, i1)), rate, { sensitivity: hitSens });
    if (!hits.length) { setMsg("No hits found in this clip. Try Many hits, or it may be a sustained sound with no beat to line up."); return; }
    const start = r.at - (r.warp ? r.in : 0);                 // the timeline second this clip's warp time 0 sits at
    const out = quantizeMarkers(hits, w.len, (x) => snapTime(sRef.current, start + x) - start, { strength });
    if (!out.moved) { setMsg(`Every hit in this clip is already on the ${session.grid} grid. Nothing was changed and nothing was counted.`); return; }
    warpClip(r.id, out.markers, ` to the ${session.grid} grid at ${Math.round(strength * 100)}% (${out.moved} hit${out.moved === 1 ? "" : "s"} moved)`);
  };
  const unwarpClip = () => {
    if (!sel?.region.warp) return;
    const r = sel.region, w = r.warp;
    // the part of the clip that is showing, back in the recording's own time
    const i0 = w.in + recordingTime(w.markers, w.len, r.in), i1 = w.in + recordingTime(w.markers, w.len, r.out);
    commit((x) => updateRegion(x, r.id, { src: w.base, in: i0, out: i1, warp: undefined }));
    restartIfPlaying();
    setMsg(`“${r.name}” plays the original recording again, unwarped. Undo warps it back.`);
  };
  const healClip = () => {
    if (!sel) return;
    const out = healRegions(sRef.current, sel.region.id);
    if (!out.joined) { setMsg("Nothing to rejoin: the clips either side aren't pieces of this same recording, cut from it, at the same gain."); return; }
    commit(() => out.session); setSelected(out.id);
    setMsg(`Healed: ${out.joined + 1} pieces are one clip again, exactly as before they were cut. Undo splits them back.`);
  };

  // ---- Consolidate and Freeze / Commit: one track rendered offline by the SAME graph the bounce uses, so what is printed is
  // what was heard. Free, on this device; the result is a 24-bit recording kept like any other, and the size is said first. ----
  const PRINT_TAIL = 3;   // seconds of reverb and delay a frozen track keeps past its last clip
  const printTrack = async (trackId, { fx, start, end, only = null }) => {
    const cur = sRef.current;
    // Fader, pan and automation are NOT printed (they stay live on the track), nor is polarity: the track still carries it.
    // `only` (clip ids) prints just those clips, so a Merge of selected clips never bakes in an unselected one between them.
    const solo = { ...cur, master: 0, masterInserts: [], buses: [], tracks: cur.tracks.map((x) => (x.id === trackId
      ? { ...x, solo: true, mute: false, gain: 0, group: "", pan: 0, auto: {}, sends: {}, invert: false, ...(fx ? {} : { inserts: [] }),
          ...(only ? { playlists: x.playlists.map((p, i) => (i === x.active ? { ...p, regions: p.regions.filter((r) => only.includes(r.id)) } : p)) } : {}) }
      : { ...x, solo: false })) };
    const buf = await daw.bounce(solo, { tail: fx ? PRINT_TAIL : 0 });
    const chans = sliceChannels(Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c)), buf.sampleRate, start, end + (fx ? PRINT_TAIL : 0));
    if (!chans) throw new Error("There was nothing on that track to print.");
    const out = new AudioBuffer({ numberOfChannels: chans.length, length: chans[0].length, sampleRate: buf.sampleRate });
    chans.forEach((c, i) => out.copyToChannel(c, i));
    return out;
  };
  const mbOf = (frames, ch = 2) => wavBytes(frames, ch, 24) / 1048576;
  // Region / batch render (Reaper): every clip to its own WAV, as it sounds in the mix. Free; the files go to the device's downloads, nothing is uploaded.
  const batchInfo = workflow.batch ? batchPlan(session) : null;
  const batchNow = async () => {
    const plan = batchPlan(sRef.current);
    if (!plan.clips.length) { setMsg("There are no clips on an audible track to render."); return; }
    setErr(""); let done = 0;
    try {
      for (const [i, c] of plan.clips.entries()) {
        setBusy(`Rendering clip ${i + 1} of ${plan.clips.length}: ${c.name || c.file}…`);
        const buf = await printTrack(c.trackId, { fx: true, start: c.start, end: c.end, only: [c.id] });
        const url = URL.createObjectURL(daw.toWav(buf, 24));
        const a = document.createElement("a"); a.href = url; a.download = c.file; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000); done += 1;
        await new Promise((r) => setTimeout(r, 300));   // browsers refuse a burst of downloads
      }
      setMsg(`Rendered ${done} clip${done === 1 ? "" : "s"} to your downloads, each with its effects and a ${3}-second tail, numbered in timeline order.${plan.left ? ` ${plan.left} more were left out: one batch holds ${plan.clips.length}.` : ""} Your browser may ask once to allow several downloads.`);
    } catch (e) { setErr(`${e.message}${done ? ` (${done} clip${done === 1 ? " was" : "s were"} rendered before it stopped.)` : ""}`); } finally { setBusy(""); }
  };
  /** What a freeze will add to the device, before it is pressed (null when the track is empty or already frozen). */
  const freezeMb = (t) => {
    const span = !t.frozen && consolidateSpan(session, t.id);
    return span ? mbOf(Math.ceil((span.end - span.start + PRINT_TAIL) * 48000)) : null;
  };
  const loopRange = () => { const lp = sRef.current.loop; return lp && lp.end > lp.start ? { from: lp.start, to: lp.end } : {}; };
  const consolidateMb = () => {
    const span = sel && consolidateSpan(session, sel.track.id, session.loop && session.loop.end > session.loop.start ? { from: session.loop.start, to: session.loop.end } : {});
    return span && span.ids.length > 1 ? mbOf(Math.ceil((span.end - span.start) * 48000)) : null;
  };
  const consolidateNow = async () => {
    if (!sel) return;
    const trackId = sel.track.id, name = sel.track.name;
    const span = consolidateSpan(sRef.current, trackId, loopRange());
    if (!span || span.ids.length < 2) { setMsg("Consolidate merges two or more clips into one, and this take has only one there. (With a loop set it merges the clips inside the loop.)"); return; }
    if (!proOk("consolidate")) return;
    setErr(""); setBusy(`Consolidating ${span.ids.length} clips…`);
    try {
      await new Promise((res) => setTimeout(res, 0));
      const out = await printTrack(trackId, { fx: false, start: span.start, end: span.end });
      const id = `${trackId}c${Date.now().toString(36)}`;
      daw.adopt(id, out);
      commit((x) => consolidateRegions(x, trackId, span.ids, { id, name: `${name} (consolidated)`, duration: out.duration, channels: out.numberOfChannels, rate: out.sampleRate, at: span.start }));
      setSelected(null); proRecord("consolidate");
      try { await putSource(id, daw.toWav(out, 24)); } catch { setStoreErr("The consolidated clip is in this session but couldn't be kept on the device — bounce or save before closing the tab."); }
      setMsg(`Consolidated ${span.ids.length} clips into one (${mbOf(out.length, out.numberOfChannels).toFixed(1)} MB on this device). Their gain, fades and pitch are in it; effects are not. Undo puts the originals back.`);
    } catch (e) { setErr(e.message || "Couldn't consolidate those clips."); } finally { setBusy(""); }
  };
  // Merge the clips picked by the rectangle: per track, two or more of them become ONE clip. It is Consolidate's render of just those
  // clips, so it counts as one Pro Tools edit per track merged. A clip alone on its track is left as it is; gaps between merged clips
  // become silence inside the new one.
  const mergeMany = async (ids) => {
    const cur = sRef.current;
    const groups = [];
    for (const t of cur.tracks) {
      const mine = playlistOf(t).regions.filter((r) => ids.includes(r.id));
      if (mine.length >= 2) groups.push({ trackId: t.id, name: t.name, ids: mine.map((r) => r.id), start: Math.min(...mine.map((r) => r.at)), end: Math.max(...mine.map(endOf)) });
    }
    if (!groups.length) { setMsg("Merge joins two or more selected clips on the same track into one. Select at least two on one track."); return; }
    if (!proOk("consolidate")) return;
    const st = proFor("consolidate");
    let room = st && !st.unlimited && typeof st.left === "number" ? st.left : Infinity;
    setErr("");
    let merged = 0, clips = 0, skipped = 0;
    try {
      for (const g of groups) {
        if (room <= 0) { skipped += 1; continue; }
        setBusy(`Merging ${g.ids.length} clips…`);
        await new Promise((res) => setTimeout(res, 0));
        const out = await printTrack(g.trackId, { fx: false, start: g.start, end: g.end, only: g.ids });
        const id = `${g.trackId}m${Date.now().toString(36)}${merged}`;
        daw.adopt(id, out);
        commit((x) => consolidateRegions(x, g.trackId, g.ids, { id, name: `${g.name} (merged)`, duration: out.duration, channels: out.numberOfChannels, rate: out.sampleRate, at: g.start }));
        proRecord("consolidate");
        room -= 1; merged += 1; clips += g.ids.length;
        try { await putSource(id, daw.toWav(out, 24)); } catch { setStoreErr("The merged clip is in this session but couldn't be kept on the device — bounce or save before closing the tab."); }
      }
      if (merged) { setMulti([]); setSelected(null); restartIfPlaying(); }
      setMsg(`${merged ? `Merged ${clips} clips into ${merged} (their gain, fades and pitch are in it; effects are not). Undo puts the originals back.` : "Nothing was merged."}${skipped ? ` ${skipped} track${skipped === 1 ? "" : "s"} left as they were: you're out of Pro Tools edits for today.` : ""}`);
    } catch (e) { setErr(e.message || "Couldn't merge those clips."); } finally { setBusy(""); }
  };
  const freezeNow = async (trackId, { commitToo = false } = {}) => {
    const cur = sRef.current, tr = cur.tracks.find((t) => t.id === trackId);
    if (!tr || tr.frozen) return;
    const span = consolidateSpan(cur, trackId);
    if (!span) { setMsg(`There's nothing on ${tr.name} to ${commitToo ? "commit" : "freeze"} yet.`); return; }
    if (tr.playlists.length >= MAX_PLAYLISTS) { setErr(`${tr.name} already holds the most takes it can. Delete one from its take menu, then ${commitToo ? "commit" : "freeze"} it.`); return; }
    if (!proOk(commitToo ? "commit" : "freeze")) return;
    setErr(""); setBusy(`${commitToo ? "Committing" : "Freezing"} ${tr.name}…`);
    try {
      await new Promise((res) => setTimeout(res, 0));
      const out = await printTrack(trackId, { fx: true, start: span.start, end: span.end });
      const id = `${trackId}f${Date.now().toString(36)}`;
      daw.adopt(id, out);
      const meta = { id, name: `${tr.name} (frozen)`, duration: out.duration, channels: out.numberOfChannels, rate: out.sampleRate, at: span.start };
      commit((x) => (commitToo ? commitTrack(freezeTrack(x, trackId, meta), trackId) : freezeTrack(x, trackId, meta)));
      restartIfPlaying(); proRecord(commitToo ? "commit" : "freeze");
      try { await putSource(id, daw.toWav(out, 24)); } catch { setStoreErr("The printed sound is in this session but couldn't be kept on the device — bounce or save before closing the tab."); }
      setMsg(commitToo
        ? `${tr.name} is committed: its sound, effects included, is printed for good (${mbOf(out.length, out.numberOfChannels).toFixed(1)} MB). The effects are off the track and the take it came from is kept as "Before commit". Undo reverses all of it.`
        : `${tr.name} is frozen (${mbOf(out.length, out.numberOfChannels).toFixed(1)} MB on this device): it plays its printed sound, so its effects use no CPU. Fader, pan and automation still work. Unfreeze brings the clips and effects back exactly.`);
    } catch (e) { setErr(e.message || "Couldn't print that track."); } finally { setBusy(""); }
  };
  const unfreezeNow = (trackId) => {
    const tr = sRef.current.tracks.find((t) => t.id === trackId);
    if (!tr?.frozen) return;
    commit((x) => unfreezeTrack(x, trackId)); restartIfPlaying();
    setMsg(`${tr.name} is live again: its own clips and effects are back exactly as they were. Undo freezes it again.`);
  };
  // Commit from the track header: on a frozen track it makes the freeze permanent, on a live one it freezes and commits in one go.
  const commitNow = (trackId) => {
    const tr = sRef.current.tracks.find((t) => t.id === trackId);
    if (!tr) return;
    if (!window.confirm(`Commit ${tr.name}? Its sound, effects included, is printed for good: the effects come off the track and Unfreeze is no longer there. The take it came from stays as "Before commit". Undo (Ctrl+Z) reverses it.`)) return;
    if (tr.frozen) { if (!proOk("commit")) return; commit((x) => commitTrack(x, trackId)); proRecord("commit"); setMsg(`${tr.name} is committed. Its effects are off the track and the take it came from is kept as "Before commit". Undo reverses it.`); }
    else freezeNow(trackId, { commitToo: true });
  };
  const spotClip = (text) => {
    if (!sel) return;
    const at = parseSpot(text, { bpm: sRef.current.bpm, meter: sRef.current.meter, toTime: (bar, beat) => timeAtBar(sRef.current, bar, beat), meterOf: (bar) => meterAt(sRef.current, timeAtBar(sRef.current, bar)) });
    if (at == null) { setErr("Spot: type seconds (12.5), minutes (1:23.4) or bar|beat (3|2, or 3|2|480)."); return; }
    setErr(""); commit((x) => updateRegion(x, sel.region.id, { at }));
    setMsg(`Spotted at ${barsBeats(sRef.current, at)} (${minSec(at)}).`);
  };
  // StatZ (or the sample): deleting the last region of a take lane removes that lane too — only the lane just emptied,
  // never one that is merely new. Everyone else keeps the free "Remove empty takes" button.
  const del = () => {
    if (!sel) return;
    const { track, playlist, region } = { track: sel.track, playlist: sel.playlist, region: sel.region };
    const gone = autoAllowed && playlist.regions.length === 1 && track.playlists.length > 1;
    commit((s) => { const out = removeRegion(s, region.id); return gone ? dropIfEmptied(out, track.id, playlist.id) : out; });
    if (gone) setMsg(`Deleted the region, and the empty take lane "${playlist.name}" with it (StatZ). Undo brings both back.`);
    setSelected(null);
  };

  recordRef.current = record;

  // ---- keys ----
  // The shortcuts are a map every DAW reads (defaults unless changed); Azrael is where it is edited.
  const [keymap, setKeymapRaw] = useState(() => loadKeymap(workflow.app));
  const setKeymap = (m) => { setKeymapRaw(m); saveKeymap(workflow.app, m); };
  const [skin, setSkinRaw] = useState(() => loadSkin(workflow.app));
  const setSkin = (k) => { setSkinRaw(k); saveSkin(workflow.app, k); };
  useEffect(() => {
    const onKey = (e) => {
      // Mounted but hidden behind another app: its keys are that app's keys.
      if (!onScreen) return;
      const inField = !!e.target.closest?.("input, select, textarea");
      // Alt+Left / Alt+Right (Cmd+Left / Right / [ ] on a Mac) are the browser's Back and Forward, and Alt+Left / Right are also this
      // DAW's previous / next hit. They must never fall through to the browser while the DAW is open: with no clip selected they did, so
      // one click on empty space (which deselects) made the next press leave the DAW for the page before it, the home screen.
      const goesBack = (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === "ArrowLeft" || e.key === "ArrowRight"))
        || (e.metaKey && !e.altKey && !inField && ["ArrowLeft", "ArrowRight", "[", "]"].includes(e.key));
      if (goesBack) e.preventDefault();
      if (inField) return;
      // Arrow keys move the SELECTED clip: left/right by a beat (Shift: a bar), up/down to the track above/below.
      // Down from the last track asks before making a new one. Free; Undo puts it back.
      // Clips picked with the rectangle move together: left/right by a beat (Shift: a bar) with their spacing kept, up/down one track each.
      if (multi.length && e.key.startsWith("Arrow") && !e.ctrlKey && !e.metaKey && !e.altKey && !recording) {
        const cur = sRef.current;
        const live = multi.filter((id) => findRegion(cur, id));
        if (live.length) {
          e.preventDefault();
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            const earliest = Math.min(...live.map((id) => findRegion(cur, id).region.at));
            const step = Math.max(-earliest, beatSeconds(cur, headRef.current) * (e.shiftKey ? meterAt(cur, headRef.current) : 1) * (e.key === "ArrowLeft" ? -1 : 1));
            if (step) { moveMany(live, step); }
            else setMsg("These clips are already at the start.");
          } else {
            const dir = e.key === "ArrowDown" ? 1 : -1;
            const from = live.map((id) => ({ id, i: cur.tracks.findIndex((t) => t.id === findRegion(cur, id).track.id) }));
            const lowest = Math.max(...from.map((f) => f.i)) + dir;
            const highest = Math.min(...from.map((f) => f.i)) + dir;
            if (highest < 0) { setMsg("These clips are already on the top track."); return; }
            const extra = Math.max(0, lowest - (cur.tracks.length - 1));
            const room = tierCap == null ? Infinity : tierCap - cur.tracks.length;
            if (extra > room) { setMsg(trackCapLine("Couldn't add a track:")); return; }
            if (extra && !window.confirm(`There ${extra === 1 ? "isn't a track" : "aren't enough tracks"} below. Create ${extra === 1 ? "a new track" : `${extra} new tracks`} and move the clips onto ${extra === 1 ? "it" : "them"}?`)) return;
            commit((x) => {
              let a = x;
              for (let k = 0; k < extra; k += 1) a = addTrack(a, undefined, tierCap);
              return from.reduce((o, f) => {
                const dest = a.tracks[f.i + dir];
                const at = findRegion(o, f.id)?.region.at ?? 0;
                return dest ? moveRegion(o, f.id, at, dest.id) : o;
              }, a);
            });
            restartIfPlaying();
          }
          return;
        }
      }
      if (selected && e.key.startsWith("Arrow") && !e.ctrlKey && !e.metaKey && !e.altKey && !recording) {
        const cur = sRef.current;
        const hit = findRegion(cur, selected);
        if (hit) {
          e.preventDefault();
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            const step = beatSeconds(cur, headRef.current) * (e.shiftKey ? meterAt(cur, headRef.current) : 1) * (e.key === "ArrowLeft" ? -1 : 1);
            commit((x) => ({ ...moveRegion({ ...x, editMode: "slip" }, selected, hit.region.at + step), editMode: x.editMode }));
          } else {
            const i = cur.tracks.findIndex((t) => t.id === hit.track.id);
            const j = i + (e.key === "ArrowDown" ? 1 : -1);
            if (j < 0) { setMsg("That clip is already on the top track."); }
            else if (j < cur.tracks.length) { commit((x) => moveRegion(x, selected, hit.region.at, cur.tracks[j].id)); }
            else if (tierCap != null && cur.tracks.length >= tierCap) { setMsg(trackCapLine("Couldn't add a track:")); }
            else if (window.confirm("There's no track below this one. Create a new track and move the clip onto it?")) {
              commit((x) => { const withT = addTrack(x, undefined, tierCap); const nt = withT.tracks[withT.tracks.length - 1]; return nt && nt.id !== hit.track.id ? moveRegion(withT, selected, hit.region.at, nt.id) : x; });
            }
          }
          return;
        }
      }
      const act = actionFor(keymap, e);
      if (!act) return;
      if (act === "play") { e.preventDefault(); if (recording) record(); else if (playing) stopPlay(); else if (armedTracks(sRef.current).length) record(); else startPlay(); }
      else if (act === "record") { e.preventDefault(); record(); }
      else if (act === "undo") { e.preventDefault(); undo(); }
      else if (act === "redo") { e.preventDefault(); redo(); }
      // Clips picked with the rectangle: Delete / Backspace removes all of them (Undo brings them back), as the Delete button in the bar does.
      else if (act === "delete" && multi.length && !recording) { e.preventDefault(); deleteMany(multi); }
      else if (act === "delete" && selected) { e.preventDefault(); del(); }
      else if (act === "split") { if (multi.length) splitAtPlayhead(multi); else if (selected) split(); else splitAtPlayhead(null); }
      else if (act === "heal" && selected) { e.preventDefault(); healClip(); }
      else if (act === "nexthit" || act === "prevhit") {
        e.preventDefault();
        if (selected) jumpHit(act === "nexthit" ? 1 : -1);
        else setMsg("Select a clip first: Alt+→ and Alt+← jump between hits in the selected clip.");
      }
      else if (act === "home") seek(0);
      else if (act === "addtrack") addOneTrack();
      else if (act === "bounce") { e.preventDefault(); bounce(); }
      else if (act === "loop") { e.preventDefault(); if (session.loop) commit((s) => toggleLoop(s)); else loopSelected(); }
      else if (act === "loopsel") { e.preventDefault(); loopSelected(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // ---- out ----
  // Stems: every track you can hear, rendered on its own exactly as it sounds in this mix (its
  // effects, fader, pan and automation), so the stems summed at 0 dB and centre ARE the bounce.
  // Mix ConnectZ takes them as TrackZ tracks to rebalance and master. Its track count is the tier's.
  const stemTracks = useMemo(() => {
    const heard = new Set(audible(session).map((t) => t.id));
    return session.tracks.filter((t) => heard.has(t.id) && playlistOf(t).regions.length);
  }, [session]);
  const stemCap = lim && "imagez_layers" in lim ? lim.imagez_layers : null;
  // One track alone, pre-fader (0 dB, centre, no automation; its polarity as set): what the timing and gain
  // panels measure, so their answers are about the audio itself rather than the current settings.
  // ---- name & save: the session is kept on this device as it changes; this makes that visible and lets a member name it on purpose ----
  const [savedAt, setSavedAt] = useState(0);
  // A saved session is also kept on the member's account (FileZ) by the one automatic-keeping switch, on every plan. The
  // sounds count against their storage, which the line beside Save says BEFORE it is pressed; the switch turns it off.
  const nameAndSave = async () => {
    let name = session.name;
    if (!name || name === "Untitled session") {
      const given = window.prompt("Name this session", "");
      if (given === null) return;                                  // cancelled: nothing changes
      name = given.trim().slice(0, 60) || "Untitled session";
    }
    const next = { ...sRef.current, name };
    commit((x) => ({ ...x, name }));
    try { await saveSession(sessionId, workflow.app, next); setStoreErr(""); setSavedAt(Date.now()); refreshList(); }
    catch (e) { setStoreErr(`Couldn't keep this session on the device: ${e.message}`); return; }
    if (autoAccount && !cloudOn && !optedOut) {
      setCloudBusy(true); setCloudMsg("Saving to your account…");
      try {
        await syncSession(sessionId);
        setCloudOn(true); setCloudMsg("Saved to your account — open it from any device you sign in on.");
        api("/api/economy/uploads/").then(setStorage).catch(() => {});
        refreshList();
      } catch (e) { setCloudMsg(`Saved on this device, but not on your account: ${e.message}`); }
      finally { setCloudBusy(false); }
    }
  };

  // ---- key and tempo from the instrumental: free, on this device, and it says what it heard ----
  const [keyNote, setKeyNote] = useState("");
  const [keyBusy, setKeyBusy] = useState(false);
  const channelsOf = (buf) => ({ channels: Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c)), rate: buf.sampleRate });
  const renderOnly = (cur, picked) => {
    const ids = new Set(picked.map((t) => t.id));
    return daw.bounce({ ...cur, tracks: cur.tracks.map((x) => ({ ...x, solo: ids.has(x.id), mute: ids.has(x.id) ? false : x.mute, ...(ids.has(x.id) ? { gain: 0, group: "", pan: 0, auto: {} } : {}) })) }, { tail: 0 });
  };
  // ChordZ beside the DAW in the project's key: the same key handoff KeyBadge uses, without leaving the DAW. Already open, it
  // changes key in place; closed, it opens and takes the key as it mounts. Free.
  const chordsInKey = () => {
    const k = keyOfSession(session.key);
    if (!k) return;
    handInPlace("chordz", { ...k, from: "project", label: session.key });
    window.dispatchEvent(new CustomEvent("mcz-mini-show", { detail: "chordz" }));
  };
  // The song's side of the recording desk: what its stations open with, and what they can hand back.
  const deskSong = {
    bpm: session.bpm, key: keyOfSession(session.key), keyLabel: session.key || "", click, setClick,
    setBpm: (bpm) => commit((x) => setSession(x, { bpm })),
    setKey: (found) => { const named = sessionKeyFor(found); if (named) commit((x) => setSession(x, { key: named })); },
  };
  const detectProjectKey = async () => {
    const cur = sRef.current;
    const withAudio = (t) => playlistOf(t).regions.length > 0;
    const all = cur.tracks.filter(withAudio);
    if (!all.length) { setKeyNote("Add or record some audio first — there is nothing to listen to yet."); return; }
    // The key listens to the instrumental (no vocals, no drums: drums have no pitch). The tempo listens to everything but the
    // vocals, drums included, because they carry the pulse. With no such track either one falls back to the whole mix and says so.
    let inst = instrumentalTracks(cur.tracks, withAudio), keyWhole = false;
    if (!inst.length) { inst = all; keyWhole = true; }
    let beat = rhythmTracks(cur.tracks, withAudio), beatWhole = false;
    if (!beat.length) { beat = all; beatWhole = true; }
    setKeyBusy(true); setKeyNote("");
    try {
      const keyBuf = await renderOnly(cur, inst);
      const found = detectKeyFromChannels(channelsOf(keyBuf));
      const sameSet = beat.length === inst.length && beat.every((t, i) => t.id === inst[i].id);
      const tempoBuf = sameSet ? keyBuf : await renderOnly(cur, beat);
      const tempo = detectTempoFromChannels(channelsOf(tempoBuf));
      const named = sessionKeyFor(found);
      if (named || tempo) commit((x) => setSession(x, { ...(named ? { key: named } : {}), ...(tempo ? { bpm: tempo.bpm } : {}) }));
      const set = [named && `key to ${named}`, tempo && `tempo to ${tempo.bpm} BPM`].filter(Boolean).join(" and ");
      setKeyNote(`${keySentence(found, inst.map((t) => t.name), keyWhole)} ${tempoSentence(tempo, beat.map((t) => t.name), beatWhole)}${set ? ` I've set the project ${set}.` : ""}`);
    } catch (e) {
      setKeyNote(`Couldn't read this audio: ${e.message || "unknown error"}`);
    } finally { setKeyBusy(false); }
  };
  const measureTrackAudio = async (t) => {
    const cur = sRef.current;
    const solo = { ...cur, master: 0, masterInserts: [], buses: [], tracks: cur.tracks.map((x) => ({ ...x, solo: x.id === t.id, mute: x.id === t.id ? false : x.mute, ...(x.id === t.id ? { gain: 0, group: "", pan: 0, auto: {}, sends: {}, inserts: t.inserts || x.inserts } : {}) })) };
    const buf = await daw.bounce(solo, { tail: 0 });
    return { channels: Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c)), rate: buf.sampleRate };
  };
  // Normalize: each ticked track (or all of them when none is ticked) gets the fader that puts its peak at -1 dBFS.
  const normalizeTracks = async () => {
    setErr("");
    const ids = pickedLive.length ? pickedLive : session.tracks.map((t) => t.id);
    const targets = session.tracks.filter((t) => ids.includes(t.id) && playlistOf(t).regions.length);
    if (!targets.length) { setMsg("Nothing to normalize yet: no track has audio on it."); return; }
    const moves = []; const quiet = []; const maxed = [];
    try {
      for (const [i, t] of targets.entries()) {
        setBusy(`Measuring ${i + 1} of ${targets.length}: ${t.name}…`);
        const r = normalizeGain((await measureTrackAudio(t)).channels);
        if (!r) quiet.push(t.name); else { moves.push({ id: t.id, gain: r.gain }); if (r.clamped) maxed.push(t.name); }
      }
      if (moves.length) commit((s) => moves.reduce((acc, m) => setTrack(acc, m.id, { gain: m.gain }), s));
      setMsg(`${moves.length ? `Normalized ${moves.length} track${moves.length === 1 ? "" : "s"} so each one's loudest moment sits at ${NORMALIZE_TARGET_DB} dBFS (peak, not loudness — two tracks can still sound different in level). Undo puts the faders back.` : "Nothing changed."}${maxed.length ? ` ${maxed.join(", ")} hit the top of the fader and are still quiet.` : ""}${quiet.length ? ` Silent, left alone: ${quiet.join(", ")}.` : ""} Stacked tracks can add up past 0 dB on the master, so check the meter.`);
    } catch (e) { setErr(e.message); } finally { setBusy(""); }
  };
  const sendStems = async () => {
    setErr("");
    const list = stemCap == null ? stemTracks : stemTracks.slice(0, stemCap);
    if (!list.length) { setErr("No track has audio to send."); return; }
    const stems = [];
    try {
      for (const [i, t] of list.entries()) {
        setBusy(`Rendering stem ${i + 1} of ${list.length}: ${t.name}…`);
        const cur = sRef.current;
        const solo = { ...cur, tracks: cur.tracks.map((x) => ({ ...x, solo: x.id === t.id, mute: x.id === t.id ? false : x.mute })) };
        const buf = await daw.bounce(solo);
        stems.push({ title: `${t.name}.wav`, blob: daw.toWav(buf, 24) });
      }
      // Kept on this device before they are handed over, so a reload or a closed tab cannot take them. Mix ConnectZ opens them
      // from here, and they stay there until the member removes them.
      setBusy("Keeping the stems on this device…");
      const batch = uid("stems");
      const persisted = await askToKeep();
      try {
        await keepStems(batch, { session: session.name, of: stemTracks.length, stems, persisted });
        handOff("mixconnectz", "mixz-tracks", { batch, title: session.name, of: stemTracks.length });
      } catch (e) {
        // Not kept (the device is full, or this is a private window): hand them over from this tab as before, and say so.
        handOff("mixconnectz", "mixz-tracks", { stems: stems.map((st) => ({ url: URL.createObjectURL(st.blob), title: st.title })), title: session.name, of: stemTracks.length, kept: false });
        setStoreErr(`The stems couldn't be kept on this device (${e.message}). They're in Mix ConnectZ, but a reload before you've saved the master loses them.`);
      }
    } catch (e) { setErr(e.message); } finally { setBusy(""); }
  };

  const bounce = async () => {
    setErr(""); setUpload(null);
    setBusy("Bouncing the mix…");
    try {
      const buf = await daw.bounce(sRef.current);
      const blob = daw.toWav(buf, 24);
      if (bounced?.url) URL.revokeObjectURL(bounced.url);
      setBounced({ blob, url: URL.createObjectURL(blob), seconds: buf.duration, session: sRef.current });
    } catch (e) { setErr(e.message); } finally { setBusy(""); }
  };
  const fileName = () => `${(projectTitle(session) || workflow.app).replace(/[^\w-]+/g, "_").slice(0, 40)}.wav`;
  const saveToFileZ = async () => {
    if (!bounced) return;
    setBusy("Saving to FileZ…"); setErr("");
    try {
      const form = new FormData();
      form.append("file", bounced.blob, fileName());
      const res = await api("/api/economy/uploads/", { method: "POST", body: form });
      setUpload(res?.upload || null);
      setStorage(res);
    } catch (e) { setErr(e.message); } finally { setBusy(""); }
  };
  const bounceMb = bounced ? bounced.blob.size / 1048576 : 0;
  // A bounce still matches when nothing was edited since: sessions are replaced, never changed in place, so the object is the test.
  const bounceCurrent = !!bounced && bounced.session === sRef.current;
  // "Send to the coach": bounce (unless the bounce on screen still matches), save to FileZ (the coach reads a take by its upload
  // id), then open the coach with it loaded. Each step's failure stops the rest and says which step it was; nothing is charged here.
  const sendToCoach = async (app) => {
    setErr(""); setMsg("");
    try {
      let b = bounceCurrent ? bounced : null;
      let up = b ? upload : null;
      if (!b) {
        setBusy("Bouncing the mix…"); setUpload(null);
        const buf = await daw.bounce(sRef.current);
        const blob = daw.toWav(buf, 24);
        if (bounced?.url) URL.revokeObjectURL(bounced.url);
        b = { blob, url: URL.createObjectURL(blob), seconds: buf.duration, session: sRef.current };
        setBounced(b);
      }
      if (!up) {
        setBusy("Saving to FileZ…");
        const form = new FormData();
        form.append("file", b.blob, fileName());
        const res = await api("/api/economy/uploads/", { method: "POST", body: form });
        up = res?.upload || null;
        setUpload(up); setStorage(res);
        if (!up) throw new Error("The mix wasn't saved to FileZ.");
      }
      handOff(app, "", { kind: "upload", upload_id: up.id, title: session.name, coach_kind: "audio", audio_url: up.url });
    } catch (e) { setErr(`${e.message} Nothing was sent to the coach and nothing was charged.`); } finally { setBusy(""); }
  };
  const sendMb = bounceCurrent ? bounceMb : wavBytes(Math.ceil((lengthOf(session) + 2) * 48000), 2, 24) / 1048576;

  const mixEl = (
    <MixWindow
          session={session} daw={daw} playing={playing}
          onTrack={(id, patch) => { if (playing) recordWrite(id, patch); commit((s) => setTrackGrouped(s, id, patch)); }}
          autoMode={autoMode} onAutoMode={setAutoMode} writeAuto={writeAuto} onWriteAuto={(on) => { if (!on) flushWrites(); setWriteAuto(on); }}
          autoAllowed={autoAllowed} bands={{ cap: bandCap(lim), above: bandsAbove(lim) }}
          onInserts={setInserts} onPlay={() => (playing ? stopPlay() : startPlay())} onCommitFx={commitFx} recording={recording}
          onMaster={(g) => commit((s) => setSession(s, { master: g }))}
          onVca={(g, db) => commit((s) => setVca(s, g, db))}
          onSoloMode={(m) => commit((s) => setSession(s, { soloMode: m }))}
          onClone={cloneOne} cloneWhy={cloneWhy}
        />
  );

  const newOne = () => {
    if (playing) stopPlay();
    flushNow(); asOpened.current = null;
    past.current = []; future.current = [];
    put(setSession(newSession(), { editMode: workflow.editMode || "slip" }));
    setSessionId(uid("ses")); setSelected(null); setPlayhead(0); setBounced(null); setUpload(null); setMissing(0); setMsg("");
    // A new session starts off the account. It must not inherit the copy the session before it was on.
    setCloudOn(false); setOptedOut(false); setCloudMsg(""); shared.setInfo(null);
  };
  // One of the recent sessions: here if it belongs to this DAW, else in its own. The last edit to this one is kept first.
  const openNewest = async () => {
    if (playing) stopPlay();
    try { await pullShared(shared.info.deal, shared.info.file, { id: sessionId, onStep: (pct) => setBusy(`Getting the newest… ${pct}%`) }); setBusy(""); await open(sessionId); }
    catch (e) { setBusy(""); setErr(e.message); }
  };
  const openRecent = async (r) => {
    if (recording) return;
    if (playing) stopPlay();
    await flushNow();
    if (r.app !== workflow.app) { handOff(r.app, "", { sessionId: r.id }); return; }
    await open(r.id); await markOpened(r.id); refreshList();
  };
  const toggleCloud = async () => {
    setCloudBusy(true); setCloudMsg("");
    try {
      if (cloudOn) {
        if (!window.confirm("Stop keeping this session on your account? Its sounds are removed from your account and your storage is freed. The copy on this device stays.")) return;
        await removeCloud(sessionId);
        await saveSession(sessionId, workflow.app, sRef.current, { on: false, optedOut: true });
        setCloudOn(false); setOptedOut(true); setCloudMsg("Removed from your account. Automatic keeping won't turn it back on.");
      } else {
        await saveSession(sessionId, workflow.app, sRef.current);     // make sure this device has the latest first
        await syncSession(sessionId);
        setCloudOn(true); setOptedOut(false); setCloudMsg("On your account — open it from any device you sign in on.");
        api("/api/economy/uploads/").then(setStorage).catch(() => {});
      }
      refreshList();
    } catch (e) { setCloudMsg(`${cloudOn ? "Couldn't remove it" : "Not kept on your account"}: ${e.message}`); }
    finally { setCloudBusy(false); }
  };
  const dropSession = async () => {
    if (!window.confirm(cloudOn
      ? `Delete "${session.name}" from this device AND your account? Its recordings go with it on both. Anything you saved to FileZ stays.`
      : `Delete "${session.name}" from this device? Its recordings go with it. Anything you saved to FileZ stays.`)) return;
    if (cloudOn) { try { await removeCloud(sessionId); } catch { setStoreErr("Couldn't remove the copy on your account — it is still there. Try again."); return; } }
    try { await removeSession(sessionId); } catch { /* already gone */ }
    dirty.current = false;                                    // nothing of it is saved again on the way out
    newOne();
    refreshList();
  };

  const len = lengthOf(session);
  const armedAll = armedTracks(session);
  const armed = armedAll[0] || null;
  const armedNames = armedAll.length > 2 ? `${armedAll.length} tracks` : armedAll.map((t) => t.name).join(" + ");


  // What the Edison and Pitch editor windows share: the clip selected in the Playlist, putting an edited sound back in it, and sending it to its own track.
  const clipForEditor = () => { const h = selected && findRegion(sRef.current, selected); const b = h && daw.buffer(h.region.src); return b ? { buffer: b, from: h.region.in, to: h.region.out, name: h.region.name, id: h.region.id } : null; };
  const replaceClipSound = async (regionId, blob, name) => {
                       const h = findRegion(sRef.current, regionId); if (!h) throw new Error("That clip isn't on the Playlist any more. Send the edit to its own track instead.");
                       const meta = await daw.decode(await blob.arrayBuffer(), name);
                       commit((x) => updateRegion(addSource(x, { id: meta.id, name, duration: meta.duration, channels: meta.channels, rate: meta.rate }), regionId, { src: meta.id, in: 0, out: meta.duration, name, warp: undefined }));
                       try { await putSource(meta.id, blob); } catch { setStoreErr("The edited clip is in this session but couldn't be kept on the device — bounce or save before closing the tab."); }
                     };
  // Smart Tempo, follow a live player: the selected clip's hits are tracked as a beat and written into the tempo map (followTempo.js). Needs the clip at bar 1.
  const followPlayer = () => {
    const c = clipForEditor(); const h = selected && findRegion(sRef.current, selected);
    if (!c || !h) { setErr("Select the clip of the live player first, placed at the very start of the song."); return; }
    if (h.region.at > 0.05) { setErr("Move that clip to the very start of the song first: the map counts bars from there."); return; }
    setErr(""); setMsg("");
    const rate = c.buffer.sampleRate, a = Math.round(c.from * rate), b = Math.round(c.to * rate);
    const chans = Array.from({ length: Math.min(2, c.buffer.numberOfChannels) }, (_, i) => c.buffer.getChannelData(i).slice(a, b));
    const hits = findTransients(chans, rate, { sensitivity: 0.6 });
    const start = { bpm: startTempo(hits) };
    if (hits.length < MIN_HITS || !start.bpm) { setErr(`Only ${hits.length} clear hits found. It needs at least ${MIN_HITS} and a steady pulse to follow; a click track or drums work best.`); return; }
    const map = tempoMapFrom(trackBeats(hits, start.bpm), { perBar: Math.max(1, Math.round(Number(sRef.current.meter) || 4)) });
    if (!map) { setErr("That clip is too short to follow: it needs a couple of bars."); return; }
    commit((x) => ({ ...setSession(x, { bpm: Math.round(map.bpm) }), tempos: map.tempos }));
    setMsg(map.tempos.length ? `Followed ${map.bars} bars: ${Math.round(map.bpm)} BPM at the start with ${map.tempos.length} tempo change${map.tempos.length === 1 ? "" : "s"} written into the Tempo map. Undo takes it back.` : `Followed ${map.bars} bars: a steady ${Math.round(map.bpm)} BPM, so the project tempo is set and no changes were needed.`);
  };
  const midiTarget = useRef(null);
  const editClipNotes = (regionId) => {
    const h = findRegion(sRef.current, regionId); const m = h?.region.midi; if (!m) return;
    midiTarget.current = regionId;
    setMidiIn({ take: { name: h.region.name.replace(/\.wav$/i, "").split(" · ")[0], bpm: m.bpm, notes: m.notes, soundKey: m.patch ? registerTemp(m.patch) : m.sound, soundLabel: m.patch ? `🎛️ ${m.patch.name || "Its own patch"}` : m.sound }, n: Date.now() }); setView("midi");
    setMsg("The clip's notes are open in the MIDI window. Press Send there to put the edited sound back on the same clip.");
  };
  const sendEditedSound = async (blob, name) => { await bring([{ name, blob }], { own: true }); };

  return (
    <div className="space-y-3" style={skinFilter(skin) ? { filter: skinFilter(skin) } : undefined}>
      <header className="flex items-center gap-3">
        <IconImg icon={workflow.icon} alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24"
                 fallback={<span className="text-4xl">{workflow.emoji}</span>} />
        <div className="min-w-0">
          <h2 className={nameInArt(workflow.key) ? "sr-only" : "font-display text-2xl font-extrabold text-mcz-cyan"}>{workflow.emoji} {workflow.name}</h2>
          <p className="text-sm text-white/60">{workflow.tagline}</p>
        </div>
      </header>
      <RecentSessions rows={rows} listErr={listErr} currentId={sessionId} disabled={recording || !!busy} onOpen={openRecent} onKept={refreshList} />
      <DawCompare app={workflow.app} />
      {/* The helpers a session needs beside it — each opens as a mini pane next to the DAW, which stays
          open and keeps playing or recording. Tap again to close. Free at every tier. */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs" data-tour="daw-helpers">
        {/* One tap for the whole practice kit on one page: MetZ, TunerZ, ChordZ and Sentence ConnectZ as
            mini panes beside the DAW. Tap again and they all close. Free; mini panes are not PaneZ opens. */}
        <button type="button" className="pill !border-mcz-cyan/60 text-[11px] font-semibold !text-mcz-cyan"
                onClick={() => window.dispatchEvent(new CustomEvent("mcz-kit"))}>🧰 Whole kit on one page</button>
        <button type="button" className="pill !border-mcz-gold/60 text-[11px] font-semibold !text-mcz-gold" onClick={() => setReading(true)}>🎬 Recording desk</button>
        <span className="text-white/60">Keep open beside it:</span>
        {[["metz", "🎚️ MetZ"], ["tunerz", "🎯 TunerZ"], ["chordz", "🎼 ChordZ"], ["sentenceconnectz", "✍️ Sentence ConnectZ"]].map(([k, label]) => (
          <button key={k} type="button" className="pill text-[11px]" onClick={() => window.dispatchEvent(new CustomEvent("mcz-mini", { detail: k }))}><AppText text={label.replace(/^\S+ /, "")} /></button>
        ))}
        <span className="text-white/60">· Split the page with:</span>
        {[["sentencez", "📝 SentenceZ"], ["sentenceconnectz", "✍️ Sentence ConnectZ"]].map(([k, label]) => (
          <button key={`split-${k}`} type="button" className="pill text-[11px]" onClick={() => window.dispatchEvent(new CustomEvent("mcz-split", { detail: k }))}>⊞ <AppText text={label.replace(/^\S+ /, "")} /></button>
        ))}
      </div>

      <p className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/70">
        <span className="text-emerald-300">Free.</span> Everything runs on your device, and your session is kept in this browser.{" "}
        {autoAccount
          ? <>It is also kept on your account as you work, so it opens on your other devices. Its sounds use your storage{storage?.storage_free_mb != null ? ` (${storage.storage_free_mb} MB free)` : ""}. Untick "Keep everything on my account" to stop that for new sessions.</>
          : <>Nothing is uploaded until you press Save to FileZ or Open on my other devices, which use your storage{storage?.storage_free_mb != null ? ` (${storage.storage_free_mb} MB free)` : ""}.</>}{" "}
        Use headphones when you record, so the playback doesn't get into the mic.
      </p>
      {note && <p className="text-[11px] text-white/60">🔌 {note}</p>}
      {storeErr && <p className="text-xs text-amber-200">{storeErr}</p>}
      {cloudMsg && <p className="text-xs text-white/70" role="status">☁️ {cloudMsg}</p>}
      {lost.length > 0 && !recording && (
        <div className="re-card space-y-1 text-xs">
          <p className="font-semibold text-amber-200">A take was interrupted — {lost.length === 1 ? "it is" : `${lost.length} are`} still on this device</p>
          {lost.map((r) => (
            <p key={r.id} className="flex flex-wrap items-center gap-2 text-white/70">
              Recorded {new Date(r.startedAt).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
              <button type="button" className="re-btn !w-auto px-2 py-0.5" disabled={!!busy} onClick={() => recoverTake(r.id)}>Recover it · free</button>
              <button type="button" className="re-btn !w-auto px-2 py-0.5" disabled={!!busy} onClick={() => recoverTake(r.id, false)}>Discard</button>
            </p>
          ))}
        </div>
      )}
      {keepNote && <p className="text-xs text-amber-200">This browser didn't promise to keep your sessions if the device runs short of space. Bounce or Save to FileZ for a copy you can't lose.</p>}
      {plugged && (
        <p className="text-xs text-white/75" role="status" data-tour="daw-plugged">
          🔌 <b className="text-white">{plugged.label}</b> is plugged in.{" "}
          {inputFor().id === plugged.deviceId ? <span className="text-emerald-300">Armed tracks record from it.</span>
            : <button type="button" className="re-btn !w-auto px-2 py-0.5" disabled={recording} onClick={recordFromPlugged}>Record from it · free</button>}
        </p>
      )}
      {missing > 0 && <p className="text-xs text-amber-200">{missing} recording{missing === 1 ? "" : "s"} in this session couldn't be found on this device, so {missing === 1 ? "it plays" : "they play"} as silence.</p>}

      {stilled.length > 0 && (
        <p role="status" className="text-xs text-amber-200">
          This session had a modulator on {stilled.join(", ")}. Those settings can't be moved while it plays any more, so they stay where the knob is. Everything else is as you left it.{" "}
          <button type="button" className="underline" onClick={() => setStilled([])}>Got it</button>
        </p>
      )}

      <SharedBar s={shared} onNewest={openNewest} disabled={recording || !!busy} />
      {/* Session bar */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <input className="neon-input !w-48 !py-1.5" value={session.name} aria-label="Session name"
               onChange={(e) => commit((s) => ({ ...s, name: e.target.value.slice(0, 60) }))} />
        <button type="button" className="re-btn !w-auto px-3" onClick={nameAndSave}
                title="Kept on this device as you work. This names it and saves it right now. To keep a copy of the sound itself, bounce it and Save to FileZ.">
          💾 {session.name === "Untitled session" ? "Name & save" : "Save"}
          {autoAccount && !cloudOn && !optedOut && <span className="ml-2 text-mcz-ember">−{mb(cloudBytes)} MB storage</span>}
          {autoAccount && !cloudOn && !optedOut && <span className="ml-1 text-emerald-300">+ on any device</span>}
        </button>
        <label className="flex items-center gap-1 text-emerald-200" title="Every change to a session that has sound in it is saved to your account a few seconds after you make it, so nothing is lost if this device is lost or its storage is cleared, and it opens on your other devices. Its sounds count against your storage. Take a session off the account with 'On my other devices ✓' and automatic keeping leaves it alone.">
          <input type="checkbox" checked={autoAccount} onChange={(e) => setAutoAccount(e.target.checked)} /> Keep everything on my account automatically
        </label>
        {!shared.info && <PutInCollab session={session} sessionId={sessionId} disabled={isBlank(session) || recording || !!busy}
          flush={() => { dirty.current = true; return flushNow(); }}
          onPut={async (r) => { await refreshList(); await open(r.id); }} />}
        {!shared.info && <button type="button" className="re-btn !w-auto px-3" disabled={cloudBusy} onClick={toggleCloud} data-tour="daw-cloud"
                title={cloudOn ? "Stops keeping this session on your account and frees the storage its sounds used." : "Keeps this session on your account so it opens on your other devices."}>
          ☁️ {cloudBusy ? "Working…" : cloudOn ? "On my other devices ✓" : "Open on my other devices"}
          {!cloudBusy && !cloudOn && (
            <span className="ml-2 text-mcz-ember">−{mb(cloudBytes)} MB storage{storage?.storage_free_mb != null ? ` (${storage.storage_free_mb} free)` : ""}</span>
          )}
          {!cloudBusy && !cloudOn && <span className="ml-1 text-emerald-300">+ opens on any device</span>}
        </button>}
        <span className="text-[11px] text-white/50" role="status">
          {savedAt ? `Saved on this device · ${new Date(savedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : "Kept on this device as you work"}
        </span>
        <select className="neon-input !w-auto !py-1.5" value="" data-nomemo="true" aria-label="Open a saved session"
                onChange={(e) => { const r = saved.find((x) => x.id === e.target.value); if (r) openRecent(r); }}>
          <option value="">Open a session…</option>
          {saved.map((r) => <option key={r.id} value={r.id}>{[r.genre, r.key, r.name].filter(Boolean).join(" - ")}{r.skills?.length ? ` · ${r.skills.length} skill${r.skills.length === 1 ? "" : "s"}` : ""} · {new Date(r.updated).toLocaleDateString()}{originNote(r)}</option>)}
        </select>
        <select className="neon-input !w-auto !py-1.5" value="" data-nomemo="true" aria-label="Open this session in another DAW" disabled={isBlank(session) || recording}
                title="Saves this session, then opens a COPY in the DAW you pick. This one stays here, unchanged. Tracks, clips, effects, automation, markers and tempo travel; a DAW's own extras (the Channel Rack's patterns, the Slicer) stay where they were made."
                onChange={async (e) => { const to = e.target.value; if (!to) return; dirty.current = true; await flushNow(); handOff(to, "", { sessionId: sidRef.current, copy: true }); }}>
          <option value="">Open in another DAW…</option>
          {Object.entries(DAW_NAMES).filter(([k]) => k !== workflow.app).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
        </select>
        {others.length > 0 && (
          <select className="neon-input !w-auto !py-1.5" value="" data-nomemo="true" aria-label="Copy in a session from another DAW"
                  title="Opens a copy here. The original stays in its own DAW, unchanged."
                  onChange={(e) => e.target.value && open(e.target.value, true)}>
            <option value="">Copy in from another DAW…</option>
            {others.map((r) => <option key={r.id} value={r.id}>{DAW_NAMES[r.app] || r.app} · {r.name} · {new Date(r.updated).toLocaleDateString()}{originNote(r)}</option>)}
          </select>
        )}
        <CreditsWaiting className="basis-full" />
        <details className="basis-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs" data-tour="daw-credits">
          <summary className="cursor-pointer text-white/80">Who made what: <b>{labelsOf(session).length ? `${labelsOf(session).length} named` : "no one named yet"}</b></summary>
          <div className="mt-2">
            <PartLabels app="dawz" work={isBlank(session) ? "" : sessionId} disabled={recording}
                        parts={[
                          ...session.tracks.map((tr) => ({ key: partKey("track", tr.id), name: tr.name, by: tr.by, onChange: (by) => commit((x) => setTrack(x, tr.id, { by })) })),
                          ...(sel ? [{ key: partKey("clip", sel.region.id), name: `Clip: ${sel.region.name || "selected clip"}`, by: sel.region.by, onChange: (by) => commit((x) => updateRegion(x, sel.region.id, { by })) }] : []),
                        ]} />
          </div>
        </details>
        <details className="basis-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs" data-tour="daw-project-details">
          <summary className="cursor-pointer text-white/80">Project details: <b>{projectTitle(session) || "not set"}</b>{session.skills?.length ? ` · ${session.skills.length} skill${session.skills.length === 1 ? "" : "s"} used` : ""}</summary>
          <div className="mt-2 space-y-2">
            <p className="text-white/60">Saved with the project and used to name it: <b>Genre - Key - Name</b>. Skills used are your own learned skills, the same list a post uses.</p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1 text-white/60">Genre
                <select className="neon-input !w-auto !py-1" data-nomemo="true" aria-label="Project genre" value={GENRES.includes(session.genre) ? session.genre : ""}
                        onChange={(e) => commit((s) => setSession(s, { genre: e.target.value }))}>
                  <option value="">{session.genre && !GENRES.includes(session.genre) ? `Your own: ${session.genre}` : "not set"}</option>
                  {GENRE_GROUPS.map((grp) => (
                    <optgroup key={grp.key} label={`${grp.emoji} ${grp.label}`}>
                      {grp.genres.map(([name, emoji]) => <option key={name} value={name}>{name} {emoji}</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
              <input className="neon-input !w-40 !py-1" maxLength={60} placeholder="…or type your own" aria-label="Project genre, your own"
                     value={session.genre || ""} onChange={(e) => commit((s) => setSession(s, { genre: e.target.value }))} />
            </div>
            <SkillsUsed value={session.skills || []} onChange={(skills) => commit((s) => setSession(s, { skills }))} label="Skills used on this project" />
          </div>
        </details>
        <button type="button" className="re-btn !w-auto px-3" onClick={newOne}><Plus size={13} /> New</button>
        <button type="button" className="re-btn !w-auto px-3" onClick={dropSession}><Trash2 size={13} /> Delete</button>
        <button type="button" className="re-btn !w-auto px-3" onClick={() => fileIn.current?.click()}><Upload size={13} /> Import audio</button>
        <input ref={fileIn} type="file" accept="audio/*,video/*" multiple className="hidden" onChange={(e) => { fromDevice(e.target.files || []); e.target.value = ""; }} />
        <button type="button" className="re-btn !w-auto px-3" onClick={() => stemIn.current?.click()} data-tour="daw-import-stems"><Upload size={13} /> Import stems</button>
        <input ref={stemIn} type="file" accept="audio/*" multiple className="hidden" onChange={(e) => { fromStems(e.target.files || []); e.target.value = ""; }} />
        <button type="button" className="re-btn !w-auto px-3" onClick={() => setLib(true)}><FolderOpen size={13} /> From FileZ</button>
      </div>

      {cleaned && (
        <p role="status" className="rounded-xl border border-emerald-300/40 bg-emerald-300/10 px-3 py-2 text-xs text-white/80">
          <span className="font-semibold text-emerald-300">StatZ removed {cleaned.n} cop{cleaned.n === 1 ? "y" : "ies"} of the same audio</span>
          {" "}so each recording plays once ({cleaned.names.join(", ")}). Undo puts them back.{" "}
          <button type="button" className="underline" onClick={() => setCleaned(null)}>OK</button>
        </p>
      )}
      {copies.map((g) => (
        <div key={g.join()} role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border border-mcz-gold/50 bg-mcz-gold/10 px-3 py-2 text-xs">
          <span className="font-semibold text-mcz-gold">⚠ {g.length} tracks play the same audio</span>
          <span className="text-white/75">— {g.slice(0, 4).map(nameOf).join(", ")}{g.length > 4 ? ` and ${g.length - 4} more` : ""}. Copies of one recording stacked together sound like static.</span>
          <button type="button" className="re-btn !w-auto px-3 !py-1" onClick={() => muteCopies(g)}>Mute the copies (keep {nameOf(g[0])})</button>
          <button type="button" className="re-btn !w-auto px-3 !py-1 !text-mcz-ember" onClick={() => removeCopies(g)}>Remove the copies</button>
          <span className="text-emerald-300">Free · Undo puts it back</span>
        </div>
      ))}
      {clipDb != null && (
        <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border border-mcz-ember/50 bg-mcz-ember/10 px-3 py-2 text-xs">
          <span className="font-semibold text-mcz-ember">⚠ The mix is clipping</span>
          <span className="text-white/75">— peaks reach +{clipDb} dB over full scale. Clipping across a song sounds like static or distortion, not your tracks.</span>
          <button type="button" className="re-btn !w-auto px-3 !py-1" onClick={fixClip}>Turn every fader down {Math.ceil(clipDb + 1)} dB</button>
          <span className="text-emerald-300">Free · Undo puts it back</span>
        </div>
      )}
      {/* Always on screen, whatever is scrolled: is this RECORDING, or only PLAYING? Two different red/blue states, and a
          line saying what to press when a track is armed but nothing is being recorded. */}
      {(recording || playing || busy || err || armedAll.length > 0) && (
        <div role="status" aria-live="assertive"
             className={`fixed bottom-[136px] right-3 sm:bottom-24 z-50 max-w-[18rem] rounded-2xl border-2 px-4 py-2 text-sm font-bold shadow-xl ${err
               ? "border-red-400 bg-red-950/95 text-red-100"
               : busy ? "border-amber-300 bg-slate-900/95 text-amber-200"
               : recording ? "pointer-events-none animate-pulse border-red-400 bg-red-600 text-white shadow-[0_0_28px_rgba(239,68,68,0.7)]"
               : "border-cyan-400/70 bg-slate-900/95 text-cyan-200"}`}>
          {err ? <><span>⚠ {err}</span> <button type="button" className="ml-2 underline" onClick={() => setErr("")}>OK</button></>
            : busy ? <>⏳ {busy}</>
            : recording && playhead < recFrom - 0.05 ? <>▶ PRE-ROLL — recording starts at {minSec(recFrom)}<span className="block text-[11px] font-semibold text-white/90">what you hear now is the lead-in; it is not kept</span></>
            : recording ? <>● RECORDING {minSec(Math.max(0, playhead - recFrom))}<span className="block text-[11px] font-semibold text-white/90">onto {armedAll.map((t) => t.name).join(" + ") || "armed track"} · from {minSec(recFrom)}</span><span className="block text-[11px] font-semibold text-white/90">{silentFor > 1.5 ? "Beat/mix is silent in the app" : outDb != null ? `beat/mix going out: ${outDb < -60 ? "—" : Math.round(outDb)} dB` : ""}</span></>
            : <>
                {playing ? "▶ PLAYING — not recording" : "⏺ Armed — not recording yet"}
                <span className="block text-[11px] font-semibold text-white/70">{armedAll.length ? `${armedAll.map((t) => t.name).join(" + ")} armed. Space records when a track is armed.` : "nothing is being captured"}</span>
                <button type="button" onClick={() => seek(0)} className="mt-1 block w-full rounded-full border border-cyan-300/60 px-3 py-1 text-xs font-bold text-cyan-100 hover:bg-white/10 active:scale-95" title="Move the playhead back to 0:00 (Enter)">
                  ⏮ Rewind to start <span className="font-semibold opacity-70">{minSec(playhead)}</span>
                </button>
                {!reading && <button type="button" onClick={() => setReading(true)} className="mt-1 block w-full rounded-full border border-cyan-300/60 px-3 py-1 text-xs font-bold text-cyan-100 hover:bg-white/10">🎬 Desk: tuner, click, chords, lyrics</button>}
                {armedAll.length > 0 && (
                  <button type="button" onClick={record} disabled={!!busy}
                          className="mt-1 w-full rounded-full bg-red-600 px-3 py-1.5 text-sm font-extrabold text-white shadow-[0_0_14px_rgba(239,68,68,0.6)] active:scale-95">
                    ● Record now <span className="font-semibold opacity-80">(or press R)</span>
                  </button>
                )}
              </>}
        </div>
      )}
      {/* Idle (nothing playing or armed): the status panel above is not showing, so rewind stands alone in its corner. It is always there
          while this DAW is on screen, because getting back to 0:00 is what you reach for after every listen. */}
      {onScreen && !(recording || playing || busy || err || armedAll.length > 0) && (
        <button type="button" onClick={() => seek(0)} title="Move the playhead back to 0:00 (Enter)" aria-label="Rewind to the start"
                className="fixed bottom-[136px] right-3 sm:bottom-24 z-50 rounded-full border-2 border-cyan-400/70 bg-slate-900/95 px-4 py-2 text-sm font-bold text-cyan-200 shadow-xl hover:text-white active:scale-95">
          ⏮ Start <span className="font-semibold text-white/60">{minSec(playhead)}</span>
        </button>
      )}
      {/* The recording path, while a take runs: where the sound is coming from, where it is going, how long, and what
          stopping does. A red button alone does not say which track is taking it or that nothing has left the device. */}
      {recording && (
        <div role="status" aria-live="polite" className="rounded-xl border-2 border-red-500/70 bg-red-500/10 p-2 text-xs text-white">
          <p className="font-bold text-red-300">
            <span className="animate-pulse">●</span> Recording {minSec(Math.max(0, playhead - recFrom))}
            {cyclePass > 0 && ` · pass ${cyclePass}`}
          </p>
          <p className="mt-1 text-white/85">
            <span className="text-white/60">Path:</span>{" "}
            {armedAll.map((t) => `🎤 ${t.input?.device ? "chosen input" : "default mic"}${t.input?.channel && t.input.channel !== "both" ? ` (${t.input.channel})` : ""} → ${t.name}`).join("  ·  ")}
            {" → "}{cyclePass > 0 ? "one take per pass" : punchRef.current?.preroll ? `a new take from ${minSec(punchRef.current.in)} (you hear ${Math.round(punchRef.current.in - punchRef.current.from)} s of lead-in first)` : punchRef.current ? "punch in/out (only inside the loop is kept)" : `a new take starting at ${barsBeats(session, recFrom)}`}
          </p>
          <p className="mt-1 text-white/60">
            Stop recording adds it to the track{armedAll.length > 1 ? "s" : ""} and keeps the sound on this device as a 24-bit WAV. Nothing is uploaded until you press Save to FileZ.
          </p>
        </div>
      )}
      <DawTuner daw={daw} track={armed} cap={tierCap === undefined ? 3 : tierCap} disabled={!!busy && !recording} beatBusy={keyBusy}
                onKeyFromBeat={detectProjectKey}
                onSetKey={(found) => {
                  const named = sessionKeyFor(found);
                  if (named) { commit((x) => setSession(x, { key: named })); setMsg(`Project key set to ${named}. ${keySentence(found, [armed?.name || "your input"], false)}`); }
                }} />
      {reading && onScreen && (
        <RecordingDesk song={deskSong} kept={session.lyrics} onKeep={setLyrics} now={playhead} running={playing || recording} recording={recording} onClose={() => setReading(false)}>
          <button type="button" onClick={record} disabled={!!busy && !recording} className={`rounded-full px-3 py-1.5 text-xs font-bold ${recording ? "bg-red-600 text-white" : "border border-red-500/70 text-white"}`}>
            <Circle size={11} className="mr-1 inline" fill="currentColor" />{recording ? `Stop ${minSec(Math.max(0, playhead - recFrom))}` : "Record"}</button>
          {!recording && <button type="button" onClick={() => (playing ? stopPlay() : startPlay())} disabled={!!busy} className="rounded-full border border-white/25 px-3 py-1.5 text-xs font-bold text-white">{playing ? "Stop" : "Play"}</button>}
          {!recording && !playing && <button type="button" onClick={() => seek(0)} aria-label="Back to the start" className="rounded-full border border-white/25 px-2 py-1.5 text-xs text-white">⏮</button>}
          {err && <span className="basis-full text-xs text-red-300">{err}</span>}
        </RecordingDesk>
      )}
      {/* Transport */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-black/40 p-2 text-xs">
        <button type="button" className="re-btn !w-auto px-2" aria-label="Back to the start" title="Rewind: move the playhead back to 0:00 (Enter)" onClick={() => seek(0)} disabled={recording}><SkipBack size={14} /> Start</button>
        {playing && !recording
          ? <button type="button" className="neon-btn-primary !w-auto px-3" onClick={stopPlay}><Square size={14} /> Stop</button>
          : <button type="button" className="neon-btn-primary !w-auto px-3" onClick={() => startPlay()} disabled={recording}><Play size={14} /> Play</button>}
        <button type="button" onClick={record} disabled={!!busy && !recording}
                className={`!w-auto min-h-[2.75rem] rounded-full px-5 py-2 text-sm font-bold transition active:scale-95 ${recording ? "animate-pulse bg-red-600 text-white shadow-[0_0_18px_rgba(239,68,68,0.5)]" : "border-2 border-red-500/70 bg-red-500/10 text-mcz-ember"}`}
                title={armed ? `Records onto ${armedAll.map((t) => t.name).join(", ")} at once` : "Arm a track first (R) — arm several to record them together"}>
          <Circle size={16} className="mr-1.5 inline" fill="currentColor" />{recording ? "Stop recording" : armed ? `Record → ${armedNames}` : "Record"}
        </button>
        <button type="button" className="re-btn !w-auto px-3" aria-pressed={reading} data-tour="daw-lyrics" title="Tuner, metronome, chords and your lyrics in one panel, with Record always in it. Free." onClick={() => setReading((v) => !v)}>🎬 {reading ? "Close the desk" : "Desk: tune, tempo, chords, lyrics"}</button>
        <label className="flex items-center gap-1 text-white/70" title="You hear the song for this long BEFORE the take starts, so you come in on what is playing. What the mic hears during it is not kept. Free.">
          Pre-roll
          <select className="neon-input !w-auto !py-0.5" data-nomemo="true" value={preRoll} disabled={recording} onChange={(e) => setPreRoll(Number(e.target.value))} aria-label="Pre-roll seconds">
            {[0, 2, 4, 8].map((n) => <option key={n} value={n}>{n === 0 ? "Off" : `${n} s`}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-1 text-white/70" title="After you press Stop, the song keeps playing for this long so you can hear how the take sits. Free.">
          Post-roll
          <select className="neon-input !w-auto !py-0.5" data-nomemo="true" value={postRoll} disabled={recording} onChange={(e) => setPostRoll(Number(e.target.value))} aria-label="Post-roll seconds">
            {[0, 2, 4, 8].map((n) => <option key={n} value={n}>{n === 0 ? "Off" : `${n} s`}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-1 text-white/70" title="Clicks this many bars before recording starts, so you can come in on the beat. Nothing is recorded during the count-in.">
          Count-in
          <select className="neon-input !w-auto !py-0.5" data-nomemo="true" value={countBars} disabled={recording} onChange={(e) => setCountBars(Number(e.target.value))} aria-label="Count-in bars">
            {COUNT_INS.map((n) => <option key={n} value={n}>{n === 0 ? "Off" : `${n} bar${n === 1 ? "" : "s"}`}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-1 text-white/70" title="Windows can turn the beat down while a mic is open. This lifts the beat by this much ONLY while you record (a limiter keeps it from clipping). Free. Off leaves it exactly as it plays.">
          Beat while recording
          <select className="neon-input !w-auto !py-0.5" data-nomemo="true" value={recBoost} disabled={recording} onChange={(e) => setRecBoost(Number(e.target.value))} aria-label="Beat level while recording">
            {[0, 6, 12, 18].map((n) => <option key={n} value={n}>{n === 0 ? "Normal" : `+${n} dB`}</option>)}
          </select>
        </label>
        <label className={`flex items-center gap-1 ${session.loop ? "text-white/70" : "text-white/35"}`}
               title={session.loop ? "Records only inside the loop region: you hear a bar before it, the take is kept from its start to its end, and recording stops itself at the end. Whatever was there outside it is untouched." : "Draw a loop region first (drag in the loop lane above the ruler): that is the stretch a punch replaces."}>
          <input type="checkbox" checked={punchOn && !!session.loop && !cycleOn} disabled={!session.loop || recording || cycleOn} onChange={(e) => setPunch(e.target.checked)} /> Punch in/out
        </label>
        <label className={`flex items-center gap-1 ${session.loop ? "text-white/70" : "text-white/35"}`}
               title={session.loop ? "Loop recording: the loop plays over and over while you record, and every pass is kept as its own take on the track. Pick the best from the track's take menu. Needs a loop region at least half a second long." : "Draw a loop region first (drag in the loop lane above the ruler): each trip around it becomes a take."}>
          <input type="checkbox" checked={cycleOn && !!session.loop} disabled={!session.loop || recording} onChange={(e) => setCycle(e.target.checked)} /> Cycle record
        </label>
        {recording && cyclePass > 0 && <span className="rounded-full border border-red-400/60 bg-red-500/15 px-2 py-0.5 font-mono text-xs text-red-300" role="status">● pass {cyclePass}</span>}
        <label className="flex items-center gap-1 text-white/70"><input type="checkbox" checked={click} onChange={(e) => setClick(e.target.checked)} disabled={playing} /> Click</label>
        <span className="rounded-lg border border-white/15 bg-black/50 px-2 py-1 text-sm font-semibold text-white" title="This project">
          🎼 {session.name} <span className="font-mono text-mcz-cyan" title={hasTempoChanges(session) ? tempoSummary(session, playhead) : undefined}>· {fmtBpm(Math.round(tempoAt(session, playhead) * 10) / 10)} BPM{hasTempoChanges(session) ? ` · ${meterAt(session, playhead)}/4 here` : ""}</span> <span className="text-emerald-300">· {session.key || "key not set"}</span>
        </span>
        <span className="rounded bg-black/60 px-2 py-1 font-mono text-sm tabular-nums text-emerald-300">{barsBeats(session, playhead)}</span>
        <span className="font-mono tabular-nums text-white/60">{minSec(playhead)} / {minSec(len)}</span>
        <OutputPick daw={daw} />
        {playing && outDb != null && (
          <span className="flex items-center gap-1 text-[11px]" role="status" title="The level of the mix the app is sending to your output">
            <span className="text-white/60">🔊</span>
            <span className="relative h-2 w-24 overflow-hidden rounded bg-white/15">
              <span className={`absolute inset-y-0 left-0 ${outDb < -60 ? "bg-white/20" : outDb > -1 ? "bg-red-500" : "bg-emerald-400"}`} style={{ width: `${meterPos(outDb) * 100}%` }} />
            </span>
            <span className={silentFor > 1.5 ? "text-mcz-ember" : "text-white/60"}>
              {silentFor > 1.5 ? "Mix is silent — check track mute, faders and effects" : `${outDb < -60 ? "—" : `${Math.round(outDb)} dB`} · if you hear nothing, check the 🎧 output menu`}
            </span>
          </span>
        )}
        <AudioSettings daw={daw} onUseInput={useInputForArmed} />
        <label className="flex items-center gap-1 text-white/60">Key
          <select className="neon-input !w-auto !py-1" data-nomemo="true" value={session.key || ""} disabled={recording} aria-label="Project key"
                  onChange={(e) => commit((s) => setSession(s, { key: e.target.value }))}>
            <option value="">not set</option>
            {SESSION_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </label>
        <button type="button" className="re-btn !w-auto px-3" onClick={chordsInKey} disabled={!session.key}
                title="Opens ChordZ beside the DAW in this project's key, with its notes and chords. Free.">🎼 Chords in {session.key || "the key"}</button>
        <button type="button" className="re-btn !w-auto px-3" onClick={detectProjectKey} disabled={keyBusy || recording}
                title="Listens to the instrumental, tells you the key and the BPM, and sets both on the project. Free, on your device.">
          {keyBusy ? "Listening…" : "🎹 Detect key & BPM"}
        </button>
        <span className="flex items-center gap-0.5 text-white/70" title="Master volume: everything you hear and bounce. Arrows move it 1 dB; double-click the number to reset.">
          Master
          <button type="button" className="rounded bg-white/10 px-1 hover:bg-white/20" aria-label="Turn the master down" onClick={() => commit((s) => setSession(s, { master: Math.max(-60, Math.round((s.master || 0) - 1)) }))}>▼</button>
          <button type="button" className="min-w-[3.6rem] rounded bg-black/40 px-1 text-center font-mono tabular-nums" aria-label="Master volume, double-click to reset" onDoubleClick={() => commit((s) => setSession(s, { master: 0 }))}>{(session.master || 0) > 0 ? "+" : ""}{(session.master || 0).toFixed(1)} dB</button>
          <button type="button" className="rounded bg-white/10 px-1 hover:bg-white/20" aria-label="Turn the master up" onClick={() => commit((s) => setSession(s, { master: Math.min(12, Math.round((s.master || 0) + 1)) }))}>▲</button>
        </span>
        <label className="flex items-center gap-1 text-white/60">{hasTempoChanges(session) ? "BPM (bar 1)" : "BPM"}
          <input type="number" className="neon-input !w-16 !py-1" min={BPM.min} max={BPM.max} value={session.bpm} disabled={recording}
                 onChange={(e) => commit((s) => setSession(s, { bpm: e.target.value }))} />
        </label>
        <label className="flex items-center gap-1 text-white/60">Beats/bar
          <input type="number" className="neon-input !w-12 !py-1" min={1} max={12} value={session.meter} disabled={recording}
                 onChange={(e) => commit((s) => setSession(s, { meter: e.target.value }))} />
        </label>
        <TempoMapEditor session={session} playhead={playhead} disabled={recording} onCommit={commit} onFollow={followPlayer} />
      </div>

      {keyNote && <p role="status" className="rounded-xl border border-mcz-cyan/40 bg-mcz-cyan/10 px-3 py-2 text-xs text-white/85">🎹 {keyNote}</p>}

      {/* Edit tools */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <div className="flex flex-wrap overflow-hidden rounded-lg border border-white/15" role="tablist" aria-label="Window">
          {[...(workflow.windows || ["edit", "mix"]), "midi", "synth", "vst", "pitched", "video", "split"].map((w) => (
            <button key={w} type="button" role="tab" aria-selected={view === w} onClick={() => setView(w)}
                    className={`px-3 py-1.5 ${view === w ? "bg-mcz-cyan/25 text-white" : "text-white/60"}`}>{workflow.windowNames?.[w] || WINDOW_NAME[w] || w}</button>
          ))}
        </div>
        {view === "edit" && (
          <>
            <div className="flex overflow-hidden rounded-lg border border-white/15" role="radiogroup" aria-label="Edit mode">
              {EDIT_MODES.map((m) => (
                <button key={m} type="button" role="radio" aria-checked={session.editMode === m} title={MODE_LABEL[m].what}
                        onClick={() => commit((s) => setSession(s, { editMode: m }))}
                        className={`px-2.5 py-1.5 ${session.editMode === m ? "bg-white/20 text-white" : "text-white/55"}`}>{MODE_LABEL[m].label}</button>
              ))}
            </div>
            {workflow.batch && batchInfo && batchInfo.clips.length > 0 && (
              <button type="button" disabled={!!busy || recording} data-tour="daw-batch" onClick={batchNow}
                      title="Region / batch render (Reaper): every clip on an audible track becomes its own 24-bit WAV, as it sounds in the mix (effects on, fader and pan not printed), numbered in timeline order. Free; saved to this device's downloads, nothing is uploaded."
                      className="rounded-lg border border-white/15 px-2 py-1 text-white/70 disabled:opacity-40">
                💾 Render {batchInfo.clips.length} clip{batchInfo.clips.length === 1 ? "" : "s"} to files · ≈ {batchMb(batchInfo).toFixed(1)} MB · free
              </button>
            )}
            {workflow.razor && (
              <button type="button" aria-pressed={razorOn} data-tour="daw-razor"
                      title="Razor edits (Reaper): drag one rectangle across tracks and time, then cut it at its edges, take it out (leaving the gap or closing it) or make it the loop. Nothing moves until you press one of those. Free; Undo puts it back."
                      className={`rounded-lg border px-2 py-1 ${razorOn ? "border-amber-300 bg-amber-300/20 text-white" : "border-white/15 text-white/55"}`}
                      onClick={() => { setRazorOn(!razorOn); if (razorOn) setRazorRaw(null); }}>🪒 Razor {razorOn ? "on" : "off"}</button>
            )}
            <button type="button" aria-pressed={session.overlap === "top"} data-tour="daw-overlap"
                    title={`${OVERLAP_MODES[session.overlap === "top" ? "top" : "mix"]}. Where two clips on one track overlap, ${session.overlap === "top" ? "the one that starts later plays and the stretch of the one under it is dimmed and silent; its fades still blend" : "both play and add up"}. Tap to switch. Free, Undo puts it back.`}
                    className={`rounded-lg border px-2 py-1 ${session.overlap === "top" ? "border-mcz-cyan bg-mcz-cyan/20 text-white" : "border-white/15 text-white/55"}`}
                    onClick={() => commit((s) => setSession(s, { overlap: s.overlap === "top" ? "mix" : "top" }))}>
              {session.overlap === "top" ? "🗂 Top clip hides" : "🗂 Overlaps both play"}
            </button>
            <label className="flex flex-wrap items-center gap-1 text-white/60">Grid
              <button type="button" aria-pressed={session.snap !== false} title="Snap clicks on the timeline and new markers to the grid"
                      className={`rounded-lg border px-2 py-1 ${session.snap !== false ? "border-mcz-cyan bg-mcz-cyan/20 text-white" : "border-white/15 text-white/55"}`}
                      onClick={() => commit((s) => setSession(s, { snap: s.snap === false }))}>🧲 Snap {session.snap !== false ? "on" : "off"}</button>
              <button type="button" aria-pressed={lockHead} onClick={() => setLockHead(!lockHead)}
                      title="Hold the playhead to the clips you have selected: it jumps to their start, stays inside them and loops them while they play. Free."
                      className={`rounded-lg border px-2 py-1 ${lockHead ? "border-mcz-cyan bg-mcz-cyan/20 text-white" : "border-white/15 text-white/55"}`}>🔒 Playhead {lockHead ? "locked to selection" : "free"}</button>
              {lockHead && (
                <button type="button" aria-pressed={lockLoopOn} onClick={() => setLockLoop(!lockLoopOn)}
                        title={lockLoopOn ? "The selection plays round and round. Turn off to play it once and stop at its end." : "The selection plays once and stops at its end, ready to play again. Turn on to loop it."}
                        className={`rounded-lg border px-2 py-1 ${lockLoopOn ? "border-mcz-cyan bg-mcz-cyan/20 text-white" : "border-white/15 text-white/55"}`}>🔁 Loop {lockLoopOn ? "on" : "off"}</button>
              )}
              <button type="button" disabled={underHead.length === 0 || recording} onClick={() => splitAtPlayhead(multi.length ? multi : null)}
                      title={underHead.length ? "Cut every clip the playhead is inside at the playhead (B). Pause where you want the cut first. Free; Undo joins them back." : "The playhead isn't inside any clip: pause where you want to cut."}
                      className="rounded-lg border border-white/15 px-2 py-1 text-white/70 hover:text-white disabled:opacity-40">✂ Split at playhead · {underHead.length} clip{underHead.length === 1 ? "" : "s"}</button>
              <select className="neon-input !w-auto !py-1" data-nomemo="true" value={session.grid} onChange={(e) => commit((s) => setSession(s, { grid: e.target.value }))}>
                {Object.keys(GRIDS).map((g) => <option key={g} value={g}>{g === "1" ? "1 bar" : `${g} note`}</option>)}
              </select>
            </label>
            <button type="button" className="re-btn !w-auto px-2" aria-label="Undo" title={undoTitle} onClick={undo} disabled={!past.current.length}><Undo2 size={13} /></button>
            <button type="button" className="re-btn !w-auto px-2" aria-label="Redo" onClick={redo} disabled={!future.current.length}><Redo2 size={13} /></button>
            {undoSteps != null && <span className="text-[10px] text-white/50" title={undoTitle}>Undo {past.current.length}/{undoSteps}</span>}
            <span className="text-white/55">{MODE_LABEL[session.editMode].what}</span>
          </>
        )}
      </div>

      {/* The launcher goes on playing behind the other windows, so its pads can be mixed while they run; a bar says so and can stop them. */}
      {(view === "perform" || padsLive) && (
        <div className={view === "perform" ? "" : "hidden"}>
          <PerformancePanel onRunning={setPadsLive} stopRef={stopPads} launcher={!!workflow.launcher} daw={daw} session={session} bpm={bpmHere} playhead={playhead} busy={busy} clips={padClips}
                            onLauncher={(fn, meta) => commit((s) => ({ ...(meta ? addSource(s, meta) : s), launcher: fn(s.launcher || null) }))}
                            onTake={async (blob, name) => {
                              const meta = await daw.decode(await blob.arrayBuffer(), name);
                              try { await putSource(meta.id, blob); } catch { setStoreErr("That take couldn't be kept on the device. It plays now but won't be here after the tab closes."); }
                              return meta;
                            }}
                            onPlace={async (blob, name, at, trackId) => (await bring([{ name, blob }], { own: true, at, trackId }))[0] || null} />
        </div>
      )}
      {padsLive && view !== "perform" && (
        <p role="status" className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-300/40 bg-emerald-300/10 px-3 py-2 text-xs" data-tour="daw-pads-playing">
          The pads are playing.
          <button type="button" className="re-link" onClick={() => setView("perform")}>Back to it</button>
          <button type="button" className="re-link" onClick={() => stopPads.current?.()}>Stop it</button></p>
      )}

      {view === "show" ? (
        <ShowPage session={session} playhead={playhead} playing={playing} busy={busy}
                  onGo={(t, forcePlay) => { if (forcePlay) startPlay(t); else seek(t); }} onStop={stopPlay} />
      ) : view === "split" ? (
        <StemSplitPanel daw={daw} busy={busy} selectedClip={clipForEditor} onSend={sendEditedSound} />
      ) : view === "video" ? (
        <VideoPanel playhead={playhead} playing={playing} />
      ) : view === "edison" ? (
        <EdisonPanel daw={daw} busy={busy} selectedClip={clipForEditor} onReplace={replaceClipSound} onSend={sendEditedSound} />
      ) : view === "pitched" ? (
        <PitchEditorPanel daw={daw} busy={busy} selectedClip={clipForEditor} onReplace={replaceClipSound} onSend={sendEditedSound} />
      ) : view === "slicer" ? (
        <SlicerPanel daw={daw} bpm={bpmHere} busy={busy}
                     selectedClip={() => { const h = selected && findRegion(sRef.current, selected); const b = h && daw.buffer(h.region.src); return b ? { buffer: b, from: h.region.in, to: h.region.out, name: h.region.name } : null; }}
                     onSend={async (blob, name) => { await bring([{ name, blob }], { own: true }); setMsg(`${name.replace(/\.wav$/, "")} is on its own track at the playhead.`); }} />
      ) : view === "perform" ? (
        null
      ) : view === "loops" ? (
        <LoopLibrary daw={daw} bpm={bpmHere} busy={busy}
                     onSend={async (blob, name) => { await bring([{ name, blob }], { own: true }); setMsg(`${name.replace(/\.wav$/, "")} is on its own track at the playhead.`); }} />
      ) : view === "vst" ? (
        <VstRack session={session} daw={daw} busy={busy}
                 onRendered={async (trackId, wav, name, plug) => {
                   const meta = await daw.decode(wav, name);
                   let kept = false;
                   commit((s) => {
                     const withSrc = addSource(s, { id: meta.id, name, duration: meta.duration, channels: meta.channels, rate: meta.rate });
                     const out = recordInto(withSrc, trackId, { src: meta.id, at: 0, name });
                     kept = out.keptPrevious;
                     const tr = out.session.tracks.find((t) => t.id === trackId);
                     return setTrack(out.session, trackId, { vst: [...(tr?.vst || []), plug].slice(-64) });
                   });
                   try { await putSource(meta.id, daw.toWav(daw.buffer(meta.id), 24)); } catch { setStoreErr("The render is in this session but couldn't be kept on the device — bounce or save before closing the tab."); }
                   setMsg(`${name} is a new take${kept ? " — the original is the previous take in the playlist menu" : ""}.`);
                 }} />
      ) : view === "actions" ? (
        <KeyActions keymap={keymap} onKeymap={setKeymap} skin={skin} onSkin={setSkin} />
      ) : view === "synth" ? (
        <SynthEditor studio={{
          bpm: session.bpm, playhead, busy: !!busy || recording, hasAudio: lengthOf(session) > 0, name: session.name,
          position: () => daw.position(), start: (from) => startPlay(from), stop: () => stopPlay(),
          sampleRate: () => daw.sampleRate(), toWav: (buf) => daw.toWav(buf, 24),
          place: async (blob, name, at, played) => { await bring([{ name, blob }], { own: true, at, midi: played ? { notes: inSongBeats(sRef.current, at, played.notes, played.bpm), sound: registerTemp(played.patch), patch: played.patch, bpm: played.bpm } : null }); },
          editNotes: (k) => { seek(k.from); setMidiIn({ take: { name: k.name, bpm: k.bpm, notes: k.notes, soundKey: registerTemp(k.patch), soundLabel: `🎛️ ${k.patch.name || "This take's patch"} (this take)` }, n: Date.now() }); setView("midi"); },
        }} />
      ) : view === "midi" ? (
        <MidiImport daw={daw} bpm={bpmHere} busy={busy} initial={midiIn}
                    onBpm={(v) => { if (!recording) commit((s) => setSession(s, { bpm: v })); }}
                    onSend={async (blob, name, mix, midi) => {
                      const rid = midiTarget.current;
                      if (rid && midi && findRegion(sRef.current, rid)) {   // reopened from a clip: the new sound replaces that clip's sound, in place
                        midiTarget.current = null;
                        await remakeClip(rid, midi, "The clip now plays your edited notes, where it was. Undo puts the old sound back.", name.replace(/\.wav$/, ""));
                        return;
                      }
                      await bring([{ name, blob }], { own: true, mix, midi }); setMsg(`${name.replace(/\.wav$/, "")} is on its own track at the playhead${mix && (mix.gain !== 0 || mix.pan !== 0) ? `, with its gain and pan set on the track's fader and pan` : ""}.`); }} />
      ) : view === "rack" ? (
        <ChannelRack app={workflow.app} daw={daw} bpm={bpmHere} busy={busy}
                     onRack={(r) => { rackNow.current = r; setRackTick((k) => k + 1); }} liveUse={liveUse} adopt={adoptReq}
                     onLive={(pattern, swing, bars) => placeLiveClip(pattern, swing, bars)}
                     onSong={() => startPlay(0)} onStopSong={stopPlay} songPlaying={playing}
                     onSend={async (blob, name) => { await bring([{ name, blob }], { own: true }); setMsg(`${name.replace(/\.wav$/, "")} is on the Playlist at the playhead, on its own track.`); }} />
      ) : view === "song" ? (
        <Songwriter app={workflow.app} daw={daw} bpm={bpmHere} busy={busy}
                    onBpm={(v) => { if (!recording) commit((s) => setSession(s, { bpm: v })); }}
                    onSend={async (blob, name) => { await bring([{ name, blob }], { own: true }); setMsg(`${name.replace(/\.wav$/, "")} is on its own track at the playhead — open Tracks to see it.`); }} />
      ) : view === "strips" ? (
        <ChordStrips app={workflow.app} daw={daw} bpm={bpmHere} busy={busy}
                     onSend={async (blob, name) => { await bring([{ name, blob }], { own: true }); setMsg(`${name.replace(/\.wav$/, "")} is on its own track at the playhead — open Tracks to see it.`); }} />
      ) : view === "players" ? (
        <SessionPlayers app={workflow.app} daw={daw} bpm={bpmHere} busy={busy}
                        onSend={async (blob, name) => { await bring([{ name, blob }], { own: true }); setMsg(`${name.replace(/\.wav$/, "")} is on its own track at the playhead — open Tracks to see it.`); }} />
      ) : view === "drummer" ? (
        <SmartDrummer app={workflow.app} daw={daw} bpm={bpmHere} busy={busy}
                      onSend={async (blob, name) => { await bring([{ name, blob }], { own: true }); setMsg(`${name.replace(/\.wav$/, "")} is on its own track at the playhead — open Tracks to see it.`); }} />
      ) : view === "edit" ? (<>
        <div className="flex flex-wrap items-center gap-2 text-xs" data-tour="daw-select-tracks">
          <SelectAllBar all={session.tracks.map((t) => t.id)} picked={pickedLive} onChange={setPicked} disabled={recording} allLabel="Select all tracks" />
          <button type="button" className="pill" disabled={!!busy || recording} onClick={normalizeTracks}
                  title={`Raise or lower each track's fader so its loudest moment sits at ${NORMALIZE_TARGET_DB} dBFS. Free, on this device; Undo puts it back.`}>
            📏 Normalize {pickedLive.length ? `${pickedLive.length} selected` : "all"}
          </button>
          <span className="flex items-center gap-1" data-tour="daw-zoom" title="Zoom the timeline. Ctrl + scroll over it zooms at the pointer.">
              <button type="button" className="re-btn !w-auto px-2" aria-label="Zoom out" onClick={() => setZoom((z) => clampZoom(z / 1.5))}><Minus size={13} /></button>
              <input type="range" className="w-24 accent-cyan-400" min={0} max={1000} aria-label="Timeline zoom"
                     value={Math.round(1000 * Math.log(zoom / ZOOM_MIN) / Math.log(ZOOM_MAX / ZOOM_MIN))}
                     onChange={(e) => setZoom(ZOOM_MIN * Math.pow(ZOOM_MAX / ZOOM_MIN, Number(e.target.value) / 1000))} />
              <button type="button" className="re-btn !w-auto px-2" aria-label="Zoom in" onClick={() => setZoom((z) => clampZoom(z * 1.5))}><Plus size={13} /></button>
              <button type="button" className="re-btn !w-auto px-2 text-xs" aria-label="Fit the whole session on screen" title="Fit the whole session on screen"
                      onClick={() => fitZoom(true)}>Fit</button>
              <label className="flex items-center gap-0.5 text-[11px] text-white/60" title="Zoom as a percentage. 100% is the DAW's classic view; type a number to set it.">
                <input type="number" className="neon-input !w-[4.5rem] !py-0.5 text-right text-xs" aria-label="Zoom percentage" min={PCT_MIN} max={PCT_MAX} step="any"
                       key={Math.round(zoom * 1000)} defaultValue={Number(zoomPct(zoom).toPrecision(3))}
                       onBlur={(e) => { const z = zoomFromPct(e.target.value); if (z != null) setZoom(z); else e.target.value = Number(zoomPct(zoom).toPrecision(3)); }}
                       onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />%
              </label>
            </span>
          <span className="flex items-center gap-1" data-tour="daw-trackheight" role="radiogroup" aria-label="Track height">
            <span className="text-white/55">Track height</span>
            {TRACK_SIZES.map((x) => (
              <button key={x.key} type="button" role="radio" aria-checked={trackSizeKey === x.key} onClick={() => setTrackSize(x.key)}
                      className={`rounded-full border px-2 py-0.5 text-[11px] ${trackSizeKey === x.key ? "border-mcz-cyan/60 bg-mcz-cyan/15 text-mcz-cyan" : "border-white/15 text-white/55"} hover:text-white`}
                      title={x.full ? `${x.label}: every control on the track` : "Compact: name, record, solo and mute only, so more tracks fit"}>{x.label}</button>
            ))}
          </span>
          {emptyTakeCount(session) > 0 && (
            <button type="button" className="pill" disabled={recording} onClick={() => { const n = emptyTakeCount(session); commit((s) => removeEmptyTakes(s)); setMsg(`Removed ${n} empty take lane${n === 1 ? "" : "s"}. Takes with audio are untouched. Undo puts them back.`); }}
                    title="Delete take lanes that have nothing in them (overdubbing and New take leave these behind)">🧹 Remove {emptyTakeCount(session)} empty take{emptyTakeCount(session) === 1 ? "" : "s"}</button>
          )}
          {pickedLive.length > 0 && (<>
            <span className="text-white/60">{pickedLive.length} selected:</span>
            <button type="button" className="pill" onClick={() => toPicked({ mute: true }, "Muted")}>Mute</button>
            <button type="button" className="pill" onClick={() => toPicked({ mute: false }, "Unmuted")}>Unmute</button>
            <button type="button" className="pill" onClick={() => toPicked({ solo: true }, "Soloed")}>Solo</button>
            <button type="button" className="pill" onClick={() => toPicked({ solo: false }, "Unsoloed")}>Unsolo</button>
            <button type="button" className="pill !text-mcz-ember" disabled={recording} onClick={removePicked}>Remove</button>
          </>)}
        </div>
        <AutotunePanel tracks={session.tracks.filter((t) => playlistOf(t).regions.length)} measure={measureTrackAudio} toWav={daw.toWav} busy={!!busy || recording}
          onRendered={async (trackId, wav, name, cents) => {
            const meta = await daw.decode(await wav.arrayBuffer(), name);
            let kept = false;
            commit((s) => { const out = recordInto(addSource(s, { id: meta.id, name, duration: meta.duration, channels: meta.channels, rate: meta.rate }), trackId, { src: meta.id, at: 0, name }); kept = out.keptPrevious; return out.session; });
            try { await putSource(meta.id, wav); } catch { setStoreErr("The tuned take is in this session but couldn't be kept on the device — bounce or save before closing the tab."); }
            setMsg(`${name} is a new take — moved about ${cents} cents on average${kept ? "; the original is the previous take in the playlist menu" : ""}.`);
          }} />
        {workflow.modulators && (
          <ModulatorPanel tracks={session.tracks} allowed={autoAllowed} bpm={bpmHere} busy={!!busy || recording}
            onWrite={(id, param, pts, from, to) => {
              if (!pts.length) { setErr("Nothing to write for those settings."); return; }
              commit((s) => setAuto(s, id, param, writeInto(laneOf(s.tracks.find((t) => t.id === id), param), pts, from, to)));
              setMsg(`Wrote ${pts.length} points into the ${param} lane. Open Tracks and pick the ${param} lane to see or edit them; Undo puts it back.`);
            }} />
        )}
        {workflow.audioMidi && (
          <AudioToMidiPanel tracks={session.tracks.filter((t) => playlistOf(t).regions.length)} measure={measureTrackAudio} bpm={bpmHere} busy={!!busy || recording}
            onNotes={(name, notes) => { setMidiIn({ take: { name, bpm: bpmHere, notes, soundKey: "piano", soundLabel: "Piano" }, n: Date.now() }); setView("midi"); setMsg(`${notes.length} note${notes.length === 1 ? "" : "s"} found. They are in the MIDI window to fix and send to a track.`); }} />
        )}
        <div className={workflow.browser ? "grid gap-3 lg:grid-cols-[15rem_minmax(0,1fr)]" : ""}>
          {workflow.browser && <DragonBrowser tracks={session.tracks} statzOk={autoAllowed} onTones={setDragonTones}
                                              onEffect={dragonEffect} onTone={dragonTone} onLoop={(id) => dragonLoop(id, null, null)} />}
          <div className="min-w-0 space-y-3">
        {workflow.scratch && (
          <ScratchPads session={session} disabled={recording}
            onSave={(n) => { const next = savePad(sRef.current, n); if (!next) { setErr("The pads are full. Delete one to save another."); return; } commit(() => next); setMsg("Saved as a scratch pad. Open it any time; the sound is shared, so nothing was duplicated."); }}
            onOpen={(id) => { const r = openPad(sRef.current, id); if (r.session === sRef.current) return; commit(() => r.session); restartIfPlaying(); setMsg(r.kept ? "Swapped in. The arrangement you had is kept as its own pad. Undo puts it back." : "Swapped in. Undo puts it back."); }}
            onRename={(id, n) => commit((s) => renamePad(s, id, n))} onDelete={(id) => commit((s) => deletePad(s, id))} />
        )}
        {workflow.razor && razorOn && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-300/30 bg-amber-300/5 px-2 py-1.5 text-xs" data-tour="daw-razor-bar">
            {razorNow ? (
              <>
                <span className="text-white/80">{minSec(razorNow.start)} to {minSec(razorNow.end)} on {razorNow.trackIds.length} track{razorNow.trackIds.length === 1 ? "" : "s"} · {razorCount.clips} clip{razorCount.clips === 1 ? "" : "s"}{razorCount.crossing ? `, ${razorCount.crossing} cut by an edge` : ""}</span>
                <button type="button" className="re-btn !w-auto px-2" disabled={recording} onClick={() => razorDo("split")} title="Cut every clip in the area at its two edges. Nothing is removed.">✂ Cut at edges</button>
                <button type="button" className="re-btn !w-auto px-2" disabled={recording || !razorCount.clips} onClick={() => razorDo("cut")} title="Remove what is inside the area and leave the gap. Clips across an edge keep their outside part.">🗑 Take out</button>
                <button type="button" className="re-btn !w-auto px-2" disabled={recording || !razorCount.clips || !!busy} onClick={() => razorDo("ripple")} title="Remove what is inside the area on these tracks only and close the gap there. Other tracks stay where they were.">⌫ Ripple out{proLeft("ripple")}</button>
                <button type="button" className="re-btn !w-auto px-2" onClick={() => razorDo("loop")} title="Make this area the loop region.">🔁 Set as loop</button>
                <button type="button" className="re-btn !w-auto px-2" onClick={() => setRazorRaw(null)}>Clear</button>
              </>
            ) : <span className="text-white/60">Drag over the tracks to mark an area: across as many tracks as you cross, from where you press to where you let go. Snaps to the grid when Snap is on.</span>}
          </div>
        )}
        <EditWindow
          playing={playing} onPlay={() => (playing ? stopPlay() : startPlay())}
          bands={{ cap: bandCap(lim), above: bandsAbove(lim) }}
          arranger={arranger} onDropItem={workflow.browser ? dragonDrop : null} onDropFiles={workflow.browser ? dragonFiles : null} savedToneIds={savedToneIds}
          picked={pickedLive} onPick={setPicked} onMeasure={measureTrackAudio}
          session={session} daw={daw} zoom={zoom} onZoom={(f) => setZoom((z) => clampZoom(z * f))} trackSizeKey={trackSizeKey} punchArmed={punchOn && !!session.loop} selected={selected} onSelect={setSelected} onSeek={seekClick} onJump={seek} playhead={playhead}
          onCommit={onCommit} recording={recording} onMaster={(db) => commit((s) => setSession(s, { master: db }))} onCommitFx={commitFx} onAddBus={addBus} onAddStack={addStack} onRemoveBus={removeBus} onBusLevel={busLevel} onBusOrder={busOrder}
          onTrack={(id, patch) => commit((s) => setTrackGrouped(s, id, patch))}
          onArm={(id) => commit((s) => armTrack(s, id))}
          devices={devices} autoInput={inputFor().label ? `Automatic: ${inputFor().label}` : ""} onInput={(id, input) => commit((s) => setTrack(s, id, { input }))}
          keyRange={keyRange} fine={fineLimit} onTranspose={(id, v) => transposeTrack(id, v, { counted: true })} pitchLeft={proLeft("pitch", true)}
          freezeLeft={proLeft("freeze", true)} onFreeze={(id) => freezeNow(id)} onUnfreeze={unfreezeNow} onCommitTrack={commitNow} freezeMb={freezeMb}
          onAuto={(id, param, lane) => commit((s) => setAuto(s, id, param, lane))} autoAllowed={autoAllowed}
          onAddTrack={addOneTrack}
          onComp={(id, lane, a, b) => { const before = sRef.current; commit((s) => swipeComp(s, id, lane, snapIf(s, a), snapIf(s, b))); restartIfPlaying(); const t = before.tracks.find((x) => x.id === id); if (t && t.playlists.length >= MAX_PLAYLISTS && !t.playlists.some((p) => p.comp)) setErr("This track already holds the most takes it can, so there is no room for a comp lane. Delete a take first."); else setMsg("That stretch is in the comp. Swipe more, or press Undo."); }}
          onStartComp={(id, lane) => { commit((s) => startComp(s, id, lane)); restartIfPlaying(); setMsg("The comp is now a copy of that take. Swipe the better bits in from the others."); }}
          onClearComp={(id) => { commit((s) => clearComp(s, id)); restartIfPlaying(); setMsg("Comp cleared. Your takes are untouched."); }}
          razorMode={razorOn} razor={razorNow} onRazor={setRazor}
          onLoop={(a, b) => commit((s) => (a == null ? setLoop(s, null) : setLoop(s, snapIf(s, a), snapIf(s, b))))} onToggleLoop={() => commit((s) => toggleLoop(s))}
          onAddMarker={(t) => commit((s) => addMarker(s, snapIf(s, t ?? headRef.current ?? playhead)))}
          onMarker={(id, patch) => commit((s) => updateMarker(s, id, patch))}
          onRemoveMarker={(id) => commit((s) => removeMarker(s, id))}
          onInserts={setInserts}
          onOpenMix={() => setView("mix")}
          monitorTrack={monitorTrack} monitorLat={monitorLat} onMonitor={toggleMonitor} levels={levels}
          onAudioSettings={() => window.dispatchEvent(new Event("mcz-audio-settings"))}
          trackLabel={tierCap == null ? "" : `${session.tracks.length} of ${tierCap}`}
          atTrackCap={tierCap != null && session.tracks.length >= tierCap} onUpgrade={() => goToSpot("membershipz", "membershipz-plans")}
          onRemoveTrack={(id) => { if (window.confirm("Remove this track and every take on it?")) { commit((s) => removeTrack(s, id)); restartIfPlaying(); } }}
          onEditNotes={editClipNotes} onClipSound={clipSound} noteSounds={noteSounds} onCloneTrack={cloneOne} cloneWhy={cloneWhy} onSplitAt={onSplitAt} onClipPatch={onClipPatch} onNormalizeClip={normalizeClip} onTransposeClip={transposeClip} multi={multi} onMulti={setMulti} onDeleteMany={deleteMany} onMoveMany={moveMany} onNormalizeMany={normalizeMany} onTransposeMany={transposeMany} onMergeMany={mergeMany} onSplitHead={splitAtPlayhead} mergeLeft={proLeft("consolidate", true)}
          onPlaylist={(id, op) => {
            if (op.type === "switch") commit((s) => switchPlaylist(s, id, op.index));
            if (op.type === "new") commit((s) => newPlaylist(s, id));
            if (op.type === "copy") commit((s) => newPlaylist(s, id, { copy: true }));
            restartIfPlaying();
          }}
        />
            {workflow.oneWindow && mixEl}
          </div>
        </div></>
      ) : (
        mixEl
      )}

      {/* Region (spot) editor */}
      {view === "edit" && sel && (
        <div className="flex flex-wrap items-end gap-2 rounded-xl border border-white/10 bg-black/40 p-2 text-xs">
          <label className="text-white/60">Region
            <input className="neon-input !w-40 !py-1" value={sel.region.name} onChange={(e) => commit((s) => updateRegion(s, sel.region.id, { name: e.target.value }))} />
          </label>
          <label className="text-white/60" title="Spot: type the exact start">Start (s)
            <input type="number" step="0.01" className="neon-input !w-24 !py-1" value={Number(sel.region.at.toFixed(3))}
                   onChange={(e) => commit((s) => updateRegion(s, sel.region.id, { at: e.target.value }))} />
          </label>
          <label className="text-white/60">Gain (dB)
            <input type="number" step="0.5" className="neon-input !w-20 !py-1" value={sel.region.gain} onChange={(e) => commit((s) => updateRegion(s, sel.region.id, { gain: e.target.value }))} />
          </label>
          <label className="text-white/60">Fade in (s)
            <input type="number" step="0.05" min="0" className="neon-input !w-20 !py-1" value={sel.region.fadeIn} onChange={(e) => commit((s) => updateRegion(s, sel.region.id, { fadeIn: e.target.value }))} />
          </label>
          <label className="text-white/60">Fade out (s)
            <input type="number" step="0.05" min="0" className="neon-input !w-20 !py-1" value={sel.region.fadeOut} onChange={(e) => commit((s) => updateRegion(s, sel.region.id, { fadeOut: e.target.value }))} />
          </label>
          <button type="button" className="re-btn !w-auto px-2" onClick={saveTakeFile} title="Download this clip as a 24-bit WAV — the clip as recorded and trimmed, without the track's fader, effects or this region's gain and fades"><Download size={13} /> Save as file · {(takeBytes() / 1048576).toFixed(1)} MB</button>
          <button type="button" className="re-btn !w-auto px-2" onClick={saveTakeToFileZ} disabled={!!busy} title="Keep this clip in FileZ">Save to FileZ · {(takeBytes() / 1048576).toFixed(1)} MB of your storage</button>
          <button type="button" className="re-btn !w-auto px-2" onClick={split} title="Split at the playhead (B)"><Scissors size={13} /> Split</button>
          <button type="button" className="re-btn !w-auto px-2" onClick={() => commit((s) => duplicateRegion(s, sel.region.id))}><Copy size={13} /> Duplicate</button>
          <button type="button" className="re-btn !w-auto px-2" disabled={!!busy || recording || consolidateMb() == null} onClick={consolidateNow}
                  title="Consolidate (Pro Tools): merge this take's clips into ONE new clip — with their gain, fades and pitch, without effects. With a loop set it merges the clips inside the loop. Free, on this device; Undo puts the originals back.">
            ▣ Consolidate{consolidateMb() != null ? ` · ≈ ${consolidateMb().toFixed(1)} MB` : ""}{proLeft("consolidate")}
          </button>
          <button type="button" className="re-btn !w-auto px-2" onClick={healClip} title="Heal Separation (Ctrl+Shift+H): rejoin this clip with the pieces it was cut from — only where nothing would change by joining them. Free; Undo splits them again."> 🩹 Heal</button>
          <span className="flex items-center gap-1" title="Ripple delete: take out the loop (if one is set) or this clip's stretch and close the gap — everything after it moves earlier, on every track or just this one. Markers, sections and automation go with it. Undo puts it all back.">
            <button type="button" className="re-btn !w-auto px-2" disabled={!!busy || recording} onClick={rippleNow}>⌫ Ripple delete{proLeft("ripple")}</button>
            <select className="neon-input !w-auto !py-0.5" data-nomemo="true" value={rippleScope} aria-label="Ripple scope" onChange={(e) => setRippleScope(e.target.value)}>
              <option value="all">All tracks</option><option value="one">This track</option>
            </select>
          </span>
          <span className="flex flex-wrap items-center gap-1" title="Crossfade (Pro Tools): fade this clip into the one it touches — the join is opened out on both sides, as far as the recording goes, and both clips fade across it. Equal power suits two different sounds (no dip in level); Linear suits two copies of one sound. Slip or Grid mode.">
            <button type="button" className="re-btn !w-auto px-2" disabled={!!busy || recording} onClick={crossfadeClip}>⤫ Crossfade{proLeft("crossfade")}</button>
            <select className="neon-input !w-auto !py-0.5" data-nomemo="true" value={xfLen} aria-label="Crossfade length" onChange={(e) => setXfLen(Number(e.target.value))}>
              <option value={0.01}>10 ms</option><option value={0.05}>50 ms</option><option value={0.2}>200 ms</option><option value={0.5}>500 ms</option>
            </select>
            <select className="neon-input !w-auto !py-0.5" data-nomemo="true" value={xfCurve} aria-label="Crossfade curve" onChange={(e) => setXfCurve(e.target.value)}>
              <option value="power">Equal power</option><option value="linear">Linear</option>
            </select>
          </span>
          <span className="flex items-center gap-1" title="Find the hits in this clip (drums, plucks, the start of a word) and jump the playhead from one to the next (Alt+→ / Alt+←), or cut the clip on every hit. Free, on this device; Undo puts it back.">
            <button type="button" className="re-btn !w-auto px-2" onClick={() => jumpHit(-1)} aria-label="Previous hit">⇤ Hit</button>
            <button type="button" className="re-btn !w-auto px-2" onClick={() => jumpHit(1)} aria-label="Next hit">Hit ⇥</button>
            <select className="neon-input !w-auto !py-0.5" data-nomemo="true" value={hitSens} aria-label="How many hits to find" onChange={(e) => setHitSens(Number(e.target.value))}>
              <option value={0.2}>Few hits</option><option value={0.5}>Normal</option><option value={0.85}>Many hits</option>
            </select>
            <button type="button" className="re-btn !w-auto px-2" onClick={splitAtHits}>✂ Cut at hits{proLeft("cuthits")}</button>
          </span>
          <span className="flex items-center gap-1" data-tour="daw-conform" title={`Beat Detective: cut this clip at its hits and pull each one toward the nearest ${session.grid} grid line. 100% puts them on the line; 50% halfway, so some feel stays. The clip's start doesn't move. A short crossfade sits just before each hit so the attack isn't touched, and a widened gap is never filled with the next hit. Slip or Grid mode. Free, on this device; Undo puts it back.`}>
            <button type="button" className="re-btn !w-auto px-2" disabled={!!busy || recording} onClick={conformClip}>🎯 Conform to grid{proLeft("conform")}</button>
            <select className="neon-input !w-auto !py-0.5" data-nomemo="true" value={conformStrength} aria-label="Conform strength" onChange={(e) => setConformStrength(Number(e.target.value))}>
              <option value={1}>100%</option><option value={0.75}>75%</option><option value={0.5}>50%</option><option value={0.25}>25%</option>
            </select>
            <span className="text-white/50">to {session.grid}</span>
          </span>
          {sel.region.pat && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-300/30 bg-emerald-300/5 px-2 py-1.5 text-xs">
              <span className="text-emerald-200">🔗 Live pattern: {session.patterns?.[sel.region.pat.id]?.name || "pattern"}</span>
              <span className="text-white/60">follows the Channel Rack; the sound is made again when the pattern or the tempo changes. Free.</span>
              <button type="button" className="re-btn !w-auto px-2" onClick={() => editLivePattern(sel.region)}>Edit pattern</button>
              <button type="button" className="re-btn !w-auto px-2" title="Keeps the sound as it is now and cuts the link, so the clip can be edited like any recording." onClick={() => { commit((x) => unlinkRegion(x, sel.region.id)); setMsg("That clip is plain audio now: the pattern no longer changes it. Undo puts the link back."); }}>Make it audio</button>
            </div>
          )}
          <WarpEditor session={session} region={sel.region} busy={!!busy || recording} proLeft={proLeft("warp")}
                      strength={warpStrength} setStrength={setWarpStrength}
                      onApply={(m) => warpClip(sel.region.id, m)} onWarpToGrid={warpToGrid} onUnwarp={unwarpClip} />
          <label className="text-white/60" title="Spot: type where this clip starts — seconds (12.5), minutes (1:23.4) or bar|beat (3|2, 3|2|480). Press Enter.">Spot
            <input key={`${sel.region.id}-${sel.region.at}`} className="neon-input !w-28 !py-1" defaultValue={barsBeats(session, sel.region.at)} aria-label="Spot: where this clip starts"
                   onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); spotClip(e.currentTarget.value); } }}
                   onBlur={(e) => { if (e.currentTarget.value !== barsBeats(session, sel.region.at)) spotClip(e.currentTarget.value); }} />
          </label>
          <span className="flex items-center gap-1" title="Stretches this clip so its tempo matches the project's (pitch kept). Leave the box blank to detect the clip's tempo, or type it. Free, on this device; Undo puts the original back.">
            <input type="number" min={30} max={300} placeholder="clip BPM" value={clipBpm} className="neon-input !w-20 !py-0.5" aria-label="The clip's BPM (blank to detect)" onChange={(e) => setClipBpm(e.target.value)} />
            <button type="button" className="re-btn !w-auto px-2" disabled={stretching || recording || !!busy} onClick={matchClipTempo}>⏱ Match project tempo ({session.bpm})</button>
          </span>
          <span className="flex items-center gap-1" title="Moves this clip's pitch up or down and keeps its length (and timing). Made from the original recording each time. Free, on this device; Undo puts it back. A track's Key setting replaces clip edits on that track.">
            <span className="text-white/60">🎵 Pitch</span>
            <select className="neon-input !w-auto !py-0.5" data-nomemo="true" value={clipSemi} aria-label="Semitones" onChange={(e) => setClipSemi(Number(e.target.value))}>
              {Array.from({ length: keyRange * 2 + 1 }, (_, i) => i - keyRange).map((n) => <option key={n} value={n}>{n > 0 ? "+" : ""}{n} st</option>)}
            </select>
            <input type="number" min={-50} max={50} step={1} value={clipCents} className="neon-input !w-16 !py-0.5" aria-label="Cents (fine tune)" onChange={(e) => setClipCents(Math.max(-50, Math.min(50, Math.round(Number(e.target.value) || 0))))} />
            <span className="text-white/60">¢</span>
            <button type="button" className="re-btn !w-auto px-2" disabled={recording || !!busy} onClick={pitchClip}>Apply pitch · free{proLeft("pitch")}</button>
            {sel.region.semis ? <span className="text-xs text-white/60">now {sel.region.semis > 0 ? "+" : ""}{sel.region.semis}</span> : null}
          </span>
          <span className="flex items-center gap-1" title="Splits this clip wherever it is quieter than the threshold for 0.4 s or more and removes the dead air — a long take becomes clean phrases. Free; Undo puts it back.">
            <select className="neon-input !w-auto !py-0.5" data-nomemo="true" value={stripDb} aria-label="Silence threshold" onChange={(e) => setStripDb(Number(e.target.value))}>
              {[-30, -40, -50, -60].map((d) => <option key={d} value={d}>{d} dB</option>)}
            </select>
            <button type="button" className="re-btn !w-auto px-2" onClick={stripSilenceNow}>✂ Strip silence</button>
          </span>
          <span className="flex items-center gap-1" title="Lays this many more copies end to end after the clip — a bar of beat becomes a whole verse. Free; Undo takes them away.">
            <input type="number" min={1} max={64} value={repeatN} className="neon-input !w-14 !py-0.5" aria-label="Times to repeat the clip" onChange={(e) => setRepeatN(Math.max(1, Math.min(64, Number(e.target.value) || 1)))} />
            <button type="button" className="re-btn !w-auto px-2" onClick={() => commit((s) => repeatRegion(s, sel.region.id, repeatN))}>Repeat ×{repeatN}</button>
          </span>
          <button type="button" className="re-btn !w-auto px-2" aria-label="Nudge earlier" onClick={() => commit((s) => nudgeRegion(s, sel.region.id, -1))}><ChevronLeft size={13} /></button>
          <button type="button" className="re-btn !w-auto px-2" aria-label="Nudge later" onClick={() => commit((s) => nudgeRegion(s, sel.region.id, 1))}><ChevronRight size={13} /></button>
          <button type="button" className="re-btn !w-auto px-2 text-mcz-ember" onClick={del}><Trash2 size={13} /> Delete</button>
          <span className="text-white/55">Nudge moves by one grid step. Drag the edges to trim. “Save as file” is free and writes the clip as recorded and trimmed (not the mix); Bounce writes the whole mix.</span>
        </div>
      )}

      {view === "edit" && session.tracks.some((t) => t.playlists.length > 1) && (
        <p className="text-[11px] text-white/60">
          <ArrowLeftRight size={11} className="mr-1 inline" />Each track's menu switches between its takes. Only the take shown plays.
          {session.tracks.filter((t) => t.playlists.length > 1).map((t) => (
            <button key={t.id} type="button" className="ml-2 underline" onClick={() => { if (window.confirm(`Delete "${t.playlists[t.active].name}" on ${t.name}?`)) commit((s) => deletePlaylist(s, t.id)); }}>
              Delete {t.name}'s current take
            </button>
          ))}
        </p>
      )}

      {(busy || msg || err) && (
        <div className="text-xs" role="status">
          {busy && <p className="text-white/60"><Loader2 size={12} className="mr-1 inline animate-spin" />{busy}</p>}
          {msg && <p className="text-emerald-300">{msg}{isLimitMessage(msg) && <button type="button" className="re-btn ml-2 !w-auto px-2 py-0.5" onClick={() => goToSpot("membershipz", "membershipz-plans")}>🔒 See plans</button>}</p>}
          {err && <p className="text-mcz-ember">{err}{isLimitMessage(err) && <button type="button" className="re-btn ml-2 !w-auto px-2 py-0.5" onClick={() => goToSpot("membershipz", "membershipz-plans")}>🔒 See plans</button>}</p>}
        </div>
      )}

      {/* Bounce and what to do with it */}
      <div className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="neon-btn-primary !w-auto px-4" disabled={!len || !!busy || recording} onClick={bounce}><Wand2 size={14} /> Bounce the mix</button>
          <span className="text-white/55"><span className="text-emerald-300">Free</span> · a 24-bit WAV of everything you can hear, made on your device ({minSec(len, false)} plus a 2-second tail for reverb and delay).</span>
        </div>
        <SendToCoach onSend={sendToCoach} disabled={!len || !!busy || recording} reuse={bounceCurrent} savedAlready={bounceCurrent && !!upload} mb={sendMb} />
        {stemTracks.length > 1 && (
          <SitVocals tracks={stemTracks.filter((t) => !copyIds.has(t.id))} busy={!!busy || recording} undo={undo}
            measure={measureTrackAudio} onRole={(id, role) => commit((s) => setTrack(s, id, { role }))}
            apply={(moves) => commit((s) => moves.reduce((acc, m) => { const t = acc.tracks.find((x) => x.id === m.id); return t ? setTrack(acc, m.id, withMove(t, m)) : acc; }, s))} />
        )}
        {stemTracks.length > 1 && (
          <TimingPanel tracks={stemTracks.filter((t) => !copyIds.has(t.id))} measure={measureTrackAudio} busy={!!busy || recording}
            apply={(fixes) => commit((s) => fixes.reduce((acc, f) => {
              let next = f.move ? shiftTrack(acc, f.id, f.move) : acc;
              if (f.flip) next = setTrack(next, f.id, { invert: !next.tracks.find((t) => t.id === f.id)?.invert });
              return next;
            }, s))} />
        )}
        {stemTracks.length > 1 && (
          <MixCheck tracks={stemTracks.filter((t) => !copyIds.has(t.id))} measure={measureTrackAudio} busy={!!busy || recording}
            measureMix={async () => { const buf = await daw.bounce(sRef.current, { tail: 0 }); return { channels: Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c)), rate: buf.sampleRate }; }}
            apply={(ch) => commit((s) => {
              let next = s;
              if (ch.faders) next = { ...next, tracks: next.tracks.map((t) => ({ ...t, gain: shiftFader(t.gain, ch.faders) })) };
              for (const c of ch.cuts || []) {
                const eq = newInsert("eq");
                eq.bands = eq.bands.map((b, i) => (i === 1 ? { ...b, f: c.f, gain: c.gain, q: c.q } : b));
                const t = next.tracks.find((x) => x.id === c.id);
                if (t) next = setTrack(next, c.id, { inserts: [...(t.inserts || []), eq] });
              }
              // The line is drawn around the fader as it is NOW (after any headroom move), so ducking never undoes it.
              if (ch.duck) { const t = next.tracks.find((x) => x.id === ch.duck.id); if (t) next = setAuto(next, t.id, "volume", { on: true, points: duckPoints(ch.duck.env, t.gain || 0) }); }
              return next;
            })} />
        )}
        {stemTracks.length > 1 && (
          <StagePanel tracks={stemTracks.filter((t) => !copyIds.has(t.id))} measure={measureTrackAudio} apply={(moves) => commit((s) => moves.reduce((acc, m) => setTrack(acc, m.id, { gain: m.gain_db, pan: m.pan }), s))}
             busy={!!busy || recording} />
        )}
        {stemTracks.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="re-btn !w-auto px-3" disabled={!!busy || recording} onClick={sendStems} data-tour="daw-stems"
              title="Kept on this device until you remove them in Mix ConnectZ. Free: it uses this device's storage, not your FileZ space.">
              🎚️ Send {stemCap != null && stemTracks.length > stemCap ? `${stemCap} of ${stemTracks.length}` : stemTracks.length} tracks to Mix ConnectZ as stems
            </button>
            <span className="text-white/55">
              <span className="text-emerald-300">Free</span> · each track on its own, as it sounds here, becomes a fader in Mix ConnectZ to rebalance, pan and master. Nothing is uploaded.
              {stemCap != null && stemTracks.length > stemCap && <span className="text-mcz-gold"> Your plan mixes {stemCap} tracks there, so the first {stemCap} go — Premium mixes {lim?.tiers?.premium?.imagez_layers ?? 6}, StatZ unlimited.</span>}
            </span>
          </div>
        )}
        {bounced && (
          <div className="space-y-2">
            <audio src={bounced.url} controls className="w-full" />
            <KeyBadge url={bounced.url} auto />
            <div className="flex flex-wrap items-center gap-2">
              <a className="re-btn !w-auto px-3" href={bounced.url} download={fileName()}><Download size={13} /> Download WAV ({bounceMb.toFixed(1)} MB)</a>
              {!upload && (
                <button type="button" className="neon-btn-primary !w-auto px-3" disabled={!!busy} onClick={saveToFileZ}>
                  <Save size={13} /> Save to FileZ <span className="text-white/60">· uses {bounceMb.toFixed(1)} MB of your storage</span>
                </button>
              )}
              {upload && (
                <button type="button" className="re-btn !w-auto px-3" onClick={() => handOff("mixconnectz", "", { url: upload.url, title: session.name })}>
                  🎚️ Master it in Mix ConnectZ (free)
                </button>
              )}
            </div>
            {upload && (
              <>
                <p className="text-emerald-300">Saved to FileZ.</p>
                <Doors item={{ title: session.name, url: upload.url, kind: "audio", uploadId: upload.id }} noPost />
                <CoachMix url={upload.url} uploadId={upload.id} title={session.name} />
                <PostBounce url={upload.url} uploadId={upload.id} title={session.name} sizeMb={bounceMb} />
              </>
            )}
          </div>
        )}
      </div>

      {lib && <Library onPick={fromFileZ} onClose={() => setLib(false)} />}
    </div>
  );
}
