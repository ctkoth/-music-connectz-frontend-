// VideoZ's inspector: everything about the selected clip — timing, look, FX,
// picture-in-picture, title, sound and (for a photo) lip-sync. It decides
// nothing about what a value means: ranges and filters are look.js's, and the
// edit is project.js's.
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Copy, Diamond, Scissors, Trash2 } from "lucide-react";
import { ADJUST, FILTERS, MOTIONS, TEXT_MAX, TEXT_SPOTS } from "./look.js";
import { TRANSITIONS } from "./project.js";
import { FIELDS, MAX_KEYS, animAt, freezeAt, keyIndexAt, removeKeyAt, setKeyAt } from "./keys.js";
import { FADE_MAX, FREEZE_SECONDS, lengthOf, SPEEDS, STILL_SECONDS, cleanFreezeSeconds, detachProblem, endOf, freezeProblem, lenOf, trackName } from "./project.js";
import { DEFAULT_BOX, NOTE as LIP_NOTE, cleanBox, onVoices, voices } from "./lipsync.js";
import GreenScreen from "./GreenScreen.jsx";
import { CROP_MAX, longest } from "./project.js";
import { WAVE_LOOKS, onSounds, soundsFor, sounds } from "./wave.js";
import { tabsFor } from "./touch.js";
import { StatzSample } from "../components/StatzSample.jsx";

function Slider({ label, value, min, max, step = 1, unit = "", onChange }) {
  return (
    <label className="flex items-center gap-2 text-xs">
      <span className="w-24 shrink-0 text-white/60">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} className="min-w-0 flex-1 accent-mcz-cyan"
        onChange={(e) => onChange(Number(e.target.value))} />
      <span className="w-12 text-right tabular-nums text-white/70">{value}{unit}</span>
    </label>
  );
}

// On a small screen the settings are tabs and one is open; everywhere else they are one list. A section says which tab it is under.
const OpenTab = createContext(null);
function Section({ title, children, tour, tab }) {
  const open = useContext(OpenTab);
  if (open && open !== tab) return null;
  return (
    <div className="space-y-2 border-t border-white/10 pt-3" data-tour={tour}>
      <p className="text-[11px] font-semibold uppercase tracking-widest text-white/55">{title}</p>
      {children}
    </div>
  );
}

/** Drag the box onto the closed lips; drag its corner to size it. */
function MouthBox({ src, box, onChange }) {
  const ref = useRef(null);
  const b = cleanBox(box);
  const drag = (e, mode) => {
    e.preventDefault(); e.stopPropagation();
    const r = ref.current.getBoundingClientRect();
    const x0 = e.clientX, y0 = e.clientY, start = { ...b };
    const move = (ev) => {
      const dx = (ev.clientX - x0) / r.width, dy = (ev.clientY - y0) / r.height;
      onChange(cleanBox(mode === "move" ? { ...start, x: start.x + dx, y: start.y + dy } : { ...start, w: start.w + dx, h: start.h + dy }), false);
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); onChange(null, true); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  return (
    <div ref={ref} className="relative mx-auto max-w-[260px] select-none" style={{ touchAction: "none" }}>
      <img src={src} alt="The photo to lip-sync" className="block w-full rounded-lg" draggable={false} />
      <div className="absolute cursor-move rounded border-2 border-mcz-ember bg-mcz-ember/15"
        style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }}
        onPointerDown={(e) => drag(e, "move")} aria-label="Mouth box — drag onto the closed lips">
        <div className="absolute -bottom-1.5 -right-1.5 h-3 w-3 cursor-nwse-resize rounded-sm bg-mcz-ember" onPointerDown={(e) => drag(e, "size")} />
      </div>
    </div>
  );
}

/** The visualizer's look, its colours and what it moves to. */
function WaveSection({ project, clip: c, set }) {
  const [, bump] = useState(0);
  useEffect(() => onSounds(() => bump((n) => n + 1)), []);
  const from = project.clips.filter((x) => x.kind === "video" || x.kind === "audio"), read = soundsFor({ clips: [...from, c] }).map((src) => [src, sounds.get(src)]), st = read.map(([, x]) => x), bad = read.find(([, x]) => x?.state === "error");
  const quiet = st.length > 0 && st.every((x) => x?.silent);
  return (
    <Section tab="wave" title="Visualizer 🎶" tour="videoz-wave">
      <div className="flex flex-wrap gap-1">
        {Object.entries(WAVE_LOOKS).map(([k, label]) => (
          <button key={k} aria-pressed={c.wave.look === k} onClick={() => set({ wave: { ...c.wave, look: k } })} className={`rounded-full border px-2 py-0.5 text-xs ${c.wave.look === k ? "border-mcz-cyan bg-mcz-cyan/15" : "border-white/15 text-white/60"}`}>{label}</button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs text-white/60">
        <label className="flex items-center gap-1">From <input type="color" value={c.color} onChange={(e) => set({ color: e.target.value })} /></label>
        <label className="flex items-center gap-1">to <input type="color" value={c.wave.color2} onChange={(e) => set({ wave: { ...c.wave, color2: e.target.value } })} /></label>
      </div>
      <label className="flex items-center gap-2 text-xs"><span className="w-24 text-white/60">Moves to</span>
        <select data-nomemo="true" className="neon-input flex-1 py-1 text-xs" value={c.wave.source} onChange={(e) => set({ wave: { ...c.wave, source: e.target.value } })}>
          <option value="mix">Everything you hear at that moment</option>
          {from.map((x) => <option key={x.id} value={x.id}>{x.name || x.kind} · {trackName(project, x.track)}</option>)}
        </select>
      </label>
      {!from.length && <p className="text-xs text-mcz-gold">Add a song or a video with sound: it has nothing to move to yet.</p>}
      {st.some((x) => x?.state === "loading") && <p className="text-xs text-white/50" role="status">Listening to the sound…</p>}
      {quiet && <p className="text-xs text-mcz-gold">{c.wave.source === "mix" ? "Nothing on the timeline has any sound in it" : "That video has no sound in it"}, so there is nothing to move to. Add your song and it will follow that.</p>}
      {bad && <p className="text-xs text-mcz-ember">{/^The visualizer/.test(bad[1].error) ? bad[1].error : `“${from.find((x) => x.src === bad[0])?.name || "A file"}” ${bad[1].error}`}</p>}
      <p className="text-[11px] text-white/55">Free, and the export moves exactly as it does here. It follows the sound itself; it doesn&apos;t know the words or the genre.</p>
    </Section>
  );
}

/** Take the edges off a picture. */
function CropSection({ clip: c, set }) {
  const k = c.crop || { l: 0, r: 0, t: 0, b: 0 }, edge = (p, v) => { const o = { l: "r", r: "l", t: "b", b: "t" }[p]; set({ crop: { ...k, [p]: Math.min(v, CROP_MAX - k[o]) } }); };
  return (
    <Section tab="crop" title="Crop ✂️" tour="videoz-crop">
      {[["l", "Left"], ["r", "Right"], ["t", "Top"], ["b", "Bottom"]].map(([p, label]) => <Slider key={p} label={label} value={Math.round(k[p])} min={0} max={CROP_MAX} unit="%" onChange={(v) => edge(p, v)} />)}
      <p className="text-[11px] text-white/55">{c.crop ? <button className="re-link" onClick={() => set({ crop: null })}>Bring the whole picture back</button> : "Free. What is left is fitted to the frame. Handy when a green screen doesn't reach the edges."}</p>
    </Section>
  );
}

function useVoices() {
  const [, bump] = useState(0);
  useEffect(() => onVoices(() => bump((n) => n + 1)), []);
  return voices;
}

// Hold the picture at the playhead. A component of its own so its length box keeps its state and the hooks stay above the early return.
function FreezeFrame({ project, clip: c, t, onFreeze }) {
  const [secs, setSecs] = useState(String(FREEZE_SECONDS.default));
  const hold = cleanFreezeSeconds(secs);
  const why = freezeProblem(project, c.id, t, hold);
  return (
    <div className="flex flex-wrap items-center gap-1.5" data-tour="videoz-freeze">
      <button className="re-btn !w-auto px-2 py-1 text-xs disabled:opacity-40" disabled={!!why} onClick={() => onFreeze(hold)}
              title={why || `Hold the picture at the playhead for ${hold} s. Free; Undo takes it back.`}>🧊 Freeze frame</button>
      <label className="flex items-center gap-1 text-[11px] text-white/60">for
        <input className="neon-input !w-16 !py-0.5 text-xs" type="number" inputMode="decimal" min={FREEZE_SECONDS.min} max={FREEZE_SECONDS.max} step="0.5"
               value={secs} onChange={(e) => setSecs(e.target.value)} onBlur={() => setSecs(String(hold))} aria-label="Seconds to hold the frame" /> s
      </label>
      <p className="basis-full text-[11px] text-white/45">{why || `Cuts this clip at the playhead and holds that frame for ${hold} s. The sound pauses for the hold, and later clips on this track move ${hold} s later (other tracks stay put). Free; Undo puts it back.`}</p>
    </div>
  );
}

export default function Inspector({ project, clip: c, t, lipAllowed, count = null, tierName = "your tier", above = "", onChange, onLive, onSplit, onDuplicate, onDelete, onRipple, onDetach, onFreeze, onCopy, onSeek, tabbed = false }) {
  const v = useVoices();
  const [tab, setTab] = useState("");
  if (!c) {
    return <p className="text-xs text-white/60">{tabbed ? "Tap" : "Select"} a clip on the timeline to trim it, give it a look, add FX, make it picture-in-picture or put words on it.</p>;
  }
  const visual = c.kind !== "audio";
  const media = c.kind === "video" || c.kind === "audio";
  const set = (patch) => onChange(patch);
  const adj = (k, val) => set({ adj: { ...c.adj, [k]: val } });
  const look = { ...(FILTERS[c.filter]?.adj || {}), ...c.adj };
  const inside = t > c.at && t < endOf(c);
  const sounding = project.clips.filter((x) => x.kind === "video" || x.kind === "audio");
  const lipSrc = c.lip?.source === "mix" ? sounding.map((x) => x.src) : [project.clips.find((x) => x.id === c.lip?.source)?.src];
  const voiceStates = lipSrc.filter(Boolean).map((s) => v.get(s));
  const voiceErr = voiceStates.find((x) => x?.state === "error")?.error;
  const voiceLoading = voiceStates.some((x) => x?.state === "loading");

  // Keyframes: with any, the Size / place / Opacity sliders edit the key at the playhead (auto-key), and show
  // what the picture looks like at the playhead; with none they are the clip's own static values, as ever.
  const len = lenOf(c);
  const rel = Math.min(Math.max(t - c.at, 0), len);
  const keys = c.keys || [];
  const animated = keys.length > 0;
  const shown = animAt(c, rel);
  const onKey = keyIndexAt(keys, rel);
  const pip = (field, val) => (animated ? set({ keys: setKeyAt(c, rel, { [field]: val }) }) : set({ [field]: val }));
  const keyPoint = (field) => (animated ? Math.round(shown[field] * 10) / 10 : c[field]);

  const tabs = tabsFor(c.kind), open = tabbed ? (tabs.some(([k]) => k === tab) ? tab : tabs[0][0]) : null;
  const act = `re-btn !w-auto text-xs ${tabbed ? "min-h-[40px] !px-3 !py-2" : "px-2 py-1"}`;

  return (
    <OpenTab.Provider value={open}>
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 max-w-full truncate text-sm font-semibold">{c.kind === "text" ? "Title" : c.kind === "wave" ? "Visualizer" : c.name || c.kind} <span className="text-xs font-normal text-white/60">· {trackName(project, c.track)}</span></p>
        <div className="flex flex-wrap gap-1">
          <button className={act} disabled={!inside} onClick={onSplit} title="Split at the playhead (S)"><Scissors size={12} /> Split</button>
          <button className={act} onClick={onDuplicate} title="Duplicate" aria-label="Duplicate"><Copy size={12} /></button>
          <button className={act} onClick={onCopy} title="Copy (Ctrl+C) — then Ctrl+V pastes at the playhead">Copy</button>
          <button className={`${act} text-mcz-ember`} onClick={onDelete} title="Delete (Del) — leaves a gap" aria-label="Delete"><Trash2 size={12} /></button>
          {c.kind === "video" && (
            <button className={`${act} disabled:opacity-40`} onClick={onDetach} disabled={!!detachProblem(project, c.id)}
                    title={detachProblem(project, c.id) || "Split this clip's sound onto its own audio track. Free; Undo puts it back."}>🔊 Detach sound</button>
          )}
          {!tabbed && c.kind === "video" && onFreeze && <FreezeFrame project={project} clip={c} t={t} onFreeze={onFreeze} />}
          <button className={`${act} text-mcz-ember`} onClick={onRipple} title="Ripple delete (Shift+Del) — takes it out and closes the gap on this track">Ripple ✂</button>
        </div>
      </div>

      {open && (
        <div className="flex gap-1 overflow-x-auto pb-1" role="tablist" aria-label="Clip settings">
          {tabs.map(([k, label]) => (
            <button key={k} type="button" role="tab" aria-selected={open === k} onClick={() => setTab(k)}
              className={`min-h-[40px] shrink-0 rounded-full border px-3 text-xs ${open === k ? "border-mcz-cyan bg-mcz-cyan/15" : "border-white/15 text-white/70"}`}>{label}</button>
          ))}
        </div>
      )}

      <Section tab="timing" title="Timing">
        <p className="text-xs text-white/55">Starts {c.at.toFixed(2)}s · lasts {lenOf(c).toFixed(2)}s{media ? ` · from ${c.in.toFixed(2)}s to ${c.out.toFixed(2)}s of the file` : ""}</p>
        {!media && <Slider label="Length" value={Number(c.seconds.toFixed(1))} min={STILL_SECONDS.min} max={c.kind === "wave" ? Math.min(longest("wave"), Math.max(60, Math.ceil(c.seconds), Math.ceil(lengthOf(project)))) : STILL_SECONDS.max} step={0.1} unit="s" onChange={(x) => set({ seconds: x })} />}
        {media && (
          <div className="flex flex-wrap items-center gap-1 text-xs">
            <span className="w-24 text-white/60">Speed</span>
            {SPEEDS.map((s) => (
              <button key={s} onClick={() => set({ speed: s })}
                className={`rounded-full border px-2 py-0.5 ${c.speed === s ? "border-mcz-cyan bg-mcz-cyan/15" : "border-white/15 text-white/60"}`}>{s}×</button>
            ))}
          </div>
        )}
        <Slider label="Fade in" value={c.fadeIn} min={0} max={FADE_MAX} step={0.1} unit="s" onChange={(x) => set({ fadeIn: x })} />
        <Slider label="Fade out" value={c.fadeOut} min={0} max={FADE_MAX} step={0.1} unit="s" onChange={(x) => set({ fadeOut: x })} />
        <div className="flex flex-wrap items-center gap-1 text-xs">
          <span className="w-24 text-white/60">Transition in</span>
          {TRANSITIONS.map(([k, label], i) => {
            const ok = count == null || i < count;
            return (
              <button key={k} disabled={!ok} onClick={() => set({ transition: k })} title={ok ? "" : `Not on ${tierName} yet${above ? ` — ${above}` : ""}`}
                className={`rounded-full border px-2 py-0.5 ${c.transition === k ? "border-mcz-cyan bg-mcz-cyan/15" : "border-white/15 text-white/60"} ${ok ? "" : "opacity-40"}`}>{label}</button>
            );
          })}
        </div>
        <p className="text-[11px] text-white/55">A transition plays where this clip overlaps the one before it on the same track — drag it onto that clip&apos;s end.</p>
        {tabbed && c.kind === "video" && onFreeze && <FreezeFrame project={project} clip={c} t={t} onFreeze={onFreeze} />}
      </Section>

      {c.lost && <p className="rounded-lg border border-mcz-ember/50 p-2 text-xs text-mcz-ember">This clip&apos;s file isn&apos;t on this device any more, so it plays as nothing. Add the file again and put it in its place.</p>}
      {c.kind === "wave" && <WaveSection project={project} clip={c} set={set} />}

      {(c.kind === "video" || c.kind === "image") && (
        <Section tab="look" title="Look — filters and FX">
          <div className="flex flex-wrap gap-1">
            {Object.entries(FILTERS).map(([k, f], i) => {
              const ok = count == null || i < count;
              return (
                <button key={k} disabled={!ok} onClick={() => set({ filter: k, adj: {} })} title={ok ? "" : `Not on ${tierName} yet${above ? ` — ${above}` : ""}`}
                  className={`rounded-full border px-2 py-0.5 text-xs ${c.filter === k ? "border-mcz-cyan bg-mcz-cyan/15" : "border-white/15 text-white/60"} ${ok ? "" : "opacity-40"}`}>{f.label}</button>
              );
            })}
          </div>
          {Object.entries(ADJUST).map(([k, a]) => (
            <Slider key={k} label={a.label} value={look[k] || 0} min={a.min} max={a.max} unit={a.unit} onChange={(x) => adj(k, x)} />
          ))}
          {c.kind === "image" && (
            <div className="flex flex-wrap items-center gap-1 text-xs">
              <span className="w-24 text-white/60">Motion</span>
              {Object.entries(MOTIONS).map(([k, m]) => (
                <button key={k} onClick={() => set({ motion: k })}
                  className={`rounded-full border px-2 py-0.5 ${c.motion === k ? "border-mcz-cyan bg-mcz-cyan/15" : "border-white/15 text-white/60"}`}>{m.label}</button>
              ))}
            </div>
          )}
        </Section>
      )}

      {(c.kind === "video" || c.kind === "image") && <CropSection clip={c} set={set} />}

      {(c.kind === "video" || c.kind === "image") && (
        <Section tab="green" title="Green screen 🟩" tour="videoz-chroma">
          <GreenScreen key={c.id} project={project} clip={c} t={t} onChange={set} Slider={Slider} />
        </Section>
      )}

      {visual && (
        <Section tab="place" title={c.kind === "text" || c.kind === "wave" ? "Size and place" : "Picture-in-picture"}>
          <Slider label="Size" value={keyPoint("scale")} min={5} max={c.kind === "text" ? 300 : 200} unit="%" onChange={(x) => pip("scale", x)} />
          <Slider label="Left / right" value={keyPoint("x")} min={-100} max={100} unit="%" onChange={(x) => pip("x", x)} />
          <Slider label="Up / down" value={keyPoint("y")} min={-100} max={100} unit="%" onChange={(x) => pip("y", x)} />
          <Slider label="Opacity" value={keyPoint("opacity")} min={0} max={100} unit="%" onChange={(x) => pip("opacity", x)} />
          {c.kind !== "text" && c.kind !== "wave" && <p className="text-[11px] text-white/55">On an upper track, a smaller size makes a picture-in-picture over the tracks below.</p>}
        </Section>
      )}

      {visual && (
        <Section tab="place" title="Animate — keyframes" tour="videoz-keys">
          {!animated ? (
            <>
              <p className="text-xs text-white/60">Make the size, place or opacity change over time — a title that slides in, a photo that drifts, a picture that fades out. Free.</p>
              <button className="re-btn !w-auto px-3 py-1 text-xs" onClick={() => set({ keys: setKeyAt(c, rel, {}) })}>
                <Diamond size={11} /> Start animating at {rel.toFixed(1)}s
              </button>
            </>
          ) : (
            <>
              <p className="text-xs text-white/60">
                Move the playhead along this clip, then move a slider above — that sets a keyframe there. Between keyframes the change is a straight line; before the first and after the last it holds.
              </p>
              <ul className="space-y-1" aria-label="Keyframes">
                {keys.map((k, i) => (
                  <li key={`${i}-${k.t.toFixed(2)}`} className={`flex items-center gap-2 rounded-lg px-2 py-1 text-xs ${i === onKey ? "bg-mcz-cyan/20" : "bg-white/5"}`}>
                    <button className="re-link tabular-nums" onClick={() => onSeek?.(c.at + k.t)} title="Go to this keyframe">{k.t.toFixed(1)}s</button>
                    <span className="min-w-0 flex-1 truncate text-white/60">
                      {Object.entries(FIELDS).map(([f, sp]) => `${sp.label} ${Math.round(k[f])}${sp.unit}`).join(" · ")}
                    </span>
                    <button className="text-white/55 hover:text-mcz-ember" aria-label={`Delete the keyframe at ${k.t.toFixed(1)} seconds`}
                      onClick={() => set({ keys: removeKeyAt(keys, i) })}><Trash2 size={11} /></button>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-1">
                <button className="re-btn !w-auto px-3 py-1 text-xs" disabled={onKey >= 0 || keys.length >= MAX_KEYS}
                  onClick={() => set({ keys: setKeyAt(c, rel, {}) })} title={onKey >= 0 ? "There is one here already" : "Add a keyframe at the playhead holding what it looks like now"}>
                  <Diamond size={11} /> Keyframe at {rel.toFixed(1)}s
                </button>
                <button className="re-btn !w-auto px-3 py-1 text-xs" onClick={() => set(freezeAt(c, rel))}
                  title="Stop animating and keep what it looks like at the playhead">Stop animating — keep this look</button>
              </div>
              <p className="text-[11px] text-white/55">Up to {MAX_KEYS} keyframes per clip. Moving or trimming the clip keeps the animation on the same frames; Undo reverses any of it.</p>
            </>
          )}
        </Section>
      )}

      {visual && c.kind !== "wave" && (
        <Section tab="words" title={c.kind === "text" ? "Title" : "Words on it"}>
          <input className="neon-input w-full" maxLength={TEXT_MAX} value={c.text} placeholder={c.kind === "text" ? "Your title" : "A caption (optional)"}
            aria-label="Text" onChange={(e) => set({ text: e.target.value })} />
          <div className="flex flex-wrap items-center gap-1 text-xs">
            {TEXT_SPOTS.map((s) => (
              <button key={s} onClick={() => set({ textAt: s })}
                className={`rounded-full border px-2 py-0.5 ${c.textAt === s ? "border-mcz-cyan bg-mcz-cyan/15" : "border-white/15 text-white/60"}`}>{s}</button>
            ))}
            <label className="ml-2 flex items-center gap-1 text-white/60">Colour <input type="color" value={c.color} onChange={(e) => set({ color: e.target.value })} /></label>
          </div>
        </Section>
      )}

      {media && (
        <Section tab="sound" title="Sound">
          <Slider label="Volume" value={c.volume} min={0} max={200} unit="%" onChange={(x) => set({ volume: x })} />
        </Section>
      )}

      {c.kind === "image" && (
        <Section tab="lip" title="Lip-sync 👄" tour="videoz-lipsync">
          {!lipAllowed ? (
            <>
              <p className="text-xs text-white/60">Make this photo's mouth move with a voice — the video's own sound or a separate audio track.</p>
              <StatzSample what="Lip-sync" />
            </>
          ) : (
            <>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={c.lip.on} onChange={(e) => set({ lip: { ...c.lip, on: e.target.checked, box: c.lip.box || DEFAULT_BOX } })} />
                Move the mouth with a voice
              </label>
              {c.lip.on && (
                <>
                  <label className="flex items-center gap-2 text-xs">
                    <span className="w-24 text-white/60">Voice</span>
                    <select data-nomemo="true" className="neon-input flex-1 py-1 text-xs" value={c.lip.source}
                      onChange={(e) => set({ lip: { ...c.lip, source: e.target.value } })}>
                      <option value="mix">Everything you hear at that moment</option>
                      {sounding.map((x) => (
                        <option key={x.id} value={x.id}>{x.name || x.kind} — {trackName(project, x.track)}</option>
                      ))}
                    </select>
                  </label>
                  <MouthBox src={c.src} box={c.lip.box}
                    onChange={(box, done) => (done ? onLive(null, true) : onLive({ lip: { ...c.lip, box } }, false))} />
                  {!sounding.length && <p className="text-xs text-mcz-gold">Add a video with sound or an audio file — the mouth needs a voice to follow.</p>}
                  {voiceLoading && <p className="text-xs text-white/50">Reading the voice…</p>}
                  {voiceErr && <p className="text-xs text-mcz-ember">{voiceErr}</p>}
                </>
              )}
              <p className="text-[11px] text-white/60">{LIP_NOTE}</p>
              <StatzSample what="Lip-sync" />
            </>
          )}
        </Section>
      )}
    </div>
    </OpenTab.Provider>
  );
}
