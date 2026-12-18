// The Show page — Studio Dragon's live-set view (Studio One's Show Page). The song's sections (or markers) become big cues you jump between with one tap,
// while the current one is named large and the time to the next is counted down. It only moves the playhead and starts / stops the transport that the
// other windows use; it changes nothing in the session. Free, on the device. show.js is the logic (tested).
import { useMemo } from "react";
import { ChevronLeft, ChevronRight, Play, Square } from "lucide-react";
import { NO_CUES, clock, cuesOf, currentIndex, stepTo, untilNext } from "./show.js";

export default function ShowPage({ session, playhead, playing, busy, onGo, onStop }) {
  const cues = useMemo(() => cuesOf(session), [session]);
  const i = currentIndex(cues, playhead);
  const left = untilNext(cues, playhead);
  const cur = i >= 0 ? cues[i] : null;
  const jump = (dir) => { const t = stepTo(cues, playhead, dir); if (t != null) onGo(t); };
  return (
    <section className="space-y-3 rounded-xl border border-white/10 bg-black/40 p-3" aria-label="Show page" data-tour="daw-show">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold">Show page</span>
        <span className="text-white/55">free · only moves the playhead · nothing in the song changes</span>
      </div>
      {!cues.length ? (
        <p className="text-xs text-white/65">{NO_CUES}</p>
      ) : (
        <>
          <div className="rounded-2xl border border-white/10 bg-black/50 p-4 text-center" aria-live="polite">
            <p className="text-[11px] uppercase tracking-wide text-white/50">{playing ? "Now playing" : "Parked at"}</p>
            <p className="break-words text-3xl font-bold" style={cur?.color ? { color: cur.color } : undefined}>{cur ? cur.name : "Before the first cue"}</p>
            <p className="mt-1 text-sm text-white/65">{left == null ? (cur ? "Last cue — nothing after it" : "") : `Next: ${cues[i + 1].name} in ${clock(left)}`}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="re-btn !w-auto px-4 py-3" onClick={() => jump(-1)} aria-label="Previous cue"><ChevronLeft size={18} /> Back</button>
            {playing
              ? <button type="button" className="neon-btn !w-auto px-5 py-3" onClick={onStop}><Square size={16} /> Stop</button>
              : <button type="button" className="neon-btn !w-auto px-5 py-3" disabled={!!busy} onClick={() => onGo(playhead, true)}><Play size={16} /> Play</button>}
            <button type="button" className="re-btn !w-auto px-4 py-3" onClick={() => jump(1)} aria-label="Next cue">Next <ChevronRight size={18} /></button>
          </div>
          <ol className="grid gap-1.5 sm:grid-cols-2" aria-label="Cues">
            {cues.map((c, k) => (
              <li key={c.id}>
                <button type="button" onClick={() => onGo(c.at)} aria-current={k === i ? "true" : undefined}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-3 text-left text-sm ${k === i ? "border-mcz-cyan bg-mcz-cyan/20 text-white" : "border-white/10 text-white/75"}`}>
                  <span className="min-w-0 break-words">{k + 1}. {c.name}</span>
                  <span className="shrink-0 text-xs text-white/50">{clock(c.at)}</span>
                </button>
              </li>
            ))}
          </ol>
          <p className="text-xs text-white/55">A tap jumps to the start of a cue and keeps playing if the song is playing. Cues are the song sections you named in Arrange{cues[0].kind === "marker" ? " — you have none, so your markers stand in" : ""}.</p>
        </>
      )}
    </section>
  );
}
