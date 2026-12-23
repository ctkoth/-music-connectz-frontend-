// Credits waiting on ME: somebody says I made (or played, wrote…) a part of their work, and nothing is true until I answer. Shown in every app that works with
// credits (the DAWs, CollabZ, BattleZ), so the answer is one tap from wherever the member is. It renders NOTHING when nothing waits and nothing when the fetch
// fails: the member did not ask for it, so an error about an interruption would be the worse interruption. Free; a credit changes no rating, royalty or price.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { ratingText, ratingTone } from "../rating.js";

export default function CreditsWaiting({ className = "" }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(0);
  const [err, setErr] = useState("");
  const load = () => api("/api/economy/partcredit/").then(setData).catch(() => setData(null));
  useEffect(() => { load(); }, []);       // eslint-disable-line react-hooks/exhaustive-deps
  const answer = async (id, accept) => {
    setErr(""); setBusy(id);
    try { await api(`/api/economy/partcredit/${id}/`, { method: "POST", body: { accept } }); await load(); }
    catch (e) { setErr(e.message || "That didn't save. Try again."); } finally { setBusy(0); }
  };
  const waiting = data?.waiting || [], accepted = data?.accepted || [];
  if (!waiting.length && !accepted.length) return null;
  const word = (c) => `${c.role_label?.replace(/ it$/, "") || "made"} "${c.part_name || "a part"}"`;
  return (
    <section className={`space-y-2 rounded-xl border border-amber-300/40 bg-amber-300/5 p-3 text-xs ${className}`} aria-label="Credits waiting for you" data-tour="credits-waiting">
      {waiting.length > 0 && (
        <>
          <p className="font-semibold text-amber-200">{waiting.length} credit{waiting.length === 1 ? "" : "s"} waiting for your answer</p>
          <p className="text-white/60">{data?.note}</p>
          <ul className="space-y-1.5">
            {waiting.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 flex-1">@{c.owner} says you {word(c)} <span className="text-white/50">· {c.app_label}</span>
                  {c.score && <span className="block text-white/75">{c.score.emoji} {c.score.label} scored it <b className={ratingTone(c.score.exact)}>{ratingText(c.score.exact)}</b>/10. Say yes and that shows on your ProfileZ.</span>}</span>
                <button type="button" className="re-btn !w-auto px-2" disabled={busy === c.id} onClick={() => answer(c.id, true)}>Yes, that's me</button>
                <button type="button" className="re-btn !w-auto px-2" disabled={busy === c.id} onClick={() => answer(c.id, false)}>No</button>
              </li>
            ))}
          </ul>
        </>
      )}
      {accepted.length > 0 && (
        <details>
          <summary className="cursor-pointer text-white/70">{accepted.length} credit{accepted.length === 1 ? "" : "s"} you confirmed</summary>
          <ul className="mt-1.5 space-y-1.5">
            {accepted.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 flex-1">You {word(c)} · @{c.owner} · {c.app_label}</span>
                <button type="button" className="re-btn !w-auto px-2" disabled={busy === c.id} onClick={() => answer(c.id, false)} title="Take your confirmation back. The owner is not told again.">Take it back</button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {err && <p className="text-mcz-ember">{err}</p>}
    </section>
  );
}
