// The front door: one Boss Take, scored, no account.
//
// Reading about a vocal coach persuades nobody. Being told your take is a 6,
// and exactly which two things cost you the other four, is a different
// conversation entirely. So the trial is the product, not a tour of it.
//
// The take is not a dead end. The score comes back with a claim token, kept
// here and handed to /register, so the thing they made at the door opens
// inside SingZ once they join.
import { WATCHED } from "../watched.js";
import { HIDE_PURCHASES } from "../platform.js";
import Term from "../components/Term.jsx";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { usePageTitle } from "../pageTitle.js";
import { Share2, Loader2 } from "lucide-react";
import BossTake from "./BossTake.jsx";
import TrialInspiration from "../components/TrialInspiration.jsx";
import SongZCta from "../components/SongZCta.jsx";
import { api } from "../api.js";
import { track } from "../track.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { setLanding } from "../landing.js";
import { addSeeds } from "../yourApps.js";
import TrialToUpgradePrompt from "../components/TrialToUpgradePrompt.jsx";
import RetakeRemind from "../components/RetakeRemind.jsx";
import { beatVerdict } from "../challenge.js";

import { TRIAL_APP_KEY, TRIAL_TOKEN_KEY } from "../trialToken.js";
import { LOGO } from "../logo.js";
import { STANDALONE } from "../standalone.js";

// The doors the front door offers come from GET /api/economy/trialdoorz/,
// which reads them off the mounted routes.
//
// This was `{ singz: "SingZ", rapz: "RapZ" }` — and `INSTRUMENT_APP_KEYS`
// mounts SEVEN. GuitarZ, BassZ, KeyZ, DrumZ and ViolinZ each had a working,
// scored, no-account coach that nothing on the internet linked to: five
// doors, built and paid for, that no visitor could find and no funnel could
// show as a drop-off, because a step nobody can reach never appears as one.
// A hardcoded list here is how that happened, so there isn't one any more.
//
// FALLBACK, not a second list: if the endpoint is down the two doors that
// have always existed still open, because a trial screen that renders
// nothing is worse than one that renders less than it could.
const FALLBACK = [{ app_key: "singz", label: "SingZ" }, { app_key: "rapz", label: "RapZ" }];

// Tier numbers come from /api/economy/tiers/, never typed here.
const perDay = (n) => (n == null || n >= 999 ? "Unlimited" : `${n}/day`);
const mb = (n) => (n == null ? "—" : n >= 1024 ? `${Math.round(n / 1024)}GB` : `${n}MB`);

export default function TrialTake() {
  const { appKey = "singz" } = useParams();
  // Arrived through somebody's score card (?ref=<handle>): remember who, so
  // the signup later — after the take, on whichever button — credits them.
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref");
    if (ref) { try { localStorage.setItem("mcz_ref", ref.slice(0, 40)); } catch { /* blocked */ } }
  }, []);
  // Each door titled for what someone searches: "free AI drum feedback",
  // not "DrumZ". Search engines read it after rendering.
  const SEARCH_NOUN = { singz: "singing", rapz: "rap", guitarz: "guitar", bassz: "bass",
                        keyz: "piano", drumz: "drum", producez: "instrumental production", violinz: "violin",
                        flutez: "flute", saxz: "saxophone", clarinetz: "clarinet", trumpetz: "trumpet", songz: "song", dancez: "dance", actz: "acting", mimez: "mime" };
  usePageTitle(`Free AI ${SEARCH_NOUN[appKey] || "music"} feedback — get your take scored`,
               `Upload or record a ${SEARCH_NOUN[appKey] || "music"} take and an AI coach scores it out of 10, says what cost you points, and gives you a drill. Free, no account.`);
  // The card for THIS take, minted by the server from the coach's own answer.
  const [cardUrl, setCardUrl] = useState("");
  const [doors, setDoors] = useState(FALLBACK);
  // Whether the answer above is the server's or the fallback's. `try_view`
  // waits for it: firing on the fallback and again on the real list would
  // count one visitor twice and, on a door the fallback doesn't know, count
  // them at the wrong door first.
  const [doorsLoaded, setDoorsLoaded] = useState(false);
  // Until the server's list has answered, trust the address: the two-door fallback would flip
  // /try/guitarz to SingZ for the moment before it loaded (and mount the wrong coach's recorder).
  const known = !doorsLoaded || doors.some((d) => d.app_key === appKey);
  const app = known ? appKey : "singz";
  const label = doors.find((d) => d.app_key === app)?.label || "SingZ";
  const [scored, setScored] = useState(false);
  const [heard, setHeard] = useState({ blob: null, name: "" });   // what is in the recorder, for Inspiration
  const [score, setScore] = useState(null);
  const [exact, setExact] = useState(null);
  // "Beat my score": a share card's link carries its token (?beat=). Somebody
  // opening it is being dared, and the comparison is the card's own number — read
  // from the server's record of it, never from the URL — against theirs.
  const [target, setTarget] = useState(null);
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("beat");
    if (!token) return;
    api(`/api/economy/scores/${encodeURIComponent(token)}/`, { auth: false })
      .then((d) => { if (!d.progress) setTarget(d); }).catch(() => {});
  }, []);
  const [shared, setShared] = useState("");
  // The take's claim token and the server's email offer, for RetakeRemind.
  const [remind, setRemind] = useState(null);
  // The server's own sentence for how long a trial take waits to be claimed
  // ("Sign up within N days…") — the join card used to type "30 days" itself.
  const [claimHint, setClaimHint] = useState("");
  const [bossTakeReady, setBossTakeReady] = useState(false);
  const [stats, setStats] = useState(null);
  const [tiers, setTiers] = useState(null);
  const [tierInfo, setTierInfo] = useState(null);   // the whole /tiers/ answer: the value panel's only source
  const [previous, setPrevious] = useState(null);   // the change since this browser's first take
  const [takesLeft, setTakesLeft] = useState(0);
  const [round, setRound] = useState(0);            // a new key = a fresh recorder for the second take

  useEffect(() => {
    let on = true;
    api("/api/economy/trialdoorz/", { auth: false })
      .then((d) => { if (on && d?.doors?.length) setDoors(d.doors); })
      .catch(() => {})
      // Loaded either way: a failed fetch leaves the two fallback doors open,
      // and a visit that goes unmeasured because a side request 404'd is a
      // visit this funnel would have to explain later.
      .finally(() => on && setDoorsLoaded(true));
    return () => { on = false; };
  }, []);

  useEffect(() => {
    let on = true;
    // /api/trial/public/stats/ is not where this is mounted — it 404'd on
    // every visit since it shipped, and the 404 was swallowed below, so the
    // panel simply never appeared and nothing said why.
    api("/api/economy/trial/public/stats/?days=30", { auth: false })
      // `enough` is what the server sends; this waited on `headline`, which it
      // never has, so the panel could not render even past the threshold.
      .then((d) => { if (on && d && "enough" in d) setStats(d); })
      .catch(() => {})
      // Failed fetch does not render error: a stats panel that silently fails
      // is better than one that blocks or screams about an API problem.
      .finally(() => {});
    return () => { on = false; };
  }, []);

  useEffect(() => {
    let on = true;
    api("/api/economy/tiers/", { auth: false })
      .then((d) => { if (on && d?.tiers) { setTiers(d.tiers); setTierInfo(d); } })
      .catch(() => {})
      .finally(() => {});
    return () => { on = false; };
  }, []);

  // Fired once the door list is known, so an unknown /try/<key> is counted as
  // the door it actually opened rather than as one that does not exist.
  useEffect(() => { if (doorsLoaded) track("try_view", { app_key: app }); }, [app, doorsLoaded]);
  // Was anybody actually there? One row, the first time a real finger, wheel or
  // key touches this page. 156 browsers opened the trial and 1 pressed anything;
  // without this a person who looked and left and a link preview nobody was
  // behind are the same row, and they need opposite fixes. `isTrusted` is false
  // for an event a script made up, so a page that scrolls itself is not a person.
  useEffect(() => {
    if (!doorsLoaded) return undefined;
    const kinds = { pointerdown: "tap", touchstart: "tap", scroll: "scroll", keydown: "key" };
    let done = false;
    const stop = () => Object.keys(kinds).forEach((k) => window.removeEventListener(k, on, true));
    function on(e) {
      if (done || !e.isTrusted) return;
      done = true;
      stop();
      track("try_engage", { app_key: app, how: kinds[e.type] });
    }
    Object.keys(kinds).forEach((k) => window.addEventListener(k, on, { capture: true, passive: true }));
    return stop;
    // Once per visit to the page, not once per door switched to.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doorsLoaded]);
  // The coach somebody came in through is their first app: it leads "Your apps", and a visitor
  // who joins from here lands back on it instead of the generic home screen (yourApps.js).
  const { user } = useAuth();
  useEffect(() => {
    if (!doorsLoaded) return;
    addSeeds([app]);
    if (!user && app !== "bodiez") setLanding(`/${app.endsWith("z") ? app.slice(0, -1) : app}`);
  }, [app, doorsLoaded, user]);

  const freeDaily = Number(tiers?.find?.((t) => t.key === "free")?.daily_prompts) || 0;

  function keep(result) {
    if (!result) return;
    // The token and the score are separate things. Gating on the token meant
    // a take that scored fine but came back without one showed the visitor
    // nothing at all — no offer to keep it, and no way to share it.
    if (result.claim_token) {
      try {
        localStorage.setItem(TRIAL_TOKEN_KEY, result.claim_token);
        localStorage.setItem(TRIAL_APP_KEY, app);
      } catch {
        /* no storage → they can still sign up, they just lose the take */
      }
    }
    if (result.score != null) setScore(result.score);
    if (result.claim_hint) setClaimHint(result.claim_hint);
    if (typeof result.score_exact === "number") setExact(result.score_exact);
    if (result.share_url) setCardUrl(`${window.location.origin}${result.share_url}`);
    if (result.remind && result.claim_token) setRemind({ ...result.remind, token: result.claim_token });
    setPrevious(result.previous || null);
    setTakesLeft(Number(result.takes_left) || 0);
    setScored(true);
  }

  // The whole viral loop, such as it is: somebody gets a number they're proud
  // of and currently has nowhere to put it. The share carries a link back to
  // this exact door — the free one, no account — because sending a stranger
  // to a signup form is how you waste a recommendation.
  // The score card when there is one (it previews the score everywhere it is
  // pasted); the plain door otherwise.
  const shareUrl = cardUrl || `${window.location.origin}/try/${app}`;
  const verdictVs = target && score != null ? beatVerdict({ mine: exact ?? score, theirs: target.shown || target.score, who: target.username }) : null;
  const shareText = verdictVs?.won
    ? `I beat ${target.username ? `@${target.username}'s ` : "that "}${target.shown || target.score} on the AI coach — ${exact ?? score}/10 🔥 Think you can beat me? Get yours scored free:`
    : score != null
    ? `I scored ${score}/10 on my ${label} take 🎤 — real AI coach, free, no account. Get yours scored:`
    : `Got my ${label} take scored free by an AI coach 🎤 — no account needed. Try it:`;

  async function share() {
    // Only ever count a share that actually went out. navigator.share
    // rejects with AbortError when somebody opens the sheet and backs out,
    // and counting that would inflate the one number that tells us whether
    // this loop works at all.
    try {
      if (navigator.share) {
        await navigator.share({ title: "Music ConnectZ", text: shareText, url: shareUrl });
        setShared("Shared — thanks for passing it on.");
      } else {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
        setShared("Copied — paste it anywhere.");
      }
      track("try_shared", { app_key: app });
    } catch {
      // Cancelled, or a browser that allows neither. Say nothing: a share
      // somebody backed out of is not an error they need told about.
    }
  }

  return (
    <div className="mx-auto min-h-screen max-w-2xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <img src={LOGO} alt="Music ConnectZ" className="h-9 w-9 rounded-xl shadow-neon" />
          <span className="font-display text-lg font-extrabold tracking-tight">Music ConnectZ</span>
        </Link>
        <Link to="/login" className="text-sm text-white/60 hover:text-white">Sign in</Link>
      </header>

      {/* Only when the server says the door is there. */}
      {app !== "songz" && doors.some((d) => d.app_key === "songz") && <SongZCta />}

      <div className="mb-4">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-white">
          {app === "songz" ? "Your best song, scored — free" : "One take scored — free, instantly"}
        </h1>
        {/* Two lines, not six: on a phone the long version and three rows of door
            pills filled the first screen, and the recorder started below it. */}
        <p className="mt-1 text-sm text-white/55">
          {app === "songz" ? "Upload the whole song." : WATCHED[app] ? WATCHED[app].trial : "Upload or record 8–15 seconds."} The <Term k="ai_coach">AI coach</Term> our {label} members use
          {app === "songz" ? " scores the song and everybody on it, and shows what one change would do." : " scores it out of 10 and says what to fix."} No account.
        </p>
        {/* Every door, not the two that were linked. A drummer who lands on
            a page offering "SingZ or RapZ" correctly concludes this place is
            not for drummers — and DrumZ has scored drum takes the whole
            time. */}
        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [&>*]:shrink-0 sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Pick your coach">
          {doors.map((d) => (
            <Link key={d.app_key} to={`/try/${d.app_key}`}
                  title={d.coach ? `Scored by the ${d.coach}` : undefined}
                  className={`pill ${d.app_key === app ? "pill-on" : "hover:text-white"}`}>
              {d.label}
            </Link>
          ))}
          {/* Not one of these instruments — no audio, no model, so it isn't in
              `doors` and doesn't belong mixed into a list that's otherwise
              "scored by the coach". Its own pill, same reachability rule as
              the rest of this list: a door nothing links to is a door no
              visitor can find. */}
          <Link to="/try/bodiez" className="pill hover:text-white">Lift a set — BodieZ</Link>
        </div>
      </div>

      {target && !scored && (
        <p className="mb-3 rounded-lg border border-mcz-gold/30 bg-mcz-gold/10 px-3 py-2 text-center text-sm text-mcz-gold">
          🏁 {target.username ? `@${target.username}` : "Somebody"} scored <b>{target.shown || target.score}</b> on this. Think you can beat it? Take yours below — free, no account.
        </p>
      )}

      {/* The recorder comes FIRST. It sat under the full pricing table —
          ~1,200px down on a phone — on the page a visitor opened to get a
          free score. Pricing follows the score, where it is an answer. */}
      {!bossTakeReady && (
        <div className="mb-4 flex items-center justify-center rounded-lg border border-white/10 bg-white/5 py-8">
          <Loader2 className="mr-2 animate-spin text-cyan-300" size={18} />
          {/* Not "Checking mic access" — nothing here touches the mic. This
              waits on the coach's own price and rubric, and saying otherwise
              puts a permission prompt in somebody's head before there is one. */}
          <span className="text-sm text-white/60">Loading the coach…</span>
        </div>
      )}

      <div id="trial-recorder" className={bossTakeReady ? "" : "hidden"}>
        <BossTake key={round} appKey={app} trial onResult={keep} onReady={() => setBossTakeReady(true)}
                  onTake={(blob, name) => setHeard({ blob, name })} />
      </div>

      {!scored && bossTakeReady && !WATCHED[app] && (
        <TrialInspiration appKey={app} take={heard.blob} takeName={heard.name}
                          onSpent={(d) => setTakesLeft(Number(d.takes_left) || 0)} />
      )}

      {!scored && (
        <p className="mt-4 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-3 text-[13px] text-white/75">
          {/* The SHAPE of an answer, not somebody's real take. */}
          <span className="font-semibold text-cyan-300">What comes back: </span>
          {app === "songz"
            ? "a score out of 10 for the song and for every voice and instrument on it, what's working, and what if you changed one thing — e.g. “Opening from 5 to 8 takes the song from 7.6 to 7.8.”"
            : `a score out of 10, what cost you the rest, and one drill to run next — e.g. “7/10 — ${WATCHED[app] ? WATCHED[app].eg : "pitch is solid, breath control cost you 2"}.”`}
        </p>
      )}

      {scored && verdictVs && (
        <p className={`mt-4 rounded-lg border px-3 py-2 text-center text-sm font-semibold ${verdictVs.won ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" : "border-white/15 bg-white/5 text-white/80"}`}>
          {verdictVs.text}
        </p>
      )}

      {scored && (
        <>
          <div className="mt-4 rounded-xl border border-mcz-ember/30 bg-mcz-ember/10 p-4 text-center text-sm">
            {/* The reason to join, right where the score is: this take kept, and the
                daily number of scored takes an account gives — both the server's. */}
            <p className="mb-1 font-display text-base font-bold text-white">Keep this score — the account is free.</p>
            <p className="mb-3 text-white/80">
              {claimHint || "Join and this take is saved to your account."}
              {freeDaily > 0 && <> You also get <span className="font-semibold text-emerald-300">{freeDaily} scored takes every day</span> from the same coach, and your drill and progress.</>}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Link to="/register" className="re-btn !w-auto px-5">
                Keep this take — join free
              </Link>
              {/* The label names the number that's going out, so nobody
                  discovers what they shared by sharing it. */}
              <button type="button" onClick={share} className="re-btn re-btn-cyan !w-auto px-5">
                <Share2 size={15} />
                {score != null ? `Share your ${score}/10` : "Share this"}
              </button>
            </div>
            {shared && <p className="mt-2 text-[11px] text-emerald-300">{shared}</p>}
          </div>

          <RetakeRemind claimToken={remind?.token} remind={remind} appKey={app} />

          <div className="mt-6">
            <TrialToUpgradePrompt info={tierInfo} previous={previous} takesLeft={takesLeft}
              onAgain={() => {
                setRound((n) => n + 1);
                requestAnimationFrame(() => document.getElementById("trial-recorder")?.scrollIntoView({ behavior: "smooth" }));
              }} />
          </div>

</>
      )}
      {/* Counts, never rates.
        *
        * This panel used to render the JOIN FUNNEL'S three conversion rates —
        * under the heading "What members do", on the door, to the stranger
        * standing in the funnel. At the numbers that produced it that read
        * "Tried → Scored 5%" and "Scored → Registered 0%": a measurement of
        * how well OUR door works, presented as a reason to walk through it.
        * The three rates belong in FunnelZ, where the owner reads them, and
        * FunnelZ already has them.
        *
        * `enough` is the server's call, not a threshold kept over here. Below
        * it nothing renders at all — "3 takes scored" is worse than silence,
        * which is the same rule the funnel's own `pct: null` follows. */}
      {stats?.enough && (
        <div className="mb-6 rounded-xl border border-emerald-300/20 bg-emerald-300/5 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            Already happening here
          </p>
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-white/75">Takes scored</span>
              <span className="text-emerald-300">{stats.takes_scored.toLocaleString()}</span>
            </div>
            {stats.takes_scored_window > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-white/75">In the last {stats.days} days</span>
                <span className="text-emerald-300">{stats.takes_scored_window.toLocaleString()}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-white/75">Instruments with a coach</span>
              <span className="text-emerald-300">{stats.doors}</span>
            </div>
          </div>
        </div>
      )}

      {tiers && !HIDE_PURCHASES() && (
        <div className="mt-8">
          <style>{`
            @keyframes statz-pulse {
              0%, 100% { box-shadow: 0 0 20px rgba(255, 165, 0, 0.3), inset 0 0 20px rgba(255, 165, 0, 0.1); }
              50% { box-shadow: 0 0 30px rgba(255, 165, 0, 0.5), inset 0 0 30px rgba(255, 165, 0, 0.2); }
            }
            .statz-glow {
              animation: statz-pulse 2.5s ease-in-out infinite;
            }
          `}</style>
          <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wider text-white/50">
            All membership tiers
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {tiers.map((tier) => (
              <div key={tier.key} className={`rounded-xl border p-3 ${
                tier.key === "statz"
                  ? "border-mcz-gold/30 bg-mcz-gold/5 statz-glow"
                  : tier.key === "premium"
                  ? "border-emerald-300/20 bg-emerald-300/5"
                  : "border-white/10 bg-white/5"
              }`}>
                <div className="flex items-start justify-between mb-2">
                  <img
                    src={`/icons/tier_${tier.key}-64.png`}
                    alt={tier.label}
                    className="h-8 w-8"
                    width={32} height={32} loading="lazy" decoding="async"
                  />
                  {tier.key === "statz" && tier.founding && (
                    <span className="text-[10px] font-bold text-mcz-gold bg-mcz-gold/20 px-2 py-1 rounded">
                      🔥 Founding 50
                    </span>
                  )}
                </div>
                <p className={`mb-2 font-semibold ${
                  tier.key === "statz"
                    ? "text-mcz-gold"
                    : tier.key === "premium"
                    ? "text-emerald-300"
                    : "text-white"
                }`}>
                  {tier.label}
                </p>
                <ul className="space-y-1 text-[11px] text-white/75">
                  <li>✓ Scored takes: {perDay(tier.daily_prompts)}</li>
                  <li>✓ Upload: {mb(tier.upload_mb)}</li>
                  <li>✓ Storage: {mb(tier.storage_mb)}</li>

                  {/* Founding pricing for StatZ */}
                  {tier.key === "statz" && tier.founding && (
                    <>
                      <li className="mt-3 pt-2 border-t border-mcz-gold/20">
                        <div className="space-y-1">
                          <div className="font-semibold text-mcz-gold text-[10px] uppercase">Lifetime:</div>
                          <div className="text-emerald-300 font-bold">${(tier.founding.lifetime_cents / 100).toFixed(0)}</div>
                          <div className="font-semibold text-mcz-gold text-[10px] uppercase mt-1">Yearly:</div>
                          <div className="text-emerald-300 font-bold">${(tier.founding.year_cents / 100).toFixed(0)}/yr</div>
                          <div className="font-semibold text-mcz-gold text-[10px] uppercase mt-1">Monthly:</div>
                          <div className="text-emerald-300 font-bold">${(tier.founding.month_cents / 100).toFixed(2)}/mo</div>
                        </div>
                      </li>
                      {tier.founding.remaining > 0 && (
                        <li className="mt-2 pt-2 border-t border-mcz-gold/20 text-mcz-gold font-semibold text-[10px]">
                          ⚡ {tier.founding.remaining} seats left
                          {tier.founding.remaining <= 10 && <span className="block text-[9px] mt-1 text-mcz-ember">Act fast — running out!</span>}
                        </li>
                      )}
                      {tier.founding.sold_out && (
                        <li className="mt-2 pt-2 border-t border-mcz-gold/20 text-mcz-ember font-semibold text-[10px]">
                          ✗ Sold out
                        </li>
                      )}
                      <li className="mt-2 text-[9px] text-white/50 italic">Regular: ${(tier.price_cents / 100).toFixed(2)}/mo</li>
                    </>
                  )}

                  {/* Regular pricing for Free and Premium */}
                  {tier.key !== "statz" && tier.price_cents > 0 && (
                    <li className="mt-2 pt-2 border-t border-white/10 text-emerald-300">
                      ${(tier.price_cents / 100).toFixed(2)}/mo
                    </li>
                  )}
                  {tier.key === "free" && (
                    <li className="mt-2 text-white/60 italic">Get started free</li>
                  )}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="mt-8 text-center text-sm text-white/60" hidden={HIDE_PURCHASES()}>
        Curious what else is here?{" "}
        <Link to="/guide" className="text-white/80 underline hover:text-white">See every app on Music ConnectZ</Link>
        {!STANDALONE && (
          <>
            {" · "}
            <a href="/blueprint/musicconnectz-blueprint.docx" download
               className="text-white/80 underline hover:text-white">Read the blueprint</a>
          </>
        )}
      </p>
    </div>
  );
}
