import AppText from "./AppText.jsx";
import { useFirstTouch } from "./useFirstTouch.js";
import { useEffect, useState } from "react";
import { GLOSSARY } from "./glossary.js";
import { Link } from "react-router-dom";
import { Compass, Download, Mic2, Music4, Sparkles, Star, Timer, Users2 } from "lucide-react";
import { api } from "./api.js";
import { track } from "./track.js";
import { inPlay } from "./playApp.js";
import { HIDE_PURCHASES } from "./platform.js";
import DownloadTile, { AabLink } from "./components/DownloadTile.jsx";
import { recommendedBuild, aabOnDesktop } from "./downloadBuilds.js";
import { ENERGY, MONEY, PROMPTZ, SPINAZ, XP } from "./resources.js";
import { LOGO } from "./logo.js";
import { ExampleCard } from "./components/TrialExtras.jsx";
import { GuideList } from "./GuideList.jsx";
import { IconImg } from "./IconImg.jsx";

// One mark per glossary word, kept HERE and not in glossary.js: that list also
// feeds the <Term> tooltips, which print a definition inside a sentence, and an
// emoji in the middle of a sentence is not what this is for. The four resources
// read from resources.js — they are never retyped.
const GLOSSARY_EMOJI = {
  escrow: "🔒", median: "📊", royalty: "💸", partnerz: "🤝", spinaz: SPINAZ,
  promptz: PROMPTZ, energy: ENERGY, ai_coach: "🤖", planner: "🗓️", statz: XP, dispute: "⚖️",
};

const usd = (cents) => `$${((cents || 0) / 100).toFixed(2)}`;

// Real tier prices, read the same way Register.jsx and the BodieZ trial
// result screen already do — never typed into this page. The signup screen
// was the tenth place a tier number lived once; a landing page is the
// eleventh, and the fix is the same one: fetch it, or render nothing.
function useTiers() {
  const [tiers, setTiers] = useState(null);
  useEffect(() => {
    let on = true;
    api("/api/economy/tiers/", { auth: false }).then((d) => on && setTiers(d)).catch(() => {});
    return () => { on = false; };
  }, []);
  return tiers;
}

// The logged-out homepage.
//
// Before this existed, "/" sent anyone without a session straight to /login —
// "Welcome back, log in with your username, email, or phone." — which is a
// screen for a RETURNING member, shown first to everybody who has never heard
// of this place. The SEO meta on index.html promises "Free scored take, no
// account needed"; nothing on the page anyone actually landed on delivered
// it. /try (a real scored take, no account) already existed and already
// worked — it just wasn't linked from the one URL that gets shared, indexed,
// and clicked. This page's only job is to make that promise true on arrival
// and hand the visitor the one link that keeps it.
// Focus mode (src/focus.js): the coach is the product, so these sell the
// coach. Collabs, payouts and the marketplaces are still in the app, but a
// stranger arriving to an empty two-sided room learns nobody's here.
const FEATURES = [
  { Icon: Mic2, title: "🎧 An AI coach that actually listens",
    body: "👂 Not a form-completeness score. It hears the take and scores pitch, timing and delivery — the same rubric every time, so the number means something." },
  { Icon: Star, title: "📈 Watch the number move",
    body: "🔁 Every take is kept. Send the same one again next week and see which part got better — that's the whole point of a coach." },
  { Icon: Music4, title: "🎸 Every instrument on its own terms",
    body: "🎯 Each coach scores what that instrument actually asks of you — a drummer isn't marked on breath. Pick yours above to see its scores." },
  { Icon: Users2, title: "🤝 Challenge a friend",
    body: "🏆 Share your score card and dare them to beat it. Same take, same rubric, no arguing about who's better." },
];


// Songs first (Corey's call). Every other door keeps the server's order.
const songsFirst = (doors) => [...doors].sort((a, b) => (b.app_key === "songz") - (a.app_key === "songz"));

// What somebody makes, in the word they would use. The pictures are the button: one tap and they are at that coach's free take.
const SAY = { songz: "A song", singz: "Singing", rapz: "Rap", producez: "Beats", guitarz: "Guitar", bassz: "Bass", keyz: "Piano", drumz: "Drums", violinz: "Violin", flutez: "Flute", saxz: "Sax", clarinetz: "Clarinet", trumpetz: "Trumpet", dancez: "Dance", actz: "Acting", mimez: "Mime" };
const LEAD = ["songz", "singz", "rapz", "producez", "guitarz"];
function Start({ coaches }) {
  const [all, setAll] = useState(false);
  const rank = (c) => { const i = LEAD.indexOf(c.app_key); return i < 0 ? 99 : i; };
  // Two doors are always there, so a slow or failed list never leaves the first screen without its button.
  const list = coaches.length ? [...coaches].sort((a, b) => rank(a) - rank(b)) : [{ app_key: "songz" }, { app_key: "singz" }, { app_key: "rapz" }];
  const shown = all || list.length <= 6 ? list : list.slice(0, 5);
  const tile = "flex min-h-[6.25rem] flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/20 bg-white/[0.05] p-2 text-sm font-bold text-white transition hover:border-mcz-pink hover:bg-mcz-pink/10 active:scale-95";
  return (
    <div className="mt-5" data-tour="landing-start">
      <p className="mb-3 font-semibold text-white">What have you got?</p>
      <div className="mx-auto grid max-w-md grid-cols-3 gap-2.5">
        {shown.map((c) => (
          <Link key={c.app_key} to={`/try/${c.app_key}`} onClick={() => track("landing_cta", { at: "hero" })} className={tile}>
            <IconImg icon={`${c.app_key}.png`} link={false} alt="" className="h-14 w-14 rounded-xl object-cover" />{SAY[c.app_key] || c.label || c.app_key}
          </Link>
        ))}
        {shown.length < list.length && <button type="button" className={tile} onClick={() => setAll(true)}><span className="text-2xl leading-none" aria-hidden="true">+</span>More</button>}
      </div>
      <p className="mt-3 text-sm text-emerald-300">Free. No account. Record it or send a file.</p>
    </div>
  );
}

/** Every door a stranger can walk through, in order of how much it asks.
 *
 * The funnel's own numbers set this order: 103 arrived, 13 opened the
 * recorder, 1 got a score. The 87% did not decline a coaching session — they
 * declined a microphone, from a site they had never heard of, usually on a
 * phone, before being given anything. One door with a high floor is not a
 * funnel, it is a filter.
 *
 * So the test goes first (nothing to allow, ~90 seconds, ends knowing
 * something about YOU, which is the part that actually converts), the coaches
 * sit in the middle as the payoff, and the two pure-client tools are last —
 * free forever, useful to a stranger, and cheap to us because they never
 * touch the server.
 */
function TrialDoors({ coaches }) {
  // Whole class strings, never `text-${accent}`. Tailwind's JIT scans source
  // for complete names, so an interpolated one is never emitted and the icon
  // silently renders in the inherited colour — a build that "passes" and a
  // design that quietly doesn't.
  const Card = ({ to, Icon, title, blurb, floor, ring, tint }) => (
    <Link to={to} className={`re-card block text-left transition ${ring}`}
          onClick={to === "/try" ? () => track("landing_cta", { at: "doors" }) : undefined}>
      <div className="flex items-start gap-3">
        <Icon size={18} className={`mt-0.5 shrink-0 ${tint}`} />
        <div className="min-w-0">
          <p className="text-sm font-bold text-white">{title}</p>
          <p className="mt-1 text-[12px] leading-relaxed text-white/55">{blurb}</p>
          {/* What it asks of you, before you press it. */}
          <p className="mt-1.5 text-[11px] text-emerald-300">{floor}</p>
        </div>
      </div>
    </Link>
  );
  return (
    <div className="mt-8">
      <p className="mb-3 text-center text-xs font-semibold uppercase tracking-widest text-white/60">
        🚪 Try it without an account
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Card to="/test" Icon={Compass} ring="hover:border-mcz-cyan/50" tint="text-mcz-cyan"
              title="🧭 What kind of collaborator are you?"
              blurb="✍️ Sixteen statements about how you actually work. Four letters back, and people can find you by them."
              floor="✅ Free · no account · ~90 seconds · nothing to allow" />
        <Card to="/try" Icon={Mic2} ring="hover:border-mcz-pink/50" tint="text-mcz-pink"
              title="🎤 Get one take scored"
              blurb={<AppText text={coaches.length > 2
                ? `🤖 A real AI coach marks it out of 10 and tells you what cost you the rest. Record it or upload a clip. ${coaches.map((c) => c.label).join(", ")}.`
                : "🤖 A real AI coach marks it out of 10 and tells you what cost you the rest. Record it or upload a clip."} />}
              floor="✅ Free · no account · needs a mic, or upload a clip" />
        <Card to="/tool/metz" Icon={Timer} ring="hover:border-mcz-gold/50" tint="text-mcz-gold"
              title="🥁 MetZ — metronome"
              blurb="⏱️ Tempo, time signature, subdivisions. Runs in the browser and never phones home."
              floor="✅ Free forever · no account" />
        <Card to="/tool/chordz" Icon={Music4} ring="hover:border-mcz-purple/50" tint="text-mcz-purple"
              title="🎹 ChordZ — chords and progressions"
              blurb="👂 Voicings and progressions you can hear. Also entirely in the browser."
              floor="✅ Free forever · no account" />
      </div>
      {/* Every coach's own trial, one link each — the card above opens only the first. */}
      <nav aria-label="Try a coach free" className="mt-3 flex flex-wrap justify-center gap-1.5" data-tour="landing-coach-trials">
        {[...coaches, { app_key: "bodiez", label: "BodieZ" }].map((c) => (
          <Link key={c.app_key} to={`/try/${c.app_key}`} onClick={() => track("landing_cta", { at: "doors" })}
                className="pill inline-flex items-center gap-1.5 !py-1 !pl-1 text-[11px] hover:text-white">
            <IconImg icon={`${c.app_key}.png`} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
            {c.label} <span className="text-emerald-300">free trial</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

/** What a musician already does, beside what this does that none of it can.
 *
 * Corey's read of the funnel: of 103 who landed, 90 left before trying anything — not
 * because the trial was hard, but because nothing on the page named a use their
 * routine (record on the phone, post it, ask a friend) does not already cover. So the
 * comparison is the first thing under the headline, and its left column is the
 * routine they have, in their words, not a straw man.
 *
 * Every right-hand claim is what the coach actually returns: a score with a reason per
 * dimension, the fix and a drill, the same dimensions on every take. The dimensions
 * are the server's (`/trialdoorz/`, per instrument), picked by tapping an instrument,
 * so a drummer reads drum words. The button lands on that instrument's own door.
 */
function Compare({ coaches }) {
  const [pick, setPick] = useState("");
  const door = coaches.find((c) => c.app_key === pick) || coaches[0] || null;
  const dims = (door?.scores || []).slice(0, 5);
  const rows = [
    ["📣 Post it and hope someone says something useful",
     <>📊 A score out of 10 in about a minute{dims.length > 0 && <> — on <span className="text-white">{dims.join(", ")}</span></>}, each with the reason</>],
    ["🙌 “Sounds fire 🔥” from friends",
     "🛠️ The one thing to fix next, and a drill for it"],
    ["🤷 No way to tell if you're actually getting better",
     "📈 The same scores on every take, so you watch them move (a free account keeps them)"],
    ["📅 Book a lesson, pay for it, wait for the slot",
     "🎁 Your first take is free, with no account"],
  ];
  return (
    <div className="mt-6 text-left" data-tour="landing-compare">
      <p className="mb-2 text-center text-xs font-semibold uppercase tracking-widest text-white/60">
        🔀 What you do now → what this does
      </p>
      {coaches.length > 1 && (
        <div className="mb-3 flex flex-wrap justify-center gap-1.5" role="group" aria-label="Your instrument">
          {coaches.map((c) => (
            <button key={c.app_key} type="button" onClick={() => setPick(c.app_key)}
                    aria-pressed={door?.app_key === c.app_key}
                    className={`pill inline-flex items-center gap-1.5 !py-1 !pl-1 text-[11px] ${door?.app_key === c.app_key ? "!border-mcz-cyan !text-mcz-cyan" : ""}`}>
              <IconImg icon={`${c.app_key}.png`} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
              {c.label}
            </button>
          ))}
        </div>
      )}
      <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/10">
        {rows.map(([now, here], i) => (
          <div key={i} className="grid gap-1 p-3 sm:grid-cols-2 sm:gap-4">
            <p className="text-[13px] text-white/60"><span className="sm:hidden text-white/30">Now: </span>{now}</p>
            <p className="text-[13px] text-emerald-200"><span className="sm:hidden text-emerald-300/70">Here: </span>{here}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 text-center">
        <Link to={door ? `/try/${door.app_key}` : "/try"} onClick={() => track("landing_cta", { at: "compare" })}
              className="neon-btn-primary !w-auto px-8 py-4 text-base">
          🎤 Score my {door ? door.label : ""} take <span className="ml-1 text-emerald-300">Free · no account</span>
        </Link>
      </div>
    </div>
  );
}

// StatZ is the focal upgrade — flashing ring, biggest type on the page after
// the headline — because it's the one that answers the question every trial
// door above just raised: "does any of this survive?" The coaches' claim
// token already carries a scored take into the account. StatZ is what turns
// "one free take" into "every take, forever" — which is
// the actual gain, stated up front, per the cost/gain rule.
//
// Free/Premium sits BELOW it, deliberately smaller and unstyled — plain
// links, no card, no color. Not because they don't matter (a free account is
// still the thing that claims a trial), but because a page that flashes two
// things at once teaches a visitor to ignore the flashing. One focal point.
function UpgradeCTAs({ tiers }) {
  if (!tiers) return null;
  const statz = tiers.tiers?.find((t) => t.key === "statz");
  if (!statz || HIDE_PURCHASES()) return null;
  const founding = statz.founding;

  return (
    <div className="mt-8 space-y-3">
      <Link
        to="/register?tier=statz"
        className="group relative block overflow-hidden rounded-2xl border-2 border-mcz-cyan/60 bg-gradient-to-br from-mcz-cyan/15 via-fuchsia-500/10 to-transparent p-5 text-center shadow-neon transition hover:border-mcz-cyan"
      >
        {/* The flashing cue — a pulsing ring behind the card, never on the
            price itself, so the number stays readable while the attention
            cue moves. */}
        <span className="pointer-events-none absolute inset-0 animate-pulse rounded-2xl ring-2 ring-mcz-cyan/40" />
        <span className="relative mb-2 inline-flex items-center gap-1.5 rounded-full bg-mcz-cyan/20 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-mcz-cyan">
          <Sparkles size={12} className="animate-pulse" /> StatZ
        </span>
        <p className="relative font-display text-lg font-extrabold text-white sm:text-xl">
          🗂️ Keep everything you just tried — every take, permanently
        </p>
        <p className="relative mx-auto mt-1.5 max-w-md text-[12px] text-white/60">
          💾 Every scored take claims into your coach history, so you can see it move. StatZ is the tier built for someone who's
          already building something here.
        </p>
        <p className="relative mt-3 text-2xl font-extrabold text-mcz-cyan">
          {usd(statz.price_cents)} {MONEY}<span className="text-sm text-white/50">/mo</span>
        </p>
        {founding && !founding.sold_out && (
          <>
            {/* The founding rate per month, on the card before anything is pressed: it is the reason to upgrade now
                (it is lower) and the reason to stay (it is kept for as long as the subscription runs). */}
            {founding.month_cents > 0 && (
              <p className="relative mt-2 text-base font-extrabold text-mcz-ember">
                🎟️ Founding 50: {usd(founding.month_cents)} {MONEY}<span className="text-xs font-semibold text-white/60">/mo</span>
                {founding.month_cents < statz.price_cents && (
                  <span className="ml-1.5 text-xs font-semibold text-white/50 line-through">{usd(statz.price_cents)}</span>
                )}
              </p>
            )}
            {founding.month_cents > 0 && (
              <p className="relative mt-0.5 text-[11px] text-white/60">
                Keep that rate as long as you stay — we never raise it underneath you.
              </p>
            )}
            <p className="relative mt-1 text-xs font-semibold text-mcz-ember">
              🎟️ or {usd(founding.lifetime_cents)} {MONEY} lifetime — {founding.remaining} founding seats left
            </p>
          </>
        )}
      </Link>

      <p className="text-center text-xs text-white/55">
        🆓 Prefer to start free? <Link to="/register" className="text-white/55 underline hover:text-white">Create a free account</Link>
        {" "}— <Link to="/register?tier=premium" className="text-white/55 underline hover:text-white">or Premium</Link>, upgrade whenever.
      </p>
    </div>
  );
}

export default function Landing() {
  const tiers = useTiers();
  // The coaches come from the server, so a new instrument reaches the front
  // door without anybody editing this page — the same list /try renders.
  const [coaches, setCoaches] = useState([]);
  useEffect(() => {
    let on = true;
    api("/api/economy/trialdoorz/", { auth: false })
      .then((d) => on && Array.isArray(d?.doors) && setCoaches(d.doors))
      .catch(() => {});
    return () => { on = false; };
  }, []);
  useEffect(() => { track("landing_view"); }, []);
  useFirstTouch((how) => track("land_engage", { how }));
  // A real scored take, shown before anything is asked of the visitor: the owner's own kept take on the lead coach,
  // scored by the same coach they would get. Never an invented card; no example means nothing renders.
  const [example, setExample] = useState(null);
  const leadKey = coaches[0]?.app_key || "singz";
  useEffect(() => {
    let on = true;
    api(`/api/${leadKey}/trial/`, { auth: false })
      .then((d) => on && setExample(d?.example || null))
      .catch(() => {});
    return () => { on = false; };
  }, [leadKey]);
  const build = recommendedBuild();
  return (
    <div className="mx-auto min-h-screen max-w-3xl px-5 py-6 sm:py-10">
      <header className="mb-5 flex items-center gap-3">
        <img src={LOGO} alt="Music ConnectZ" className="h-11 w-11 shrink-0 rounded-xl shadow-neon" />
        <span className="min-w-0 font-display text-lg font-extrabold tracking-tight [overflow-wrap:anywhere]">MusicConnectZ.Net</span>
        <Link to="/login" className="ml-auto mr-14 shrink-0 text-sm text-white/60 hover:text-white">Log in</Link>
      </header>

      <div className="neon-frame px-4 py-6 text-center sm:p-10">
        {/* No member count here. Corey's call: visitors are never shown it —
            a small true number reads as an empty room to somebody deciding
            whether to join. Members see it in the app header. The endpoint is
            members-only too (PublicStatsView). */}
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Get your take scored out of 10.<br className="hidden sm:block" /> Free, in about a minute.
        </h1>
        <Start coaches={coaches} />
        <p className="mt-6 text-sm font-semibold text-mcz-cyan">Human-made, AI-scored.</p>
        <p className="text-[12px] text-white/65">You perform it. A real coach marks it and says what to fix.</p>
        {example && <div className="mx-auto mt-4 max-w-md"><ExampleCard example={example} title="See a real scored take first" /></div>}
        {/* No instrument line here: the comparison's instrument buttons are the
            server's list and the choice at once. A typed line said seven for as long
            as eleven coaches existed. */}
        {/* The comparison carries what the old sub-paragraph said, per instrument. */}
        {coaches.length > 0 && <Compare coaches={songsFirst(coaches)} />}

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-sm">
          <Link to="/register" className="re-link">Create a free account</Link>
          <span className="text-white/20">·</span>
          <Link to="/explore" className="text-white/55 hover:text-white">Browse members' work</Link>
          <span className="text-white/20">·</span>
          <Link to="/book" className="text-white/55 hover:text-white">Book summaries</Link>
          <span className="text-white/20">·</span>
          <Link to="/guide" className="text-white/55 hover:text-white">What's on Music ConnectZ</Link>
          <span className="text-white/20">·</span>
          <Link to="/login" className="text-white/55 hover:text-white">Already a member? Log in</Link>
          <span className="text-white/20">·</span>
          <a href="/support.html" className="text-white/55 hover:text-white">Support</a>
        </div>
      </div>

      <p className="mt-8 text-center text-sm text-white/70">✨ AI Coaching & Gamified👾 way to make professional💲 portfolio📑 of your music🎶 related work❓</p>
      <section className="mt-6 rounded-3xl border border-mcz-ember/40 bg-gradient-to-br from-mcz-ember/20 to-transparent p-6" aria-labelledby="studio-door" data-tour="landing-studio">
        <h2 id="studio-door" className="font-display text-2xl font-extrabold text-white sm:text-3xl">Record your voice. Hear it produced.</h2>
        <p className="mt-2 max-w-prose text-sm text-white/75">Sing or rap over a beat for a few seconds, then tap through pro vocal chains on your own take. It works in the browser on your phone. Join free if you want to keep it.</p>
        <Link to="/studio" onClick={() => track("landing_cta", { at: "studio" })} className="neon-btn-primary mt-4 !w-auto px-7 py-3.5">🎙️ Try the studio, no account</Link>
      </section>

      <TrialDoors coaches={songsFirst(coaches)} />

      <UpgradeCTAs tiers={tiers} />

      {/* Words a newcomer will not know, defined where they first arrive — escrow first, because
          "escrowed, so a stranger can take the first deal" is the sentence that sells CollabZ and
          means nothing to someone who has never heard the word. The list is glossary.js. */}
      <section aria-labelledby="words-we-use" className="mt-8 re-card">
        <h2 id="words-we-use" className="font-display text-lg font-extrabold text-white">📖 Words we use</h2>
        <dl className="mt-3 space-y-3">
          {GLOSSARY.map((g) => (
            <div key={g.key}>
              <dt className="text-sm font-bold text-white">{GLOSSARY_EMOJI[g.key] || "📖"} {g.word}</dt>
              <dd className="mt-0.5 text-[12px] leading-relaxed text-white/60">💡 {g.means}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {FEATURES.map(({ Icon, title, body }) => (
          <div key={title} className="re-card">
            <div className="flex items-start gap-3">
              <Icon size={18} className="mt-0.5 shrink-0 text-mcz-cyan" />
              <div>
                <p className="text-sm font-bold text-white">{title}</p>
                <p className="mt-1 text-[12px] leading-relaxed text-white/55">{body}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* What the platform is, before anyone signs up: the same guide as /guide, collapsed so the homepage
          keeps its first screen. Each app shows what it does and what it costs before you use it. */}
      <details className="mt-8 rounded-xl border border-white/10 bg-white/[0.03] p-4" hidden={inPlay()}>
        <summary className="cursor-pointer text-sm font-semibold text-white/85 hover:text-white">
          What's on Music ConnectZ: every app, what it does, what it costs
        </summary>
        <p className="mt-3 text-xs text-white/55">
          Tap any app to open it. The guide is the same one on its own page.
        </p>
        <div className="mt-4">
          <GuideList />
        </div>
      </details>

      {/* Free, no account needed — both builds load the live site, so they're
          always whatever the web app is, never a version behind it. Picks
          Android on an Android visitor rather than defaulting to Windows for
          everyone; SpecZ (inside the app) still lists every option. */}
      {build && (
      <a
        href={build.href}
        target="_blank"
        rel="noreferrer"
        className="mt-6 flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 text-sm transition hover:border-mcz-cyan/50"
      >
        <Download size={15} className="shrink-0 text-mcz-cyan" />
        <div>
          <span className="font-semibold text-white">
            {build.emoji} Download for {build.key === "android" ? "Android (.apk)" : "Windows (.exe)"}
          </span>
          <span className="ml-1.5 text-emerald-300">Free</span>
          <p className="mt-0.5 text-[11px] leading-relaxed text-white/60">
            ℹ️ {build.note} {build.key === "android"
              ? "You'll need to allow installs from this source."
              : "Unsigned build — SmartScreen: More info → Run anyway."}
          </p>
        </div>
      </a>
      )}
      {aabOnDesktop() && <AabLink />}
      <footer className="mt-8 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[13px] text-white/60">
        <a href="/support.html" className="re-link">Support</a>
        <a href="/privacy.html" className="re-link">Privacy</a>
        <a href="/terms.html" className="re-link">Terms</a>
      </footer>
    </div>
  );
}
