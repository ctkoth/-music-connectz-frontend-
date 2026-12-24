import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { api } from "../api.js";
import ReportOffer from "./ReportOffer.jsx";
import { HIDE_PURCHASES } from "../platform.js";
import { monthPrice, useTierLadder } from "../limits.js";
import { goToTab } from "../goto.js";

/**
 * Shows tier benefits when user hits a limit (e.g., char limit, storage).
 * Helps convert Free → Premium by showing the upgrade path, not just the wall.
 *
 * `onUpgrade` defaults to opening MembershipZ directly rather than asking
 * every caller to wire it. Four callers hand-rolled their own
 * `mcz-goto-tab` dispatch instead — three with `detail` as an object
 * (`goto.js`'s listener only ever matches a bare string) and one aiming at
 * `"settings"`, a tab key that has never existed outside the unmounted
 * `src/mcz2/` reference app — so every "Upgrade" button built on this
 * component was silently dead. One correct default here is the fix that
 * can't drift into a fifth broken copy.
 */
function TierUpgradePromptInner({ limit, current, userTier = "free",
                                             onUpgrade = () => goToTab("membershipz") }) {
  // The ladder AND the prices come from the server. This file used to carry
  // its own copy of both — three limit tables and "$6/mo" / "$15/mo" typed in
  // — which is the pattern that put "20 free prompts" in nine places. The
  // price half is worse than the limit half: an upgrade panel quoting a figure
  // Stripe then charges differently is a member being shown a price that is
  // not the price.
  const ladder = useTierLadder();
  // "Not now" asks the server for the one timed offer a member ever gets (songoffer.py). It owns the clock and the
  // price: null means it has already run or been turned down, and then the prompt just closes.
  const [closed, setClosed] = useState(false);
  const [offer, setOffer] = useState(null);
  const answer = (a) => api("/api/songz/offer/", { method: "POST", body: { answer: a } });
  const notNow = () => {
    setClosed(true);
    answer("not_now").then((d) => setOffer(d.offer)).catch(() => {});
  };

  // Nothing is rendered until the real numbers arrive. A fallback table here
  // would be the copy this change exists to delete, and a panel that flashes
  // stale figures for a moment has still shown them.
  if (closed) {
    return offer && (
      <ReportOffer offer={offer} title="StatZ" blurb="The highest limits and every StatZ feature."
        onEnd={() => setOffer(null)} onDecline={() => { setOffer(null); answer("no").catch(() => {}); }} />
    );
  }
  if (!ladder.ready) return null;

  const valueFor = (t) => {
    const row = ladder.tiers[t] || {};
    if (limit === "char") return row.char_limit_unlimited ? Infinity : row.char_limit;
    const v = row[limit];
    return v === null ? Infinity : v;   // the server sends null for "no cap on this plan"
  };

  const tiers = [
    {
      name: "Free",
      key: "free",
      color: "text-white/60",
      borderColor: "border-white/10",
      bgColor: "bg-white/5",
      current: userTier === "free",
      limit: valueFor("free"),
    },
    {
      name: "Premium",
      key: "premium",
      color: "text-mcz-cyan",
      borderColor: "border-mcz-cyan/30",
      bgColor: "bg-mcz-cyan/10",
      current: userTier === "premium",
      limit: valueFor("premium"),
      price: monthPrice(ladder.tiers.premium?.month_cents),
    },
    {
      name: "StatZ",
      key: "statz",
      color: "text-mcz-gold",
      borderColor: "border-mcz-gold/30",
      bgColor: "bg-mcz-gold/10",
      current: userTier === "statz",
      limit: valueFor("statz"),
      price: monthPrice(ladder.tiers.statz?.month_cents),
    },
  ];

  const limitLabel = {
    char: "Characters",
    upload_mb: "Per upload",
    storage_mb: "Total storage",
  };

  return (
    <div className="rounded-xl border border-mcz-ember/30 bg-mcz-ember/5 p-4 space-y-3">
      <div>
        <p className="text-sm font-medium text-white mb-1">You've hit your {limitLabel[limit]} limit</p>
        <p className="text-xs text-white/60">Upgrade to keep going</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {tiers.map((tier) => (
          <div
            key={tier.key}
            className={`rounded-xl border p-2 text-center transition ${
              tier.current ? tier.borderColor + " " + tier.bgColor : "border-white/10 bg-white/5"
            }`}
          >
            <p className={`text-xs font-medium mb-1 ${tier.color}`}>{tier.name}</p>
            <p className="text-sm font-bold text-white">
              {tier.limit === Infinity ? "Unlimited" : tier.limit == null ? "—" : tier.limit.toLocaleString()}
            </p>
            {tier.price && <p className="text-[10px] text-white/50 mt-1">{tier.price}</p>}
            {tier.current && <p className="text-[10px] text-white/55 mt-1">Your plan</p>}
          </div>
        ))}
      </div>

      {userTier === "free" && (
        <button
          onClick={onUpgrade}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-mcz-cyan/20 hover:bg-mcz-cyan/30 border border-mcz-cyan/50 text-mcz-cyan py-2 text-sm font-medium transition"
        >
          Reach further — Premium <ArrowRight size={14} />
        </button>
      )}
      {userTier === "free" && (
        <button type="button" onClick={notNow} className="w-full text-center text-xs text-white/60 underline">Not now</button>
      )}
    </div>
  );
}

export default function TierUpgradePrompt(props) {
  // iOS 1.0 sells nothing, so an upgrade prompt would be a door to a closed shop.
  return HIDE_PURCHASES() ? null : <TierUpgradePromptInner {...props} />;
}
