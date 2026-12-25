// One of your own past reads in SentenceZ: the numbers, and one tap to open what the coach said and the words it was about.
// Free: the server kept both, so nothing is scored again.
import { useState } from "react";
import { api } from "../api.js";
import { CopyBlock } from "./CopyButton.jsx";
import { RatingRow } from "./Rating.jsx";

export default function PastRead({ h, dims }) {
  const [open, setOpen] = useState(false);
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const toggle = async () => {
    setOpen(!open);
    if (open || d) return;
    setErr("");
    try { setD(await api(`/api/economy/writecoach/${h.id}/`)); } catch (e) { setErr(e.message || "That read didn't open."); }
  };
  return (
    <div>
      <button type="button" aria-expanded={open} onClick={toggle} title={open ? "Close this read" : "Open this read · free"} className="block w-full text-left">
        <RatingRow value={h.overall} exact={h.overall} label={h.title || new Date(h.created_at).toLocaleDateString()}
                   detail={`${Object.entries(h.scores).map(([k, v]) => `${dims[k]?.split(" ")[0] || k} ${v}`).join(" · ")} · ${open ? "close" : "open it"}`} />
      </button>
      {open && (
        <div className="space-y-2 rounded-b-xl border border-t-0 border-white/10 p-3 text-[13px] text-white/80">
          {err && <p role="alert" className="text-mcz-ember">{err}</p>}
          {!d && !err && <p className="text-white/60">Opening…</p>}
          {d && (
            <>
              <p className="text-[11px] text-white/55">{new Date(d.created_at).toLocaleString()}</p>
              {d.verdict && <p>{d.verdict}</p>}
              {d.strengths.length > 0 && <p><b className="text-emerald-300">Worked:</b> {d.strengths.join(" · ")}</p>}
              {d.dimensions.map((x) => <RatingRow key={x.key} value={x.score} label={x.label} detail={[x.why, x.fix].filter(Boolean).join(" ")} />)}
              <p className="re-label">The words it read</p>
              <CopyBlock text={d.text}><p className="whitespace-pre-wrap break-words">{d.text}</p></CopyBlock>
            </>
          )}
        </div>
      )}
    </div>
  );
}
