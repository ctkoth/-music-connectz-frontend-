// "Left out of my scores": the takes a member said were not their own. They are not in the history, best score, progress, ratings or
// badges; here is the way back. The list and the sentence are the server's (`left_out`, `left_out_note` on progress); this only
// asks to put one back and says what happened. Renders nothing when there is none.
import { useState } from "react";
import { api } from "../api.js";
import { leftOutLine, notMineBody, notMineUrl } from "../notMine.js";
import PostTake from "./PostTake.jsx";

export default function LeftOutTakes({ appKey, items, note, onChanged }) {
  const [busy, setBusy] = useState(0);
  const [msg, setMsg] = useState("");
  const [posting, setPosting] = useState(0);        // the left-out take whose Post it panel is open
  if (!items?.length) return null;
  const back = async (id) => {
    setBusy(id); setMsg("");
    try { const r = await api(notMineUrl(appKey, id), { method: "POST", body: notMineBody(true) }); setMsg(r.detail || "Put back."); onChanged?.(); }
    catch (e) { setMsg(e.message || "Couldn't put it back."); }
    finally { setBusy(0); }
  };
  return (
    <details className="rounded-xl border border-white/10 bg-black/20 p-3" data-tour={`${appKey}-left-out`}>
      <summary className="cursor-pointer text-[12px] text-white/70">Left out of my scores ({items.length})</summary>
      <p className="mt-2 text-[11px] leading-relaxed text-white/55">{note}</p>
      <ul className="mt-2 space-y-1.5">
        {items.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/5 px-3 py-1.5 text-[12px]">
            <span className="min-w-0 break-words text-white/70">{leftOutLine(r)}</span>
            <button type="button" onClick={() => setPosting(posting === r.id ? 0 : r.id)}
                    className="rounded-md bg-mcz-cyan/10 px-2 py-1 text-[11px] text-mcz-cyan hover:bg-mcz-cyan/20">
              Post it as a read of their track · free
            </button>
            <button type="button" disabled={busy === r.id} onClick={() => back(r.id)}
                    className="rounded-md bg-mcz-cyan/10 px-2 py-1 text-[11px] text-mcz-cyan hover:bg-mcz-cyan/20 disabled:opacity-50">
              It's mine — count it again · free
            </button>
            {posting === r.id && <PostTake appKey={appKey} take={r} onClose={() => setPosting(0)} />}
          </li>
        ))}
      </ul>
      {msg && <p className="mt-1.5 text-[11px] text-white/60" role="status">{msg}</p>}
    </details>
  );
}
