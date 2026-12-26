// Premium to StatZ for the price difference, with 15% off it for 90 minutes, once, and 30% for 30 seconds to somebody who says no. Every price and the one end time are the server's
// (planupgrade.py): being on the screen starts the clock, the checkout refuses a price that has ended, and this shows the one that holds.
import { useEffect, useRef, useState } from "react";
import { Crown } from "lucide-react";
import { api } from "../api.js";
import { upgradeChoices, usd } from "../myPlan.js";
import { clockSkew, timeLeft } from "../songReport.js";

const PATH = "/api/economy/membership/upgrade/";

export default function UpgradeOffer({ offer, onOffer, refundDays = 10 }) {
  const box = useRef(null);
  const [now, setNow] = useState(() => Date.now());
  const [skew, setSkew] = useState(0);        // server clock minus this device's
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const take = (o) => { if (o?.now) setSkew(clockSkew(o.now, Date.now())); onOffer(o); };
  // The 90 minutes start when this is really on the screen, never because the page loaded above or below it.
  useEffect(() => {
    if (offer.ends_at || !box.current) return undefined;
    const seen = new IntersectionObserver((e) => {
      if (!e.some((x) => x.isIntersecting) || document.hidden) return;
      seen.disconnect();
      api(PATH, { method: "POST", body: { seen: true } }).then((r) => take(r.offer)).catch(() => {});
    }, { threshold: 0.6 });
    seen.observe(box.current);
    return () => seen.disconnect();
  }, []);     // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (offer.now) setSkew(clockSkew(offer.now, Date.now())); }, [offer.now]);
  useEffect(() => {
    if (!offer.ends_at) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [offer.ends_at]);
  const left = offer.ends_at ? timeLeft(offer.ends_at, now + skew) : "";
  // The clock ran out: ask for the price that holds now, and again until the server's own clock has got there too.
  useEffect(() => {
    if (!offer.ends_at || left) return undefined;
    const ask = () => api(PATH).then((r) => take(r.offer)).catch(() => {});
    ask();
    const t = setInterval(ask, 1500);
    return () => clearInterval(t);
  }, [offer.ends_at, left]);     // eslint-disable-line react-hooks/exhaustive-deps

  async function no() {
    setBusy("no"); setMsg("");
    try { take((await api(PATH, { method: "POST", body: { decline: true } })).offer); }
    catch (e) { setMsg(e.message || "That didn't go through. Nothing changed."); }
    setBusy("");
  }
  async function buy(c) {
    setBusy(c.plan); setMsg("");
    try { window.location.href = (await api(PATH, { method: "POST", body: { plan: c.plan, cents: c.cents } })).url; }
    catch (e) {
      setMsg(e.message || "Checkout didn't open. Nothing was charged."); setBusy("");
      api(PATH).then((r) => take(r.offer)).catch(() => {});
    }
  }
  return (
    <section ref={box} className="re-card space-y-3 border-mcz-ember/50" data-tour="membershipz-upgrade" aria-label="Go up to StatZ">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white">
          <Crown size={18} className="shrink-0 text-mcz-ember" />
          {left && offer.last_chance ? `Last chance: ${offer.percent_off}% off StatZ` : `StatZ for the price difference${left ? `, ${offer.percent_off}% off` : ""}`}
        </h3>
        {left && <p className="text-sm text-amber-200">Ends in <b className="tabular-nums" role="timer">{left}</b></p>}
      </div>
      {offer.why?.length > 0 && (
        <ol className="list-decimal space-y-1 pl-5 text-sm text-white/85">{offer.why.map((w) => <li key={w}>{w}</li>)}</ol>
      )}
      <p className="text-sm leading-relaxed text-white/75">
        The {usd(offer.paid_cents)} you paid for Premium comes off your first StatZ payment. Premium stops when StatZ starts, so you never pay for both.
        {offer.founding ? " This is the founding price, and it stays yours." : ""}
      </p>
      <div className="flex flex-wrap gap-2">
        {upgradeChoices(offer).map((c) => (
          <button key={c.plan} type="button" disabled={!!busy} onClick={() => buy(c)} className="neon-btn-primary !w-auto flex-col !items-start gap-0 px-4 py-2">
            <span className="text-base font-bold">{busy === c.plan ? "Opening…" : c.now} {c.was && <s className="text-sm font-normal opacity-70">{c.was}</s>}</span>
            <span className="text-xs font-normal opacity-85">{c.then}</span>
          </button>
        ))}
      </div>
      <p className="text-xs text-white/65">Cancel within {refundDays} days and this payment comes back, and you go to Free. After that you can still cancel, without a refund.</p>
      {offer.can_decline && <button type="button" className="re-link py-1 text-sm" disabled={!!busy} onClick={no}>No thanks</button>}
      {msg && <p role="alert" className="text-sm text-mcz-ember">{msg}</p>}
    </section>
  );
}
