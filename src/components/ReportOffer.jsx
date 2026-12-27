// The report offer: StatZ at a lower first payment, for a few hours, once. The numbers and the end are the server's
// (apps/economy/songoffer.py); this counts down to that one time and goes away when it comes, and the checkout refuses it after.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { HIDE_PURCHASES } from "../platform.js";
import { goToSpot } from "../goto.js";
import { clockSkew, timeLeft } from "../songReport.js";

const usd = (c) => `$${(c / 100).toFixed(c % 100 ? 2 : 0)}`;

export default function ReportOffer(props) {
  return HIDE_PURCHASES() ? null : <Offer {...props} />;
}

function Offer({ offer, onEnd, onDecline, title = "Open the full report with StatZ",
  blurb = "Every coach score for every part of your song, and the report is yours to keep." }) {
  const [now, setNow] = useState(() => Date.now());
  const [skew, setSkew] = useState(0);        // server clock minus this device's
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const left = timeLeft(offer.ends_at, now + skew);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  // Count on the server's clock, and drop an offer it says is over (ended on another device, or a plan was bought).
  useEffect(() => {
    let on = true;
    api("/api/songz/offer/").then((d) => {
      if (!on) return;
      setSkew(clockSkew(d.now, Date.now()));
      if (!d.offer) onEnd?.();
    }).catch(() => {});
    return () => { on = false; };
  }, []);     // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!left) onEnd?.(); }, [left]);     // eslint-disable-line react-hooks/exhaustive-deps
  if (!left) return null;
  const buy = async (plan) => {
    setBusy(plan); setMsg("");
    try { window.location.href = (await api("/api/economy/statz/checkout/", { method: "POST", body: { plan, offer: true } })).url; }
    catch (err) { setMsg(err.message || "Checkout didn't open. Nothing was charged."); setBusy(""); }
  };
  return (
    <section className="space-y-3 rounded-2xl border border-mcz-ember/50 bg-gradient-to-br from-mcz-ember/15 to-fuchsia-500/10 p-4" aria-label="Song report offer" data-report-offer>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="font-display text-lg font-extrabold text-white">{title}, {offer.percent_off}% off</h4>
        <p className="text-[13px] text-amber-200">Ends in <b className="tabular-nums" role="timer">{left}</b></p>
      </div>
      <p className="text-[13px] leading-relaxed text-white/75">{blurb} {offer.note}</p>
      <div className="flex flex-wrap gap-2">
        {Object.entries(offer.plans).sort(([, a], [, b]) => a.cents - b.cents).map(([plan, p]) => (
          <button key={plan} type="button" disabled={!!busy} onClick={() => buy(plan)} className="neon-btn-primary !w-auto flex-col !items-start gap-0 px-4 py-2">
            <span className="text-base font-bold">−{usd(p.cents)} 💵 first {plan}</span>
            <span className="text-[11px] font-normal opacity-85">then {usd(p.was_cents)} a {plan}</span>
          </button>
        ))}
      </div>
      {offer.founding && (
        <p className="text-[12px] text-white/75">{offer.founding.note}{" "}
          <button type="button" className="text-mcz-cyan underline" onClick={() => goToSpot("membershipz", "membershipz-founding")}>See founding seats</button>
        </p>
      )}
      {onDecline && <button type="button" className="text-[12px] text-white/60 underline" disabled={!!busy} onClick={onDecline}>No thanks, end this offer</button>}
      {msg && <p role="alert" className="text-[12px] text-mcz-ember">{msg}</p>}
    </section>
  );
}
