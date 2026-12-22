// The Stem Split window — Intuition's stem splitter. Takes the clip selected in the Playlist and cuts it into bass, drums, centre and other
// (stemSplit.js), then puts the stems you tick on their own tracks, all at the playhead so they line up. Free, on this device, nothing uploaded, the
// clip is never changed. It is signal processing, not AI, and says what that means for the result before and after.
import { useRef, useState } from "react";
import { MAX_SECONDS, STEMS, splitStems } from "./stemSplit.js";

const NOTES = {
  drums: "Short bursts spread across pitches: kick, snare, hats, claps. A sharp plucked or percussive sound can land here too.",
  bass: "Everything under 140 Hz. A kick's thump is in here as well as the bass line.",
  centre: "Sustained sound sitting in the middle of the stereo picture, usually the lead vocal, but also anything else placed dead centre.",
  other: "Sustained sound to the sides, plus whatever the other three did not take: guitars, keys, pads, backing parts.",
};

export default function StemSplitPanel({ daw, busy: working, selectedClip, onSend }) {
  const [clip, setClip] = useState(null);
  const [pct, setPct] = useState(null);
  const [done, setDone] = useState(null);                 // { stems: {key: AudioBuffer}, seconds, took }
  const [pick, setPick] = useState({ drums: true, bass: true, centre: true, other: true });
  const [msg, setMsg] = useState(""); const [err, setErr] = useState(""); const [sending, setSending] = useState(false);
  const run = useRef(0);

  const load = () => {
    setErr(""); setMsg(""); setDone(null);
    const c = selectedClip?.();
    if (!c) { setClip(null); setErr("Select a clip in the Tracks window first, then come back here."); return; }
    setClip(c);
  };
  const split = async () => {
    const c = clip; if (!c) return;
    const id = ++run.current; setErr(""); setMsg(""); setDone(null); setPct(0);
    const t0 = performance.now();
    try {
      const rate = c.buffer.sampleRate, a = Math.max(0, Math.round(c.from * rate)), b = Math.min(c.buffer.length, Math.round(c.to * rate));
      const chans = Array.from({ length: Math.min(2, c.buffer.numberOfChannels) }, (_, i) => c.buffer.getChannelData(i).slice(a, b));
      const { stems, seconds } = await splitStems(chans, rate, { onProgress: (p) => { if (run.current === id) setPct(p); } });
      if (run.current !== id) return;
      const out = {};
      for (const { key } of STEMS) {
        const buf = new AudioBuffer({ length: stems[key][0].length, sampleRate: rate, numberOfChannels: 2 });
        buf.copyToChannel(stems[key][0], 0); buf.copyToChannel(stems[key][1], 1); out[key] = buf;
      }
      setDone({ stems: out, seconds, took: (performance.now() - t0) / 1000 });
    } catch (e) { if (run.current === id) setErr(e.message || "Could not split that clip."); } finally { if (run.current === id) setPct(null); }
  };
  const send = async () => {
    if (!done) return;
    const keys = STEMS.filter((s) => pick[s.key]);
    if (!keys.length) { setErr("Tick at least one stem to send."); return; }
    setSending(true); setErr(""); setMsg("");
    try {
      const base = String(clip?.name || "clip").replace(/\.[a-z0-9]+$/i, "").slice(0, 40);
      for (const s of keys) await onSend(daw.toWav(done.stems[s.key], 24), `${base} — ${s.key}.wav`);
      setMsg(`${keys.length} stem${keys.length === 1 ? "" : "s"} on their own track${keys.length === 1 ? "" : "s"} at the playhead, lined up. Undo takes them off one at a time. A plan's track count can put a stem on an existing track instead; the Tracks window says where.`);
    } catch (e) { setErr(e.message || "Could not put the stems on tracks."); } finally { setSending(false); }
  };

  const secs = clip ? clip.to - clip.from : 0;
  const tooLong = secs > MAX_SECONDS;
  return (
    <section className="space-y-3 rounded-xl border border-white/10 bg-black/40 p-3" aria-label="Stem split" data-tour="daw-stemsplit">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold">Stem split</span>
        <span className="text-white/55">free · on this device · nothing uploaded · the clip is not changed</span>
      </div>
      <p className="text-[11px] text-white/65">Cuts a mixed song into four parts by <strong>where and how each sound sits</strong>, not by what it is, so it is not AI and it cannot lift a voice out from under a guitar in the same place. Expect each stem to carry some of the others. The four stems added together are exactly the original.</p>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button type="button" className="re-btn !w-auto px-3 py-2" onClick={load} disabled={pct != null}>Use the selected clip</button>
        {clip && <span className="text-white/70">{clip.name} · {Math.round(secs)} s</span>}
        {clip && <button type="button" className="re-btn !w-auto px-3 py-2" onClick={split} disabled={pct != null || !!working || tooLong}>{pct != null ? `Splitting… ${Math.round(pct * 100)}%` : "Split into four stems"}</button>}
      </div>
      {tooLong && <p className="text-xs text-mcz-ember">That is longer than {MAX_SECONDS / 60} minutes. Cut the clip shorter in Tracks and select a piece.</p>}
      {clip && !done && pct == null && <p className="text-[11px] text-white/55">A 3-minute song takes about 15 seconds on a computer and needs about half a gigabyte of memory, so a phone may struggle with long clips. The page stays usable; keep this tab open.</p>}
      {done && (
        <div className="space-y-2">
          <p className="text-[11px] text-emerald-300" role="status">Done in {done.took.toFixed(1)} s. Tick the stems to put on tracks.</p>
          <ul className="space-y-1">
            {STEMS.map((s) => (
              <li key={s.key} className="rounded border border-white/10 p-1.5 text-xs">
                <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={!!pick[s.key]} onChange={() => setPick((p) => ({ ...p, [s.key]: !p[s.key] }))} /> {s.label}</label>
                <p className="ml-6 text-[11px] text-white/60">{NOTES[s.key]}</p>
              </li>
            ))}
          </ul>
          <button type="button" className="re-btn !w-auto px-3 py-2 text-xs" onClick={send} disabled={sending || !!working}>{sending ? "Placing…" : `Put ${STEMS.filter((s) => pick[s.key]).length} on tracks at the playhead · free`}</button>
        </div>
      )}
      {msg && <p role="status" className="text-xs text-emerald-300">{msg}</p>}
      {err && <p role="alert" className="text-xs text-mcz-ember">{err}</p>}
    </section>
  );
}
