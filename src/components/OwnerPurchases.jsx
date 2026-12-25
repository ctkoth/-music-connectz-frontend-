// Who bought what: the OWNER's chart (FunnelZ). The server (owner_purchases.py) is the lock and writes every line.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { paid } from "../tierColor.js";
import MemberChart from "./MemberChart.jsx";

const WINDOWS = [[30, "30d"], [90, "90d"], [0, "All"]];

export default function OwnerPurchases() {
  const [days, setDays] = useState(0);
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let on = true;
    setD(null); setErr("");
    api(`/api/economy/owner/purchases/?days=${days}`).then((r) => on && setD(r)).catch((e) => on && setErr(e.message || "Couldn't load the purchases."));
    return () => { on = false; };
  }, [days]);
  return (
    <section className="re-card space-y-2" data-tour="funnelz-purchases">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-base font-extrabold text-white">Who bought what</h3>
        <div className="flex gap-1">
          {WINDOWS.map(([n, label]) => <button key={n} type="button" aria-pressed={days === n} className={`pill ${days === n ? "pill-on" : ""}`} onClick={() => setDays(n)}>{label}</button>)}
        </div>
      </div>
      {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
      {!d && !err && <p role="status" className="text-sm text-white/60">Loading…</p>}
      {d && (
        <>
          <MemberChart members={d.members} count={(m) => m.count} unit={(n) => (n === 1 ? "purchase" : "purchases")}
                       empty="Nobody has bought anything in this window."
                       detail={(m) => (
                         <ul className="space-y-1 py-1">
                           {m.items.map((i, k) => (
                             <li key={k}>{new Date(i.at).toLocaleDateString()} · <span className="text-white">{i.what}</span>{i.spinaz ? ` · ${i.spinaz.toLocaleString()} 🍥` : ` · ${paid(i.cents)}`}{i.refunded ? " · refunded" : ""}</li>
                           ))}
                         </ul>
                       )} />
          {d.cut && <p className="text-xs text-mcz-gold">Only the newest purchases are shown. Pick a shorter window to see them all.</p>}
          {d.unpaid?.length > 0 && (
            <div role="alert" className="rounded-xl border border-mcz-ember/60 p-3 text-sm">
              <p className="font-semibold text-mcz-ember">Wallet money nobody paid for</p>
              <p className="text-xs text-white/75">These wallets were credited with more than their owner's card or PayPal payments. Withdrawals pay out by themselves, so look into these first. Yours can be here from testing.</p>
              <ul className="mt-1 text-xs text-white/85">{d.unpaid.map((u) => <li key={u.username}>@{u.username}: {paid(u.cents)}</li>)}</ul>
            </div>
          )}
          <p className="text-xs text-white/60">{d.note}</p>
        </>
      )}
    </section>
  );
}
