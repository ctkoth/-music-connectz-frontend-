import { useEffect, useState } from "react";
import { HIDE_ADS } from "../platform.js";
import { celebrate } from "../celebrate.js";
import { Loader2, PlayCircle, Smartphone, ShieldAlert, Cake } from "lucide-react";
import { api } from "../api.js";
import { IconImg } from "../IconImg.jsx";
import { SPINAZ } from "../resources.js";
import EarnInstead from "../EarnInstead.jsx";
import { goToSpot } from "../goto.js";

// AdZ — Google AdMob rewarded video. The actual ad plays through the AdMob SDK
// in the native (Capacitor) app; Google then calls the backend SSV endpoint to
// grant SpinAZ. On the web this tab shows status + earnings and points to the
// app. `window.Capacitor` is only present inside the native shell.
function AdZInner() {
  const [cfg, setCfg] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api("/api/economy/adz/admob-config/").then(setCfg).catch(() => setCfg({ enabled: false }));
    const loadStats = () => api("/api/economy/adz/").then(setStats).catch(() => setStats(null));
    loadStats();
    // A rewarded ad just paid out (via server-side verification) — refresh.
    const onReward = () => {
      // The whole product is "watch it, get paid" and the getting-paid moment
      // landed in silence. The event is fired by the native shell only after
      // the server verified the reward, so this is coin actually arriving.
      setError(null);
      celebrate("spinaz", 0, { label: "ad reward landed" });
      setTimeout(loadStats, 1500);
    };
    // The native shell fires this when a rewarded ad has no fill, errors out,
    // or is closed before it finishes — the other half of "watch it, get
    // paid" was going unheard, so a member who pressed Watch and saw nothing
    // happen had no way to tell a hiccup from a reward quietly not landing.
    const onError = (e) => setError(e?.detail ? String(e.detail) : "That ad didn't play. Try again?");
    window.addEventListener("mcz-ad-rewarded", onReward);
    window.addEventListener("mcz-ad-error", onError);
    return () => {
      window.removeEventListener("mcz-ad-rewarded", onReward);
      window.removeEventListener("mcz-ad-error", onError);
    };
  }, []);

  const isNative = typeof window !== "undefined" && !!window.Capacitor;

  if (!cfg) return <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading AdZ…</p>;

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-3">
        <IconImg icon="adz.png" alt="AdZ" className="h-11 w-11 rounded-xl" />
        <div>
          <h2 className="font-display text-xl font-extrabold">AdZ</h2>
          <p className="text-xs text-white/60">Watch a short rewarded ad, earn SpinaZ. Powered by AdMob.</p>
        </div>
      </header>

      {stats?.mine != null && (
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="pill"><PlayCircle size={11} className="inline" /> {stats.mine?.count ?? 0} watched</span>
          <span className="pill !text-mcz-pink">{SPINAZ} {stats.mine?.spinaz ?? 0} earned</span>
        </div>
      )}

      <div className="re-card space-y-3">
        {cfg.allowed === false ? (
          <p className="flex items-start gap-2 text-sm text-white/70">
            <ShieldAlert size={16} className="mt-0.5 shrink-0 text-mcz-ember" />
            AdZ is available to members aged {cfg.min_age ?? 13} and up. Your profile lists an age under {cfg.min_age ?? 13}, so rewarded ads are turned off for your account.
          </p>
        ) : !cfg.enabled ? (
          <>
            <p className="text-sm text-white/60">Rewarded ads are being switched on — check back soon.</p>
            {/* Never leave them here. A member who came to AdZ came to earn. */}
            <EarnInstead exclude={["adz"]} title="In the meantime, these do pay" />
          </>
        ) : isNative ? (
          <>
            <p className="text-sm text-white/70">Rewarded ads are live. Watch a short clip to earn SpinaZ — your reward is credited automatically once the ad completes.</p>
            <div className="flex items-center gap-2">
              <button
                className="re-btn !w-auto px-5"
                onClick={() => {
                  setError(null);
                  window.dispatchEvent(new CustomEvent("mcz-show-rewarded-ad", { detail: { unitId: cfg.rewarded_unit_id, personalized: cfg.personalized } }));
                }}
              >
                <PlayCircle size={15} /> Watch an ad
              </button>
              <span className="text-sm text-emerald-300">+1 {SPINAZ}</span>
            </div>
            {error && (
              <p className="flex items-start gap-2 text-sm text-mcz-ember">
                <ShieldAlert size={16} className="mt-0.5 shrink-0" /> {error}
              </p>
            )}
            {!cfg.personalized && (
              <p className="text-[11px] text-white/55 inline-flex flex-wrap items-center gap-1">
                You'll see family-friendly, non-personalized ads.
                {cfg.age == null && (
                  <>
                    Add your birthday for age-appropriate settings —
                    <button className="re-link" onClick={() => goToSpot("profilez", "birthday")}>ProfileZ</button>
                  </>
                )}
              </p>
            )}
          </>
        ) : (
          <>
            <p className="flex items-start gap-2 text-sm text-white/60">
              <Smartphone size={16} className="mt-0.5 shrink-0 text-mcz-cyan" />
              Rewarded ads play in the Music ConnectZ mobile app. Install it to watch ads and earn SpinaZ — your balance syncs here automatically.
            </p>
            {cfg.age == null && (
              <p className="flex items-center gap-1.5 text-[11px] text-white/55">
                <Cake size={11} /> Add your birthday so ads match your age —
                <button className="re-link" onClick={() => goToSpot("profilez", "birthday")}>ProfileZ</button>
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function AdZ() {
  if (HIDE_ADS()) {
    return <div className="re-card text-sm text-white/70">Rewarded ads aren't part of this version of the app.</div>;
  }
  return <AdZInner />;
}
