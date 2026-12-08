// Promote this post: the price and the gain on the control, before anything is pressed.
// Every number and sentence is the server's (apps/economy/promoz.py); this decides nothing.
import { useState } from "react";
import { Megaphone } from "lucide-react";
import { api } from "../api.js";
import { SPINAZ } from "../resources.js";
import { cleanBudget, genresFrom, statusLine } from "../promoz.js";

export default function PromoteButton({ post, onFlash }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(null);
  const [budget, setBudget] = useState("200");
  const [genres, setGenres] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const load = async () => {
    setOpen(true); setErr("");
    try { setQ(await api(`/api/economy/postz/${post.id}/promote/`)); }
    catch (e) { onFlash?.(e.message || "Couldn't check promotion."); setOpen(false); }
  };
  const n = q ? cleanBudget(budget, q.min, q.max) : null;
  const go = async () => {
    setBusy(true); setErr("");
    try {
      const r = await api(`/api/economy/postz/${post.id}/promote/`, { method: "POST", body: { budget: n, genres: genresFrom(genres) } });
      setQ(r); onFlash?.(`Promoting — −${n} ${SPINAZ} is now its budget. What is not spent comes back.`);
    } catch (e) { setErr(e.message || "Couldn't start that. Nothing was charged."); }
    finally { setBusy(false); }
  };
  const stop = async () => {
    setBusy(true); setErr("");
    try {
      const r = await api(`/api/economy/postz/${post.id}/promote/`, { method: "DELETE" });
      setQ(r); onFlash?.(`Stopped — ${r.returned} ${SPINAZ} came back.`);
    } catch (e) { setErr(e.message || "Couldn't stop it."); }
    finally { setBusy(false); }
  };
  const decline = async (id) => {
    setBusy(true); setErr("");
    try {
      const r = await api(`/api/economy/postz/${post.id}/promote/decline/`, { method: "POST", body: { payout: id } });
      setQ(r); onFlash?.(r.detail);
    } catch (e) { setErr(e.message || "Couldn't decline that."); }
    finally { setBusy(false); }
  };
  const camp = q?.campaign;
  return (
    <span className="relative">
      <button onClick={open ? () => setOpen(false) : load} aria-expanded={open}
              title="Promote this post: put a budget of 🍥 behind it, paid to members who really listen or comment"
              className="flex items-center gap-1 rounded-lg p-1.5 text-[11px] text-white/60 hover:bg-white/[0.06] hover:text-mcz-cyan">
        <Megaphone size={14} /> <span>Promote</span>
      </button>
      {open && (
        <div role="dialog" aria-label="Promote this post"
             className="fixed inset-x-3 top-20 z-40 max-h-[75vh] space-y-2 overflow-y-auto rounded-xl border border-white/10 bg-black/95 p-3 text-xs text-white/70 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:z-20 sm:mt-1 sm:max-h-none sm:w-72 sm:overflow-visible">
          {!q ? <p>Checking…</p> : camp ? (
            <>
              <p className="text-white/85">{statusLine(camp)}</p>
              <p>Ends {new Date(camp.ends_at).toLocaleDateString()}. Stopping hands back what is left.</p>
              {q.held_comments?.length > 0 && (
                <div className="space-y-1.5 border-t border-white/10 pt-2" data-testid="promo-held">
                  <p className="text-white/80">Comments waiting to be paid</p>
                  <p>{q.hold_note}</p>
                  {q.held_comments.map((h) => (
                    <div key={h.id} className="rounded-lg bg-white/[0.04] p-2">
                      <p className="text-white/50">@{h.user} · <span className="text-emerald-300">+{h.amount} {SPINAZ}</span> held</p>
                      <p className="break-words text-white/85" data-ugc="true">{h.body || "(comment removed)"}</p>
                      <button className="neon-btn !w-auto px-2 py-0.5 text-[11px]" onClick={() => decline(h.id)} disabled={busy}
                              title="Not a real comment: its 🍥 go back to your campaign. The comment stays on the post.">
                        Decline · <span className="text-emerald-300">+{h.amount} {SPINAZ}</span> back to you
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <button className="neon-btn-primary !w-auto px-3 py-1 text-xs" onClick={stop} disabled={busy}>
                Stop and take back <span className="text-emerald-300">+{camp.left} {SPINAZ}</span>
              </button>
            </>
          ) : !q.can ? <p className="text-mcz-ember">{q.why}</p> : (
            <>
              <p>{q.note}</p>
              <p>Pays <span className="text-emerald-300">+{q.pays.listen} {SPINAZ}</span> per 30-second listen and <span className="text-emerald-300">+{q.pays.comment} {SPINAZ}</span> per comment of {q.pays.comment_min_chars}+ characters, once per member. Ratings are never paid.</p>
              <label className="block">Budget ({q.min}–{q.max} {SPINAZ}, you hold {q.balance})
                <input className="neon-input mt-1" inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value)} />
              </label>
              <label className="block">Only these genres (optional, comma-separated)
                <input className="neon-input mt-1" value={genres} onChange={(e) => setGenres(e.target.value)} placeholder="drill, trap" />
              </label>
              <p>{q.gain}</p>
              {n && n > q.balance && <p className="text-mcz-ember">You are {n - q.balance} {SPINAZ} short.</p>}
              <button className="neon-btn-primary !w-auto px-3 py-1 text-xs" onClick={go} disabled={busy || !n || n > q.balance}>
                Start for <span className="text-mcz-ember">−{n || "…"} {SPINAZ}</span>
              </button>
            </>
          )}
          {err && <p className="text-mcz-ember">{err}</p>}
        </div>
      )}
    </span>
  );
}
