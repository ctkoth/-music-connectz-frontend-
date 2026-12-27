import { HIDE_PURCHASES } from "../platform.js";
import { useEffect, useState } from "react";
import { Crown, Loader2 } from "lucide-react";
import { api } from "../api.js";
import { goToSpot } from "../goto.js";
import { SPINAZ } from "../resources.js";
import { confirmText, costText, currentLine, gainText, groupPlans, replacesLine, shortLine } from "../spinazPlans.js";

// Pay for a membership with SpinaZ. It decides nothing: every price, period, discount, seat count and refusal is the
// server's (GET/POST membership/spinaz/). The cost is on the button, in ember, and what it buys beside it in green,
// BEFORE the press; a plan that can't be bought says why on the row instead of sitting dead.
// A failed fetch (an older server) renders nothing: the member didn't ask for this panel, and the card plans above it work.
export default function SpinazPlans({ onBought }) {
  const [d, setD] = useState(null);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const load = () => api("/api/economy/membership/spinaz/").then(setD).catch(() => setD(null));
  useEffect(() => { load(); }, []);
  if (!d || !Array.isArray(d.items)) return null;

  async function buy(item) {
    if (!window.confirm(confirmText(item))) return;
    setBusy(item.key); setMsg("");
    try {
      const r = await api("/api/economy/membership/spinaz/", { method: "POST", body: { item: item.key } });
      setD(r);
      setMsg(`Done: ${gainText(item) || item.label}. ${costText(item)}.`);
      window.dispatchEvent(new Event("mcz-stats-refresh"));
      onBought?.();
    } catch (e) {
      // The server's own sentence, unreworded; a refused purchase took nothing and says so.
      setMsg(e.message || "That didn't go through. Nothing was taken.");
      load();
    }
    setBusy("");
  }

  const here = currentLine(d);
  const groups = groupPlans(d.items);
  return (
    <div className="re-card space-y-3" data-tour="membershipz-spinaz">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="re-label flex items-center gap-2"><Crown size={14} className="text-mcz-ember" /> Pay with {SPINAZ}</span>
        <span className="text-xs text-white/70">You have <b className="text-white">{Number(d.balance || 0).toLocaleString()} {SPINAZ}</b>{HIDE_PURCHASES() ? "" : ` · ${d.rate?.per_dollar} ${SPINAZ} = $1`}</span>
      </div>
      <p className="text-[11px] leading-relaxed text-white/60">{HIDE_PURCHASES() ? "Pay with 🍥 you earned. It buys a fixed period, never renews by itself, and isn't refunded." : d.note}</p>
      {here && <p className="text-xs text-emerald-300">{here}</p>}
      {d.seats && d.seats.remaining > 0 && !d.current?.founding && (
        <p className="text-[11px] text-mcz-ember">The Founding 50 discount works here: {d.seats.remaining} of {d.seats.limit} seats left.</p>
      )}
      {msg && <p className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white/85" role="status">{msg}</p>}
      {groups.map((g) => (
        <div key={g.key} className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">{g.title}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {g.rows.map((i) => {
              const off = !i.can_buy;
              const note = i.why_not || shortLine(i);
              return (
                <div key={i.key} className="min-w-0 rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-sm">
                  <p className="font-semibold text-white">{i.label}{i.discount_pct ? <span className="ml-1.5 text-[10px] font-bold text-mcz-ember">{i.discount_pct}% off</span> : null}</p>
                  <p className="text-[11px] text-emerald-300">{gainText(i) ? `+ ${gainText(i)}` : ""}</p>
                  {replacesLine(i) && <p className="text-[11px] text-white/60">{replacesLine(i)}</p>}
                  <button className="re-btn mt-1.5 !w-full justify-between" disabled={off || !!busy} onClick={() => buy(i)}>
                    <span>{busy === i.key ? <Loader2 size={14} className="animate-spin" /> : "Buy"}</span>
                    <span className="font-bold text-mcz-ember">{costText(i)}</span>
                  </button>
                  {note && <p className="mt-1 text-[11px] text-white/60">{note}</p>}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      {d.items.some((i) => i.short > 0) && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/65">
          <span>{d.earn_note}</span>
          <button className="text-mcz-cyan underline" onClick={() => goToSpot("profilez", "referral-code")}>Invite someone</button>
          <button className="text-mcz-cyan underline" onClick={() => goToSpot("soundcloudengagementz", "")}>Listen and comment</button>
        </p>
      )}
    </div>
  );
}
