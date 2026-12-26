// Lining takes up with the beat for the input in use. Measured by ticks, or set by hand when the ticks can't be heard; forgotten, the
// browser's own figure is used. A Bluetooth headset has a number of its own (micCapture.js). Free, and it stays on this device.
import { useEffect, useRef, useState } from "react";
import { keepDelay, keptDelay } from "../micCapture.js";
import { isBluetooth } from "../inputPick.js";
import { tickTest } from "../tickTest.js";

export default function TakeTiming({ label = "", says = null, disabled = false }) {
  const [open, setOpen] = useState(false);
  const [ms, setMs] = useState(null);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState("");
  const test = useRef(null);
  const bt = isBluetooth(label);
  const show = (secs) => { const v = secs === null ? null : Math.round(secs * 1000); setMs(v); setTyped(v === null ? "" : String(v)); };
  // A headset nobody has timed yet opens the panel by itself; after that it is opened and closed by hand.
  useEffect(() => { const v = keptDelay(label); show(v); setSaid(""); if (bt && v === null) setOpen(true); }, [bt]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => test.current?.stop(), []);
  const measure = async () => {
    setBusy(true); setSaid("");
    test.current = tickTest();
    const got = await test.current.done;
    if (got.stopped) return;
    test.current = null; setBusy(false); setSaid(got.said);
    if (got.secs) { keepDelay(got.label, got.secs); if (isBluetooth(got.label) === bt) show(got.secs); }
  };
  const set = (e) => {
    e.preventDefault();
    const v = Number(typed);
    if (!(v > 0 && v < 1000)) { setSaid("Type a number of milliseconds from 1 to 999."); return; }
    keepDelay(label, v / 1000); show(v / 1000); setSaid(`Set. New takes are moved ${v} ms earlier.`);
  };
  return (
    <details className="rounded border border-white/10 bg-black/20 px-2 py-1" data-tour="audio-timing" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-white/80">⏱ Line takes up with the beat · {ms !== null ? `${ms} ms` : says ? `${says} ms, your device's own guess` : "your device's own guess"}</summary>
      <div className="mt-1 space-y-1.5 text-white/70">
        <p>You hear the song a moment late, so what you play lands late too. Every new take is moved earlier by this much. {bt ? "Over Bluetooth it can be a quarter of a second, and the phone's own guess is often wrong." : ""}</p>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="re-btn !w-auto px-3 !py-1" disabled={busy || disabled} onClick={measure}>{busy ? "Listening for the ticks…" : "Measure it · free"}</button>
          <span>Take {bt ? "the headset off, turn it up and hold its two sides together" : "the headphones off and hold one earpiece against the microphone, or use the speaker"}. It plays eight ticks.</span>
        </div>
        <form className="flex flex-wrap items-center gap-2" onSubmit={set}>
          <label className="flex items-center gap-1">or set it yourself <input type="number" inputMode="numeric" min={1} max={999} className="neon-input !w-20 !py-1" value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Delay in milliseconds" /> ms</label>
          <button className="re-btn !w-auto px-2 !py-1" disabled={busy}>Set</button>
          {ms !== null && <button type="button" className="underline" onClick={() => { keepDelay(label, null); show(null); setSaid("Back to your device's own guess."); }}>Forget it</button>}
        </form>
        <p className="text-white/50">Takes still late? Raise it. Early? Lower it. Takes you already have don't move.</p>
        {said && <p role="status" className="text-white">{said}</p>}
      </div>
    </details>
  );
}
