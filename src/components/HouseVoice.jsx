import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { giveProblem, houseLine } from "../houseVoice.js";

// The owner's control for the recorded voice BookZ reads the Corey summaries in. Rendered only for the owner; the server is
// the lock, and it owns every number and refusal. The clip goes up and never comes back: nothing here can play or fetch it.
const URL = "/api/economy/bookz/voice/";

export default function HouseVoice() {
  const [d, setD] = useState(null);
  const [mine, setMine] = useState(false);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const input = useRef(null);
  useEffect(() => { api(URL).then(setD).catch((e) => setErr(e.message)); }, []);

  async function ask(opts) {
    setBusy(true); setErr("");
    try { setD(await api(URL, opts)); return true; } catch (e) { setErr(e.message); return false; } finally { setBusy(false); }
  }
  async function give() {
    const body = new FormData();
    body.append("clip", file);
    body.append("mine", "true");
    if (await ask({ method: "POST", body })) { setFile(null); setMine(false); if (input.current) input.current.value = ""; }
  }

  if (!d) return err ? <p role="alert" className="text-sm text-mcz-ember">{err}</p> : null;
  const v = d.voice;
  const why = giveProblem({ file, mine, maxMb: d.max_mb });
  return (
    <section className="re-card space-y-3" data-tour="bookz-housevoice" aria-label={`${d.who}'s own voice`}>
      <div>
        <h3 className="font-display text-lg font-extrabold text-white">🎙️ {d.who}&apos;s own voice <span className="text-[12px] font-normal text-white/60">only you see this</span></h3>
        <p className="text-sm text-white/75">{houseLine(d)}</p>
        {d.why_not && <p className="mt-1 text-sm text-mcz-ember">{d.why_not}</p>}
      </div>
      {v && (
        <div className="flex flex-wrap items-center gap-3 text-sm text-white/85">
          <label className="inline-flex min-h-[40px] items-center gap-2">
            <input type="checkbox" className="h-5 w-5 accent-mcz-pink" checked={v.on} disabled={busy}
                   onChange={(e) => ask({ method: "PATCH", body: { on: e.target.checked } })} /> BookZ may read in it</label>
          <button type="button" className="re-link min-h-[40px] text-mcz-ember" disabled={busy} onClick={() => {
            if (window.confirm(`Remove the clip and all ${d.ready} reading${d.ready === 1 ? "" : "s"} made with it? BookZ goes back to each device's own voice. This can't be undone.`)) ask({ method: "DELETE" });
          }}>Remove it and everything read in it</button>
        </div>
      )}
      <div className="space-y-2 border-t border-white/10 pt-3">
        <label className="block text-sm text-white/85">{v ? "Give a new clip (everything is read again)" : "Give your clip"}
          <input ref={input} type="file" accept="audio/*,.wav,.mp3,.m4a" className="mt-1 block w-full min-w-0 text-sm text-white/75" disabled={busy}
                 onChange={(e) => { setFile(e.target.files?.[0] || null); setErr(""); }} /></label>
        <p className="text-[12px] text-white/60">{d.min_seconds} to {d.max_seconds} seconds of plain talking, one person, no music. It is kept on the server, shown to nobody, and gone when you remove it.</p>
        <label className="flex items-start gap-2 text-sm text-white/85">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-mcz-pink" checked={mine} disabled={busy} onChange={(e) => setMine(e.target.checked)} />
          <span>This is my own voice, and BookZ may read summaries to members with it.</span></label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="neon-btn-primary !w-auto px-5" disabled={busy || !!why} onClick={give}>
            {busy ? <><Loader2 className="animate-spin" size={16} /> One moment</> : <>Use this voice <span className="text-emerald-300">Free</span></>}</button>
          {file && why && <span className="text-[12px] text-white/70">{why}</span>}
        </div>
      </div>
      {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
    </section>
  );
}
