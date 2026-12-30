import { BUILDS, detectPlatform } from "../downloadBuilds.js";
import ReportOffer from "../components/ReportOffer.jsx";
import { memberStep } from "../memberStep.js";
import Term from "../components/Term.jsx";
import WhyPlans from "../components/WhyPlans.jsx";
import { HIDE_PURCHASES } from "../platform.js";
import { inPlay } from "../playApp.js";
import PlayPlan from "../components/PlayPlan.jsx";
import { useEffect, useState } from "react";
import { StatzSampleOffer } from "../components/StatzSample.jsx";
import { Check, Crown, Loader2, Lock, Sparkles, Star, Zap } from "lucide-react";
import { api } from "../api.js";
import { useSay } from "../voice.js";
import { P } from "../phrases.js";
import { playSound } from "../sound.js";
import { IconImg } from "../IconImg.jsx";
import PromptzDoor from "../PromptzDoor.jsx";
import LadderTable from "../components/LadderTable.jsx";
import MyPlan from "../components/MyPlan.jsx";
import UpgradeOffer from "../components/UpgradeOffer.jsx";
import { upgradeLine } from "../myPlan.js";
import { goToSpot } from "../goto.js";
import PlanMonth from "../components/PlanMonth.jsx";
import SpinazPlans from "../components/SpinazPlans.jsx";
import { goToTab } from "../goto.js";
import { APP_BENEFITS, TIER_BLURB, TIER_MATRIX, TIER_ORDER } from "../tierBenefits.js";

const ANDROID_BUILD = BUILDS.find((b) => b.key === "android");
const money = (cents) => `$${((cents || 0) / 100).toFixed(2).replace(/\.00$/, "")}`;

// The comparison rows, built from /api/economy/tiers/. This table used to be
// a typed copy of the ladder, and it had drifted: "Free: 1 daily prompt" (it
// is 3) and "SpecZ marketplace: StatZ only" (every tier can buy one).
const fmtChars = (v) => (v >= 1e8 ? "Unlimited" : v.toLocaleString());
const fmtMb = (v) => (v >= 1024 ? `${+(v / 1024).toFixed(1)} GB` : `${v} MB`);
const PERK_ROWS = [
  { label: "Characters — bio, posts, DMs, AI prompts", key: "char_limit", fmt: fmtChars },
  { label: "Per-upload size", key: "upload_mb", fmt: fmtMb },
  { label: "Storage", key: "storage_mb", fmt: fmtMb },
  { label: "Energy each day (before reach)", key: "energy_per_hour", fmt: (v) => `${v * 24} ⚡` },
  { label: "Platform fee on your sales", key: "platform_fee_pct", fmt: (v) => `${v}%` },
  { label: "Energy per $1 topped up", key: "energy_per_dollar", fmt: (v) => `${v}×` },
  { label: "Daily free AI prompts", key: "daily_prompts", fmt: (v) => String(v) },
  { label: "Scored submissions / day", key: "scored_per_day", fmt: (v) => String(v) },
];

function tierKey(t) {
  const s = (t || "").toLowerCase();
  if (s.includes("statz") || s.includes("stats") || s.includes("debug")) return "statz";
  if (s.includes("premium") || s.includes("pro")) return "premium";
  return "free";
}

function Cell({ v }) {
  if (v === true) return <Check size={15} className="mx-auto text-emerald-400" />;
  if (v === false) return <span className="text-white/25">—</span>;
  return <span className="text-white/85">{v}</span>;
}

function MembershipZInner() {
  const talk = useSay();
  const [me, setMe] = useState(null);
  const [founding, setFounding] = useState(null);
  const [cfg, setCfg] = useState(null);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [ladder, setLadder] = useState(null);
  const [mem, setMem] = useState(null);       // /membership/ — the owner's switch rides here
  const [billing, setBilling] = useState("month");
  const [reportOffer, setReportOffer] = useState(null);   // 30% off StatZ for 8 hours, after a locked song report
  const [plan, setPlan] = useState(null);     // what I pay for, when it renews and how to stop it
  const [up, setUp] = useState(null);         // Premium to StatZ for the difference
  const loadUp = () => api("/api/economy/membership/upgrade/").then((d) => setUp(d.offer)).catch(() => {});
  const loadPlan = () => api("/api/economy/membership/plan/").then(setPlan).catch(() => {});
  const loadMe = () => api("/api/auth/me/").then((m) => { setMe(m); return m; });
  const loadMem = () => api("/api/economy/membership/").then(setMem).catch(() => {});
  useEffect(() => {
    api("/api/economy/tiers/", { auth: false })
      .then((d) => setLadder(Object.fromEntries((d.tiers || []).map((t) => [t.key, t]))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    api("/api/auth/me/").then(setMe).catch(() => setMe({ tier: "free" }));
    api("/api/economy/founding/").then(setFounding).catch(() => setFounding(null));
    api("/api/economy/checkout/config/").then(setCfg).catch(() => setCfg({ stripe_enabled: false }));
    api("/api/songz/offer/").then((d) => setReportOffer(d.offer)).catch(() => {});
    loadMem(); loadPlan(); loadUp();
    // Surface a checkout return (backend now redirects to /?checkout=…). The plan arrives when the card company tells the
    // server, a moment after the page does, so it is asked for until it is there rather than leaving the old one on screen.
    const q = new URLSearchParams(window.location.search);
    let timer = null;
    if (q.get("checkout") === "success") {
      const want = q.get("kind") === "premium" ? "premium" : ["founding", "statz"].includes(q.get("kind")) ? "statz" : "";
      setMsg(want ? "Payment received. Turning your plan on…" : talk(P.membership_paid));
      let tries = 0;
      const ask = () => loadMe().then((m) => {
        if (want && tierKey(m?.tier) === want) {
          setMsg(`You're on ${want === "statz" ? "StatZ" : "Premium"}. Thank you.`);
          window.dispatchEvent(new Event("mcz-stats-refresh")); loadPlan(); loadUp(); return;
        }
        if (want && ++tries < 15) timer = setTimeout(ask, 2000);
        else if (want) setMsg("Your payment went through, but the plan hasn't switched on yet. Open this page again in a few minutes. If it still hasn't, email support@musicconnectz.net and we'll fix it.");
      }).catch(() => {});
      if (want) ask();
    } else if (q.get("checkout") === "cancel") setMsg("Checkout canceled — no charge was made.");
    if (q.has("checkout")) window.history.replaceState({}, "", window.location.pathname);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const mine = tierKey(me?.tier);
  const stripeOn = !!cfg?.stripe_enabled;
  const seatsLeft = founding?.remaining ?? null;
  const soldOut = !!founding?.sold_out;

  async function checkout(endpoint, plan, key) {
    setMsg(""); setBusy(key);
    try {
      const r = await api(endpoint, { method: "POST", body: { plan } });
      if (r?.url) { playSound("money_spend"); window.location.href = r.url; return; }
      setMsg("Couldn't start checkout — please try again.");
    } catch (e) {
      const m = e?.message || "";
      if (/503|not configured/i.test(m)) setMsg("Card payments aren't switched on yet. Nothing was charged.");
      else setMsg(m || "Couldn't start checkout. Nothing was charged, so try again.");   // the server says why: already on it, sold out
    }
    setBusy("");
  }
  const buyFounding = (plan) => checkout("/api/economy/founding/checkout/", plan, plan);
  const buyPremium = (plan) => checkout("/api/economy/premium/checkout/", plan, "prem_" + plan);
  const buyStatz = (plan) => checkout("/api/economy/statz/checkout/", plan, "statz_" + plan);
  async function ownerSwitch(tier) {
    setBusy("owner_" + tier);
    try {
      const r = await api("/api/economy/membership/", { method: "POST", body: { tier } });
      setMem((m) => ({ ...m, tier: r.tier, owner_pinned: true }));
      setMe((m) => ({ ...m, tier: r.tier }));
      window.dispatchEvent(new Event("mcz-stats-refresh"));
      setMsg(`Testing as ${tier === "debug" ? "Debug" : tier}. It stays until you pick another.`);
    } catch (e) { setMsg(e.message); }
    setBusy("");
  }
  const price = (t, iv) => ladder?.[t]?.[iv === "year" ? "year_cents" : "month_cents"];
  const saving = (t) => {
    const m = price(t, "month"), y = price(t, "year");
    return m && y ? Math.round((1 - y / (m * 12)) * 100) : 0;
  };

  if (!me) {
    return <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading membership…</p>;
  }

  const TierBadge = ({ k, children }) => (
    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
      mine === k ? "bg-emerald-400/15 text-emerald-300" : "bg-white/10 text-white/50"
    }`}>{mine === k ? "Your tier" : children}</span>
  );

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-3">
        <IconImg icon="membershipz.png" alt="MembershipZ" className="h-11 w-11 rounded-xl" />
        <div>
          <h2 className="font-display text-xl font-extrabold">MembershipZ</h2>
          <p className="text-xs text-white/60">Upgrade your tier for lower fees, more energy and more AI prompts.</p>
        </div>
      </header>

      {msg && <p role="status" className="rounded-lg border border-mcz-ember/30 bg-mcz-ember/10 px-3 py-2 text-sm text-white/85">{msg}</p>}
      <MyPlan plan={plan} onChange={() => Promise.all([loadPlan(), loadMe(), loadMem(), loadUp()])} />
      {up && stripeOn && <UpgradeOffer offer={up} onOffer={setUp} refundDays={plan?.refund?.days || 10} />}
      <PlanMonth />

      <div data-tour="promptz-door"><PromptzDoor /></div>


      {/* Founding StatZ offer — the live headline deal.
          `data-tour="membershipz-founding"` matches the target name
          `offerz_engine.py`'s founding-seat offer already sends — that offer
          has been calling goToSpot("membershipz", "membershipz-founding")
          since it shipped, and with no anchor here it silently degraded to
          just opening the bare tab. */}
      <div className="re-card space-y-3 border-mcz-ember/40" data-tour="membershipz-founding">
        <div className="flex items-center justify-between">
          <span className="re-label flex items-center gap-2"><Crown size={14} className="text-mcz-ember" /> Founding StatZ{founding?.discount_pct ? ` · ${founding.discount_pct}% off, forever` : ""}</span>
          {seatsLeft != null && !soldOut && (
            <span className="text-xs font-bold text-mcz-ember">{seatsLeft} of {founding.limit} seats left</span>
          )}
        </div>
        <p className="text-xs text-white/60">
          The first {founding?.limit ?? 50} members lock in {founding?.discount_pct ? `${founding.discount_pct}% off` : "the founding price"} for life. Cancel within {plan?.refund?.days || 10} days for a full refund; after that you can still cancel, without one.
        </p>
        {soldOut ? (
          <p className="rounded-lg bg-white/[0.04] px-3 py-2 text-sm text-white/60">The founding seats are gone. StatZ is below at its full price.</p>
        ) : up ? (
          <p className="text-sm text-white/75">Your upgrade prices above already use a founding seat.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-3">
            <button className="re-btn !w-auto flex-col !items-start gap-0 px-4 py-2" disabled={!!busy || mine === "statz"} onClick={() => buyFounding("month")}>
              <span className="text-sm font-bold">{busy === "month" ? "…" : `${money(founding?.month_cents)}/mo`}</span>
              <span className="text-[10px] font-normal opacity-70">was {money(price("statz", "month"))}/mo</span>
            </button>
            <button className="re-btn !w-auto flex-col !items-start gap-0 px-4 py-2" disabled={!!busy || mine === "statz"} onClick={() => buyFounding("year")}>
              <span className="text-sm font-bold">{busy === "year" ? "…" : `${money(founding?.year_cents)}/yr`}</span>
              <span className="text-[10px] font-normal opacity-70">was {money(price("statz", "year"))}/yr</span>
            </button>
            <button className="re-btn !w-auto flex-col !items-start gap-0 px-4 py-2" disabled={!!busy || mine === "statz"} onClick={() => buyFounding("lifetime")}>
              <span className="text-sm font-bold">{busy === "lifetime" ? "…" : `${money(founding?.price_cents)} once`}</span>
              <span className="text-[10px] font-normal opacity-70">lifetime · was {money(founding?.full_price_cents)}</span>
            </button>
          </div>
        )}
        {!stripeOn && <p className="text-[11px] text-white/60">Card payments are being switched on — buttons go live once Stripe is configured.</p>}
        <p className="text-[11px] text-white/60"><Term k="statz">What is StatZ?</Term></p>
        {mine === "statz" && <p className="text-[11px] text-emerald-300">You're already on StatZ — thank you! 🎉</p>}
        {ANDROID_BUILD && detectPlatform() === "android" && (   // only where it installs (Corey: take the .apk off desktop)
          // Offered to every member on every plan, on an Android phone. Free, and said so: it is not a perk being sold —
          // the same file is in SpecZ and on the landing and signup pages.
          <a href={ANDROID_BUILD.href} target="_blank" rel="noreferrer" onClick={() => memberStep("download", ANDROID_BUILD.key)}
             className="mt-1 flex items-start gap-2 rounded-lg border border-emerald-300/25 bg-emerald-300/5 p-2 text-[11px] text-white/75 hover:border-emerald-300/50">
            <span aria-hidden="true">{ANDROID_BUILD.emoji}</span>
            <span>
              <span className="font-semibold text-emerald-200">Download the Android app (.apk)</span>
              <span className="ml-1.5 text-emerald-300">Free</span>
              <span className="block text-white/55">Open the file once it downloads, allowing installs from this source. It is also in SpecZ for every member.</span>
            </span>
          </a>
        )}
      </div>

      {/* Premium and StatZ, monthly or yearly — every figure from
          /api/economy/tiers/. These buttons used to say "$6/mo" and "$48/yr"
          in the markup, and StatZ at full price had no button at all. */}
      <div className="flex items-center gap-2" role="radiogroup" aria-label="Billing">
        {[["month", "Monthly"], ["year", "Yearly"]].map(([k, l]) => (
          <button key={k} onClick={() => setBilling(k)} role="radio" aria-checked={billing === k}
            className={`rounded-full border px-4 py-1.5 text-sm ${billing === k ? "border-mcz-cyan bg-mcz-cyan/15" : "border-white/15 text-white/60"}`}>
            {l}{k === "year" && ladder ? <span className="ml-1 text-[10px] text-emerald-300">save up to {Math.max(saving("premium"), saving("statz"))}%</span> : null}
          </button>
        ))}
      </div>
      {reportOffer && <ReportOffer offer={reportOffer} onEnd={() => setReportOffer(null)} />}
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { t: "premium", label: "Premium", Icon: Zap, tone: "text-mcz-cyan", anchor: "membershipz-premium",
            buy: buyPremium, owned: mine !== "free", ownedMsg: mine === "premium" ? "You're on Premium. 🎉" : "You're on StatZ, which includes everything in Premium." },
          { t: "statz", label: "StatZ", Icon: Crown, tone: "text-mcz-ember", anchor: "membershipz-statz",
            buy: buyStatz, owned: mine === "statz", ownedMsg: "You're on StatZ. 🎉" },
        ].map(({ t, label, Icon, tone, anchor, buy, owned, ownedMsg }) => (
          <div key={t} className={`re-card space-y-2 ${t === mine ? "border-mcz-ember/50" : ""}`} data-tour={anchor}>
            <span className="re-label flex items-center gap-2"><Icon size={13} className={tone} /> {label}</span>
            <p className="text-[11px] leading-relaxed text-white/60">{TIER_BLURB[t]}</p>
            {ladder && (
              <p className="text-[11px] text-white/50">
                {fmtChars(ladder[t].char_limit)} characters · {ladder[t].daily_prompts} free AI prompts a day · {fmtMb(ladder[t].upload_mb)} uploads
              </p>
            )}
            {t === "statz" && up ? (
              <button type="button" className="neon-btn-primary !w-auto px-4 py-2" onClick={() => goToSpot("membershipz", "membershipz-upgrade")}>See my upgrade price</button>
            ) : (
            <button className="neon-btn-primary !w-auto flex-col !items-start gap-0 px-4 py-2"
              disabled={!!busy || owned || !ladder} onClick={() => buy(billing)}>
              <span className="text-base font-bold">
                {busy === `${t === "premium" ? "prem" : "statz"}_${billing}` ? "…"
                  : ladder ? `−${money(price(t, billing))} 💵 /${billing === "year" ? "yr" : "mo"}` : "…"}
              </span>
              <span className="text-[10px] font-normal opacity-80">
                {billing === "year" ? `billed yearly · ${saving(t)}% less than monthly` : "billed monthly"}
              </span>
            </button>
            )}
            {t === "statz" && !owned && !up && upgradeLine(plan) && <p className="text-xs leading-relaxed text-white/75">{upgradeLine(plan)}</p>}
            {!owned && <p className="text-[11px] text-white/60">Cancel within {plan?.refund?.days || 10} days for a full refund. After that you can still cancel any time and keep it to the end of what you paid for.</p>}
            {owned && <p className="flex items-center gap-1.5 text-[11px] text-emerald-300"><Lock size={11} /> {ownedMsg}</p>}
          </div>
        ))}
      </div>
      {!stripeOn && <p className="text-[11px] text-white/60">Card payments are being switched on — buttons go live once Stripe is configured.</p>}

      {/* The same plans, paid in 🍥 (100 🍥 = $1), with the founding discount. Priced and explained by the server. */}
      <SpinazPlans onBought={() => { loadPlan(); loadUp(); api("/api/auth/me/").then(setMe).catch(() => {}); loadMem(); api("/api/economy/founding/").then(setFounding).catch(() => {}); }} />

      {/* Tier comparison. Same story as the founding anchor above:
          `offerz_engine.py`'s "Compare the tiers" prompt-wall offer has
          targeted "membershipz-plans" since it shipped, with nothing here
          to land on. */}
      <StatzSampleOffer />
      <WhyPlans className="!text-sm" />
      <div className="re-card overflow-x-auto" data-tour="membershipz-plans">
        <table className="w-full min-w-[420px] text-sm">
          <thead>
            <tr className="text-left text-white/60">
              <th className="py-2 font-medium">Perk</th>
              <th className="py-2 text-center font-medium"><div className="flex flex-col items-center gap-1"><Star size={14} /> Free <TierBadge k="free">Free</TierBadge></div></th>
              <th className="py-2 text-center font-medium"><div className="flex flex-col items-center gap-1"><Zap size={14} className="text-mcz-cyan" /> Premium <TierBadge k="premium">{ladder ? `${money(price("premium", "month"))}/mo` : "Premium"}</TierBadge></div></th>
              <th className="py-2 text-center font-medium"><div className="flex flex-col items-center gap-1"><Crown size={14} className="text-mcz-ember" /> StatZ <TierBadge k="statz">{ladder ? `${money(price("statz", "month"))}/mo` : "StatZ"}</TierBadge></div></th>
            </tr>
          </thead>
          <tbody>
            {ladder && PERK_ROWS.map((p) => (
              <tr key={p.label} className="border-t border-white/[0.06]">
                <td className="py-2 text-white/70">{p.label}</td>
                {["free", "premium", "statz"].map((t) => (
                  <td key={t} className="py-2 text-center">
                    <Cell v={ladder[t]?.[p.key] == null ? "—" : p.fmt(ladder[t][p.key])} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>


      <div className="re-card"><LadderTable /></div>

      {/* What each tier actually buys, app by app. Blueprint-sourced. */}
      <div className="space-y-3">
        <div>
          <p className="re-label flex items-center gap-2">
            <Sparkles size={13} className="text-mcz-gold" /> What each tier buys you
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {TIER_ORDER.map((t) => (
              <div key={t}
                className={`rounded-xl border p-3 ${
                  t === mine ? "border-mcz-ember/60 bg-mcz-ember/10" : "border-white/10 bg-black/30"}`}>
                <p className={`text-xs font-bold uppercase tracking-wide ${t === mine ? "text-mcz-ember" : "text-white/70"}`}>
                  {t === "statz" ? "StatZ" : t === "premium" ? "Premium" : "Free"}
                  {t === mine && <span className="ml-1 text-[9px] font-normal">· yours</span>}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-white/55">{TIER_BLURB[t]}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-[11px]">
            <thead className="text-white/55">
              <tr><th className="py-1">&nbsp;</th><th className="py-1 text-center">Free</th>
                  <th className="py-1 text-center">Premium</th><th className="py-1 text-center">StatZ</th></tr>
            </thead>
            <tbody>
              {TIER_MATRIX.map(([label, f, pr, st]) => (
                <tr key={label} className="border-t border-white/[0.06]">
                  <td className="py-1.5 pr-2 text-white/65">{label}</td>
                  {[["free", f], ["premium", pr], ["statz", st]].map(([tier, v]) => (
                    <td key={tier} className={`py-1.5 text-center ${
                      tier === mine ? "font-semibold text-mcz-ember" : v === "—" ? "text-white/20" : "text-white/60"}`}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <details className="re-card">
          <summary className="cursor-pointer text-xs font-semibold text-white/70">
            App by app — what changes where
          </summary>
          <div className="mt-3 space-y-3">
            {APP_BENEFITS.map((a) => (
              <div key={a.app}>
                <button type="button" onClick={() => goToTab(a.icon.replace(/\.png$/, ""))} title={`Open ${a.app}`}
                        className="flex items-center gap-2 text-[11px] font-bold text-white hover:text-mcz-cyan">
                  <IconImg icon={a.icon} alt="" className="h-4 w-4 rounded" /> {a.app} <span aria-hidden className="text-mcz-cyan">→</span>
                </button>
                {TIER_ORDER.map((t) => a[t] === "—" ? null : (
                  <p key={t} className="pl-6 text-[11px] leading-relaxed text-white/55">
                    <span className={`mr-1 font-semibold ${t === mine ? "text-mcz-ember" : "text-white/55"}`}>
                      {t === "statz" ? "StatZ" : t === "premium" ? "Premium" : "Free"}
                    </span>
                    {a[t]}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </details>
      </div>

      {/* The owner's test switch. The server answers 403 to anybody else, and
          only sends `switchable` to the owner, so this renders for nobody else. */}
      {mem?.switchable && (
        <div className="re-card space-y-2 border-mcz-gold/40">
          <span className="re-label flex items-center gap-2"><Star size={13} className="text-mcz-gold" /> Owner · test as a tier</span>
          <p className="text-[11px] text-white/55">See exactly what a member on each tier sees. Your pick stays until you change it — StatZ is your default.</p>
          <div className="flex flex-wrap gap-2">
            {mem.switchable.map((t) => (
              <button key={t} disabled={!!busy} onClick={() => ownerSwitch(t)}
                className={`rounded-full border px-3 py-1 text-sm capitalize ${mem.tier === t ? "border-mcz-gold bg-mcz-gold/15 text-mcz-gold" : "border-white/15 text-white/70"}`}>
                {busy === "owner_" + t ? "…" : t === "statz" ? "StatZ" : t}
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="flex items-center gap-1.5 text-[11px] text-white/55">
        <Sparkles size={12} /> Prices are grandfathered — founding members keep their rate even after public prices rise.
      </p>
    </div>
  );
}

export default function MembershipZ() {
  if (inPlay()) return <PlayPlan />;
  if (HIDE_PURCHASES()) {
    return <div className="re-card text-sm text-white/70">Membership isn't available in this version of the app. Everything on the free tier works as it always has.</div>;
  }
  return <MembershipZInner />;
}
