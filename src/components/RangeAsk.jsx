// "Is this you?" — the server noticed this take's heard range is far from the member's usual one and asks, with its reason. It is a
// question and nothing else: the take counts until they answer. Yes keeps it (and stops the question); No is "Not me", the same call
// the history's Not me door makes. The sentence and the note are the server's (`range_check`), shown unreworded. Renders nothing for
// an older server that sends none.
import { useState } from "react";
import { api } from "../api.js";
import { askAnswerLine, askable, notMineBody, notMineUrl } from "../notMine.js";

export default function RangeAsk({ appKey, check, onAnswered }) {
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (!askable(check)) return null;
  const answer = async (mine) => {
    setBusy(true); setErr("");
    try { await api(notMineUrl(appKey, check.id), { method: "POST", body: notMineBody(mine) }); setDone(askAnswerLine(mine)); onAnswered?.(mine); }
    catch (e) { setErr(e.message || "That didn't work."); }
    finally { setBusy(false); }
  };
  if (done) return <p className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-[12px] text-white/70" role="status">{done}</p>;
  return (
    <section className="space-y-2 rounded-xl border border-mcz-gold/30 bg-mcz-gold/[0.05] p-3" aria-label="Is this you?" data-range-ask>
      <p className="text-[13px] font-semibold text-white/90">{check.question}</p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy} onClick={() => answer(true)} className="neon-btn !w-auto px-3 py-1.5 text-xs">
          Yes, it's me <span className="font-semibold text-emerald-300">· free</span>
        </button>
        <button type="button" disabled={busy} onClick={() => answer(false)} className="neon-btn-ghost !w-auto px-3 py-1.5 text-xs">
          No — leave it out of my scores <span className="font-semibold text-emerald-300">· free</span>
        </button>
      </div>
      <p className="text-[11px] leading-relaxed text-white/55">{check.note}</p>
      {err && <p className="text-[11px] text-mcz-ember">{err}</p>}
    </section>
  );
}
