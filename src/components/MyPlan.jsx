// The plan I'm on: when it renews, change the card, cancel, or get the money back. The rules and every date are the server's
// (planz.py); myPlan.js words them. Each way out says what it does before it is pressed.
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { planLine, planTitle, waysOut } from "../myPlan.js";

export default function MyPlan({ plan, onChange }) {
  const [busy, setBusy] = useState("");
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState("");
  const [msg, setMsg] = useState("");
  if (!plan || (plan.how === "free" && !msg)) return null;

  async function go(action) {
    setBusy(action); setMsg("");
    try {
      if (action === "refund") {
        const r = await api("/api/economy/membership/refund/", { method: "POST" });
        setMsg(r.note);
      } else {
        const r = await api("/api/economy/membership/plan/", { method: "POST", body: { action } });
        if (r.url) { window.location.href = r.url; return; }
        if (action === "keep") setMsg("Kept. It renews as before.");
      }
      setOpen(false); setSure("");
      window.dispatchEvent(new Event("mcz-stats-refresh"));
      await onChange?.();
    } catch (e) { setMsg(e.message || "That didn't go through. Nothing changed."); }
    setBusy("");
  }

  const ways = waysOut(plan);
  return (
    <section className="re-card space-y-3" data-tour="membershipz-my-plan" aria-label="Your plan">
      <div>
        <p className="text-xs font-semibold text-white/60">Your plan</p>
        <p className="font-display text-lg font-bold text-white">{planTitle(plan)}</p>
        <p className={`text-sm ${plan.past_due ? "text-mcz-ember" : "text-white/75"}`}>{planLine(plan)}</p>
      </div>
      {(plan.can_card || plan.can_keep || ways.length > 0) && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          {plan.can_keep && (
            <button type="button" className="re-btn !w-auto px-4" disabled={!!busy} onClick={() => go("keep")}>
              {busy === "keep" ? "One moment…" : "Keep my plan"}
            </button>
          )}
          {plan.can_card && (
            <button type="button" className="re-link py-2" disabled={!!busy} onClick={() => go("card")}>
              {busy === "card" ? "Opening…" : "Change my card or see receipts"}
            </button>
          )}
          {ways.length > 0 && (
            <button type="button" className="re-link py-2" aria-expanded={open} onClick={() => { setOpen(!open); setSure(""); }}>Cancel</button>
          )}
        </div>
      )}
      {open && (
        <ul className="space-y-3 border-t border-white/10 pt-3">
          {ways.map((w) => (
            <li key={w.key} className="space-y-1.5">
              <p className="text-sm text-white/80">{w.says}</p>
              {sure !== w.key ? (
                <button type="button" className="re-btn !w-auto px-4" disabled={!!busy} onClick={() => setSure(w.key)}>{w.label}</button>
              ) : (
                <div className="flex flex-wrap items-center gap-4">
                  <button type="button" className="re-btn !w-auto px-4" disabled={!!busy} onClick={() => go(w.key)}>
                    {busy === w.key ? <Loader2 size={14} className="animate-spin" /> : w.key === "refund" ? "Yes, refund me" : "Yes, cancel it"}
                  </button>
                  <button type="button" className="re-link py-2 text-sm" disabled={!!busy} onClick={() => setSure("")}>Go back</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {msg && <p role="status" className="text-sm text-white/85">{msg}</p>}
    </section>
  );
}
