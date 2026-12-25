// Put money in your wallet by card. What a dollar becomes (the plan's fee off it, the plan's Energy with it) is the server's and is
// said before the card page opens. `need`: how many cents short somebody is, so the amount starts where it has to.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { usd } from "../beatStore.js";
import { HIDE_PURCHASES } from "../platform.js";
import { ENERGY, MONEY } from "../resources.js";

/** The smallest whole dollar that leaves at least `need` after the fee. */
export const enoughFor = (need, rate, min = 100) => Math.max(min, Math.ceil((need || 0) / (1 - (rate || 0)) / 100) * 100);

export default function AddMoney({ need = 0, back = "" }) {
  const [c, setC] = useState(null), [open, setOpen] = useState(false), [amt, setAmt] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open || c) return;
    api("/api/economy/checkout/config/").then((d) => { setC(d); setAmt(String(enoughFor(need || 1000, d.fee_rate, d.min_cents) / 100)); }).catch((e) => setErr(e.message));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (HIDE_PURCHASES()) return null;
  if (!open) return <button type="button" className="re-link py-1" onClick={() => setOpen(true)}>Add money to your wallet</button>;
  if (!c) return <span className="text-xs text-white/60">{err || "One moment…"}</span>;
  if (!c.stripe_enabled) return <span className="text-xs text-white/70">Card payments aren't switched on yet.</span>;
  const cents = Math.round(parseFloat(amt || "0") * 100), ok = cents >= c.min_cents && cents <= c.max_cents, fee = Math.round(cents * (c.fee_rate || 0));
  const go = async () => {
    setBusy(true); setErr("");
    try { window.location.href = (await api("/api/economy/checkout/stripe/", { method: "POST", body: { amount_cents: cents, back } })).url; } catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <div className="space-y-2 rounded-xl border border-white/15 p-3 text-xs text-white/75">
      <label className="flex items-center gap-2">$<input className="neon-input !w-24" inputMode="decimal" aria-label="How much to add, in dollars" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))} />from your card</label>
      {ok ? <p><span className="text-mcz-ember">−{usd(cents)}</span> card · <span className="text-emerald-300">+{usd(cents - fee)} {MONEY}</span> wallet · <span className="text-emerald-300">+{(cents * c.energy_per_cent).toLocaleString()} {ENERGY}</span>{fee ? <span className="text-white/60"> · {usd(fee)} platform fee on your plan</span> : ""}</p>
        : <p className="text-white/60">{usd(c.min_cents)} to {usd(c.max_cents)}.</p>}
      {ok && need > 0 && cents - fee < need && <p className="text-mcz-ember">That still leaves you {usd(need - cents + fee)} short.</p>}
      <button type="button" className="re-btn !w-auto px-4" disabled={!ok || busy} onClick={go}>{busy ? "Opening…" : "Go to the card page"}</button>
      <button type="button" className="ml-3 py-1 text-white/60 underline" onClick={() => setOpen(false)}>Close</button>
      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
    </div>
  );
}
