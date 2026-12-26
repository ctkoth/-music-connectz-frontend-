// "Make it smaller", under a file somebody just attached. The work is on their device (shrinkMedia.js), free on every plan, and the original
// is one press away until they send. Ticking the box does it by itself next time, for that kind of file, on this device.
import { useEffect, useRef, useState } from "react";
import { savedLine, shrinkPlan, sizeText } from "../shrink.js";

const KEY = (kind) => `mcz_shrink_${kind}`;
const always = (kind) => { try { return localStorage.getItem(KEY(kind)) === "1"; } catch { return false; } };
const WORD = { image: "picture", audio: "track", video: "video" };

export default function ShrinkIt({ file, kind, onFile, must = false }) {
  const [state, setState] = useState(null);      // {pct} | {done: line, original} | {msg}
  const [auto, setAuto] = useState(() => always(kind));
  const stop = useRef(null);
  const mine = useRef(null);                     // the copy made here: never shrunk again
  const plan = mine.current === file ? null : shrinkPlan(file, kind);

  async function go() {
    const ctl = new AbortController();
    stop.current = ctl;
    setState({ pct: 0 });
    try {
      const { shrink } = await import("../shrinkMedia.js");
      const out = await shrink(file, kind, { signal: ctl.signal, onProgress: (p) => setState((s) => (s?.pct == null ? s : { pct: Math.round(p * 100) })) });
      mine.current = out;
      setState({ done: savedLine(file.size, out.size), original: file });
      onFile(out);
    } catch (e) { if (stop.current === ctl) setState({ msg: e.message }); }
    if (stop.current === ctl) stop.current = null;
  }
  // A different file is a new question; leaving stops the work.
  useEffect(() => {
    if (!file || mine.current === file || state?.original === file) return undefined;
    setState(null);
    if (auto && shrinkPlan(file, kind)) go();
    return undefined;
  }, [file]);     // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { const s = stop.current; stop.current = null; s?.abort(); }, []);

  if (!plan && !state) return null;
  const tick = (on) => { setAuto(on); try { localStorage.setItem(KEY(kind), on ? "1" : "0"); } catch { /* not remembered */ } };
  return (
    <div className="space-y-1.5 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm" data-shrink={kind}>
      {state?.pct != null ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <span role="status" className="text-white/85">Making it smaller… {state.pct}%</span>
            <button type="button" className="re-link py-1" onClick={() => stop.current?.abort()}>Skip</button>
          </div>
          <progress className="h-1.5 w-full accent-mcz-cyan" max={100} value={state.pct} aria-label={`Making the ${WORD[kind]} smaller`} />
        </>
      ) : state?.done ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <span role="status" className="text-emerald-300">{state.done}</span>
          {!must && <button type="button" className="re-link py-1" onClick={() => { mine.current = state.original; onFile(state.original); setState(null); }}>Use the original</button>}
        </div>
      ) : (
        <>
          <button type="button" className="re-btn !w-auto px-4" onClick={go}>Make it smaller · free</button>
          <p className="text-xs leading-relaxed text-white/65">{sizeText(file.size)} now. {plan?.says} Done on this device; the original stays yours.
            {kind === "video" && <> Uses <a className="underline" href="/licenses/mediabunny.txt" target="_blank" rel="noreferrer">Mediabunny</a>.</>}</p>
          {state?.msg && <p role="status" className="text-xs text-white/80">{state.msg}</p>}
        </>
      )}
      {!must && (
        <label className="flex items-center gap-2 text-xs text-white/65">
          <input type="checkbox" checked={auto} onChange={(e) => tick(e.target.checked)} /> Do this with every {WORD[kind]} I add here
        </label>
      )}
    </div>
  );
}
