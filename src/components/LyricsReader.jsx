// The recording desk's words station: a SentenceZ note (or pasted words) in large type, to read while recording. They can be moved by hand, scroll at a steady pace, or follow the song once each line
// has been tapped in. It reads a copy and never changes the note. Free, and nothing new leaves the device.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api.js";
import { goToTab } from "../goto.js";
import { listUrl } from "../noteOrganise.js";
import { mergeNotes } from "../notes.js";
import { readDevice, readIndex } from "../noteDevice.js";
import { PACES, SIZES, cleanLyrics, lineAt, nextSung, readLines, tapIn, withText } from "../lyricsReader.js";

const LOOK = "mcz_lyrics_look";
const readLook = () => { try { return { size: 3, pace: 3, ...JSON.parse(localStorage.getItem(LOOK) || "{}") }; } catch { return { size: 3, pace: 3 }; } };
const step = (list, i, by) => Math.min(list.length - 1, Math.max(0, i + by));

/** `kept` / `onKeep`: the copy being read. `now`: the song's position in seconds where there is a song, else null. `running`: playing or
 *  recording. */
export default function LyricsReader({ kept, onKeep, now = null, running = false }) {
  const lyr = useMemo(() => cleanLyrics(kept), [kept]);
  const lines = useMemo(() => readLines(lyr?.text), [lyr?.text]);
  const [notes, setNotes] = useState(() => mergeNotes([], readIndex()));
  const [paste, setPaste] = useState("");
  const [msg, setMsg] = useState("");
  const [look, setLook] = useState(readLook);
  const timed = !!lyr?.times && now !== null;
  const [follow, setFollow] = useState(timed ? "song" : "hand");       // hand | steady | song
  const [tapping, setTapping] = useState(-2);                           // the line last tapped, -1 before the first, -2 when not tapping
  const body = useRef(null), rows = useRef([]);
  const change = (p) => setLook((l) => { const n = { ...l, ...p }; try { localStorage.setItem(LOOK, JSON.stringify(n)); } catch { /* this visit only */ } return n; });

  useEffect(() => { api(listUrl()).then((d) => setNotes(mergeNotes(d.works, readIndex()))).catch(() => { /* offline: this device's notes */ }); }, []);
  const open = useCallback(async (wid) => {
    setMsg("");
    let r = readDevice("sentencez", wid);
    try { const far = await api(`/api/economy/works/sentencez/${wid}/`); if (!r || Number(far.updated) >= Number(r.updated)) r = far; } catch { /* offline: the copy here */ }
    return r?.data ? { wid, name: r.name || "", text: String(r.data.text || "") } : null;
  }, []);
  const choose = async (wid) => {
    const n = await open(wid);
    if (!n) { setMsg("That note didn't open. Check your connection and try again."); return; }
    if (!n.text.trim()) { setMsg("That note has no words in it yet."); return; }
    setTapping(-2); setFollow("hand"); onKeep(cleanLyrics(n)); body.current?.scrollTo({ top: 0 });
  };
  // Edited in SentenceZ since? The new words come in, and lines that are still there keep their time. Never in the middle of a take.
  const first = useRef(true);
  useEffect(() => {
    if (!first.current || !lyr?.wid || running) return;
    first.current = false;
    open(lyr.wid).then((n) => { if (n?.text.trim() && (n.text !== lyr.text || n.name !== lyr.name)) onKeep(withText(lyr, n.text, n.name)); });
  }, [lyr, running, open, onKeep]);

  const at = follow === "song" && timed ? lineAt(lyr.times, now) : -1;
  const wait = tapping > -2 ? nextSung(lines, tapping) : -1;
  // The line in hand sits a third of the way down, so what comes next is always in view.
  const target = tapping > -2 ? wait : at;
  useEffect(() => {
    const b = body.current, r = rows.current[target];
    if (b && r) b.scrollTo({ top: r.offsetTop - b.clientHeight / 3, behavior: "smooth" });
  }, [target, look.size]);
  // Steady: lines a minute, only while something is playing or recording. A hand on the page moves it, and it carries on from there.
  useEffect(() => {
    if (follow !== "steady" || !running || !lines.length) return undefined;
    const b = body.current;
    let raf = 0, last = performance.now(), y = b.scrollTop;
    const per = (b.scrollHeight - b.clientHeight / 2) / lines.length;
    const go = (t) => {
      if (Math.abs(b.scrollTop - y) > 3) y = b.scrollTop;
      y += ((t - last) / 60000) * PACES[look.pace] * per; last = t; b.scrollTop = y;
      raf = requestAnimationFrame(go);
    };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, [follow, running, look.pace, look.size, lines.length]);

  const tap = () => {
    if (wait < 0) return;
    onKeep(cleanLyrics({ ...lyr, times: tapIn(lyr.times, wait, now) }));
    if (nextSung(lines, wait) < 0) { setTapping(-2); setFollow("song"); setMsg("Every line is timed. The words follow the song now."); } else setTapping(wait);
  };
  const pill = (on) => `rounded-full border px-2.5 py-1 text-[11px] ${on ? "border-mcz-cyan bg-mcz-cyan/20 text-white" : "border-white/20 text-white/70"}`;
  const small = "h-8 min-w-8 rounded-lg border border-white/20 px-1.5 text-xs text-white/80";
  return (
    <div className="flex min-h-0 flex-1 flex-col" data-tour="lyrics-reader">
      <div className="flex items-center gap-1.5 border-b border-white/10 px-2 py-1.5">
        <select className="neon-input min-w-0 flex-1 !py-1 text-xs [color-scheme:dark]" data-nomemo="true" aria-label="Which lyrics" value={lyr?.wid || ""} disabled={running}
                onChange={(e) => e.target.value && choose(e.target.value)}>
          <option value="">{lyr && !lyr.wid ? lyr.name || "Pasted words" : "Pick a SentenceZ note…"}</option>
          {lyr?.wid && !notes.some((n) => n.wid === lyr.wid) && <option value={lyr.wid}>{lyr.name || "Your note"}</option>}
          {notes.map((n) => <option key={n.wid} value={n.wid}>{n.name || "Untitled"}</option>)}
        </select>
        <button type="button" className={small} aria-label="Smaller words" onClick={() => change({ size: step(SIZES, look.size, -1) })}>A−</button>
        <button type="button" className={small} aria-label="Bigger words" onClick={() => change({ size: step(SIZES, look.size, 1) })}>A+</button>
      </div>
      <div ref={body} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3" style={{ fontSize: SIZES[look.size] || 24, lineHeight: 1.4 }} data-ugc="true" translate="no">
        {!lyr ? (
          <div className="space-y-2 text-sm text-white/80">
            <p>Read your words while you record. Pick a note above{notes.length ? "" : " once you have one"}, or paste them here. Free.</p>
            <textarea className="neon-input min-h-[7rem] w-full text-sm" value={paste} onChange={(e) => setPaste(e.target.value)} aria-label="Paste your lyrics" placeholder="Paste your lyrics" />
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="re-btn !w-auto px-3 !py-1" disabled={!paste.trim()} onClick={() => { onKeep(cleanLyrics({ name: "Pasted words", text: paste })); setPaste(""); }}>Read these</button>
              <button type="button" className="text-xs text-mcz-cyan underline" onClick={() => goToTab("sentencez")}>Write them in SentenceZ</button>
            </div>
          </div>
        ) : lines.map((l, i) => (
          <p key={i} ref={(e) => { rows.current[i] = e; }} aria-current={i === target ? "true" : undefined}
             className={`min-h-[0.7em] break-words transition-colors ${l.head ? "mt-2 text-[0.6em] font-bold uppercase tracking-wider text-mcz-cyan"
               : i === target ? "font-bold text-mcz-gold" : target >= 0 ? "text-white/60" : "text-white"}`}>{l.text}</p>
        ))}
        {lyr && <div className="h-[30dvh]" aria-hidden="true" />}
      </div>
      {msg && <p role="status" className="px-3 py-1 text-xs text-mcz-gold">{msg}</p>}
      {lyr && <div className="flex flex-wrap items-center gap-1.5 border-t border-white/10 px-2 py-1.5">
        {lyr && tapping > -2 ? (
          <>
            <button type="button" className="neon-btn-primary !w-auto flex-1 !py-3 text-sm" disabled={!running} onClick={tap}>{running ? "Tap as the gold line starts" : "Press Play, then tap each line"}</button>
            <button type="button" className={pill(false)} onClick={() => { setTapping(-2); if (lyr.times) setFollow("song"); }}>Done</button>
          </>
        ) : lyr && (
          <>
            <button type="button" className={pill(follow === "hand")} aria-pressed={follow === "hand"} onClick={() => setFollow("hand")}>By hand</button>
            <button type="button" className={pill(follow === "steady")} aria-pressed={follow === "steady"} onClick={() => setFollow("steady")}>Scroll</button>
            {follow === "steady" && <span className="flex items-center gap-1">
              <button type="button" className={small} aria-label="Slower" onClick={() => change({ pace: step(PACES, look.pace, -1) })}>−</button>
              <button type="button" className={small} aria-label="Faster" onClick={() => change({ pace: step(PACES, look.pace, 1) })}>+</button></span>}
            {now !== null && timed && <button type="button" className={pill(follow === "song")} aria-pressed={follow === "song"} onClick={() => setFollow("song")}>With the song</button>}
            {now !== null && <button type="button" className={pill(false)} title="Play the song and tap once as each line starts. After that the words follow the song on every take." onClick={() => { setMsg(""); setTapping(-1); setFollow("hand"); }}>{timed ? "Time again" : "Time to the song"}</button>}
          </>
        )}
      </div>}
    </div>);
}
