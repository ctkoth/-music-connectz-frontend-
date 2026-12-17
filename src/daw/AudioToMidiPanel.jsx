// Audio to MIDI (Intuition): a track that plays one note at a time becomes notes in the MIDI window's piano roll.
// Free and on the device — nothing is uploaded and nothing is charged. The track and its audio are not changed.
import { useState } from "react";
import { audioToNotes } from "./audioToMidi.js";

export default function AudioToMidiPanel({ tracks, measure, bpm, onNotes, busy }) {
  const [open, setOpen] = useState(false);
  const [trackId, setTrackId] = useState("");
  const [working, setWorking] = useState(false);
  const [err, setErr] = useState("");
  const tr = tracks.find((t) => t.id === trackId) || tracks[0];
  const run = async () => {
    if (!tr) return;
    setErr(""); setWorking(true);
    try {
      const { channels, rate } = await measure(tr);
      await new Promise((r) => setTimeout(r, 0));
      const { notes, voicedShare } = audioToNotes(channels, rate, { bpm });
      if (!notes.length) { setErr(voicedShare < 0.05 ? `No pitched sound found on ${tr.name} — this needs a voice or one instrument playing a line.` : `Pitch was heard on ${tr.name}, but no steady note held long enough. Chords and drums can't be read as notes.`); return; }
      onNotes(`${tr.name} (as notes)`, notes);
    } catch (e) { setErr(e.message || "Couldn't read that track."); } finally { setWorking(false); }
  };
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs" data-tour="daw-audio-midi">
      <button type="button" className="font-semibold text-white" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        🎼 Audio to MIDI {open ? "▴" : "▾"} <span className="font-normal text-white/55">— a melody played or sung, as notes · free</span>
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          <p className="text-white/60">Reads <b>one line</b> of melody: pitches round to the nearest semitone, timing is as it was played (quantize it in the piano roll), and every note gets the same loudness because loudness isn't read. Chords and drums can't be turned into notes. Free, on this device; the track stays as it is.</p>
          {!tracks.length ? <p className="text-white/55">Add a recording to a track first.</p> : (
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1 text-white/70">Track
                <select className="neon-input !w-auto !py-1" data-nomemo="true" value={tr?.id || ""} onChange={(e) => setTrackId(e.target.value)}>
                  {tracks.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select></label>
              <button type="button" className="re-btn !w-auto px-3" disabled={working || busy} onClick={run}>{working ? "Listening…" : "Turn into notes · free"}</button>
            </div>
          )}
          {err && <p className="text-mcz-ember" role="alert">{err}</p>}
        </div>
      )}
    </div>
  );
}
