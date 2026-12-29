// BattleZ — a challenge, its entries, and a leaderboard.
//
// BattleZ has been in the tab bar since the app was written with no backend
// whatsoever behind it. It now has one, and it follows the same three rules as
// everything else here:
//
//   * the challenge and every entry carry the work in the PostZ format;
//   * who may enter is decided by the same five exclusive ranges search,
//     CollabZ and VenueZ use — one spec, so what the listing advertises and
//     what the door enforces cannot diverge;
//   * judging rides the shared RateZ item space, not a second rating system.
import Term from "../components/Term.jsx";
import LoadGate from "../components/LoadGate.jsx";
import { Price } from "../components/Price.jsx";
import { celebrateBattles, celebratePartnerz } from "../milestones.js";
import PartnerzMark from "../components/PartnerzMark.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { useEffect, useRef, useState } from "react";
import { trackListening } from "../listen.js";
import {
  ArrowLeft, Check, Coins, Crown, Loader2, Lock, Plus, Star, Swords, Timer,
  Trophy, Users, X,
} from "lucide-react";
import CreditsWaiting from "../components/CreditsWaiting.jsx";
import EntryCredits from "../components/EntryCredits.jsx";
import { api } from "../api.js";
import Refused, { isInsufficient } from "../Refused.jsx";
import { useSay } from "../voice.js";
import { P } from "../phrases.js";
import { playSound } from "../sound.js";
import { asList } from "../shape.js";
import { IconImg } from "../IconImg.jsx";
import { ENERGY, SPINAZ } from "../resources.js";
import { labelForSkill, skillQuoteLine } from "../personaSkills.js";
import RangeGates from "../RangeGates.jsx";
import MediaFields from "../MediaFields.jsx";
import SkillsUsed from "../SkillsUsed.jsx";
import { GENRE_GROUPS, genreLabel } from "../genres.js";
import { onHandoff } from "../handoff.js";
import { openMember } from "../goto.js";
// Called on both entry paths and imported on neither — `hasBlobs` and
// `uploadWork` threw ReferenceError the moment somebody entered a battle,
// which is the same missing line that had the trial's Record button dead.
import { hasBlobs, primaryMedia, uploadWork } from "../uploadWork.js";
import MentionText from "../MentionParser.jsx";
import { recall, remember } from "../remember.js";
import UsualHint from "../components/UsualHint.jsx";
import SocialBar from "../components/SocialBar.jsx";
import ChallengeZ from "../ChallengeZ.jsx";

// "@username" as a real link to their profile — every place BattleZ mentions
// a contestant by name uses this instead of a bare "@{name}" string.
function AtUser({ user }) {
  if (!user) return null;
  return (
    <button className="hover:underline" onClick={(e) => { e.stopPropagation(); openMember(user); }}>
      @{user}
    </button>
  );
}

// An entry's take counts its own listening (listen.js), because rating a
// battle take requires hearing it first — the same rule posts follow, and the
// server enforces it. The battle's own beat (no item_key) is just a player.
function Heard({ item }) {
  const ref = useRef(null);
  useEffect(() => trackListening(ref.current, item.item_key), [item.item_key]);
  return item.media_type === "video"
    ? <video ref={ref} src={item.media_url} controls className="w-full rounded-lg" />
    : <audio ref={ref} src={item.media_url} controls className="w-full" />;
}

function Work({ item }) {
  if (!item.media_url && !item.image_url && !item.lyrics) return null;
  return (
    <div className="space-y-2">
      {item.media_url && (item.item_key ? <Heard item={item} /> : (
        item.media_type === "video"
          ? <video src={item.media_url} controls className="w-full rounded-lg" />
          : <audio src={item.media_url} controls className="w-full" />
      ))}
      {item.image_url && <img src={item.image_url} alt="" className="w-full rounded-lg" />}
      {item.lyrics && (
        <details>
          <summary className="cursor-pointer text-[11px] text-white/60">Lyrics / script</summary>
          <p className="mt-1 whitespace-pre-wrap text-[12px] text-white/70">{item.lyrics}</p>
        </details>
      )}
    </div>
  );
}

// Real-money wagering is regulated gambling in most places. Counting who wants
// it is honest; shipping it on a show of hands would not be — so this measures
// demand and says so.
function MoneyPoll() {
  const [poll, setPoll] = useState(null);
  useEffect(() => {
    api("/api/economy/battlez/moneyvote/").then(setPoll).catch(() => {});
  }, []);
  if (!poll) return null;
  return (
    <div className="neon-frame flex flex-wrap items-center justify-between gap-2 p-4">
      <p className="text-sm text-white/70">
        💵 <b>Real-money battles?</b> {poll.votes} vote{poll.votes === 1 ? "" : "s"} so far.
        <span className="block text-[10px] text-white/55">{poll.note}</span>
      </p>
      <button
        className={`neon-btn-${poll.my_vote ? "primary" : "ghost"} !w-auto px-4 py-2 text-xs`}
        onClick={async () => setPoll(await api("/api/economy/battlez/moneyvote/", { method: "POST", body: {} }))}
      >
        {poll.my_vote ? "You voted YES ✓ (tap to undo)" : "Vote YES"}
      </button>
    </div>
  );
}

// One contestant's column: their take, their score, and whether the room has
// judged enough of them for it to count.
function Side({ side, board, battle, onRate, onSubmit }) {
  const s = board?.[side];
  if (!s) return null;
  const isWinner = battle.winner && battle.winner === s.username;
  const entry = (battle.entries || []).find((e) => e.user === s.username);
  const mine = battle.my_side === side;
  return (
    <div className={`neon-frame space-y-2 p-3 ${isWinner ? "!border-mcz-gold/60" : ""}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-[13px] font-semibold text-white/85">
          {isWinner && <Crown size={12} className="mr-1 inline text-mcz-gold" />}<AtUser user={s.username} />
        </span>
        <span className="shrink-0 text-[12px] font-bold text-mcz-ember">
          {s.median != null ? s.median : "—"}<span className="text-white/30">/10</span>
        </span>
      </div>
      <p className="text-[10px] text-white/50">
        {s.count}/{battle.min_ratings} ratings · score is the <Term k="median">median</Term>
        {!s.qualified && <span className="text-mcz-ember"> · not enough to qualify yet</span>}
      </p>
      {s.coach && (
        <p className="text-[10px] text-mcz-cyan/80">
          Includes the <Term k="ai_coach">AI coach</Term>'s reading of {s.coach.takes} {s.coach.takes === 1 ? "take" : "takes"} ({s.coach.median}/10) —
          this member opted in; the judges still decide who qualifies.
        </p>
      )}
      {entry ? <Work item={entry} /> : (
        <p className="text-[11px] text-white/50">
          {mine ? "You haven't put your take up yet." : "No take yet."}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {battle.status === "open" && mine && !entry && (
          <button className="re-btn !w-auto px-3 text-xs" onClick={onSubmit}>
            <Swords size={12} /> Put your take up
          </button>
        )}
        {battle.status === "open" && entry && !mine && !battle.i_am_contestant && (
          <button className="re-btn !w-auto px-3 text-xs" onClick={() => onRate(entry)}>
            <Star size={12} /> Rate it
          </button>
        )}
      </div>
    </div>
  );
}

// The battle's public link (/b/<id>). Said before it is pressed what a stranger sees:
// the page is anybody's to open, and an under-18 member's entry is not on it — the
// server leaves those out of the public read entirely.
function ShareBattle({ id, title }) {
  const [said, setSaid] = useState("");
  async function share() {
    const url = `${window.location.origin}/b/${id}`;
    try {
      if (navigator.share) { await navigator.share({ title, text: `${title} — think you'd beat them?`, url }); setSaid("Shared."); return; }
      await navigator.clipboard.writeText(url); setSaid("Link copied.");
    } catch (e) { if (e?.name !== "AbortError") setSaid(url); }
  }
  return (
    <span className="flex flex-col items-end">
      <button className="re-btn !w-auto px-3 text-xs" onClick={share} title="Anyone with the link can watch. Entries from members under 18 aren't shown there.">
        Share
      </button>
      <span className="text-[10px] text-white/50">{said || "public link · under-18 entries hidden"}</span>
    </span>
  );
}

function Detail({ id, onBack, onFlash, seed }) {
  const talk = useSay();
  const [b, setB] = useState(null);
  const [work, setWork] = useState({});
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [showEntry, setShowEntry] = useState(false);
  // The refusal body when the entry costs more ⚡ than they hold.
  const [short, setShort] = useState(null);
  // The skills that went into the take, and what they price it at. The quote
  // comes from the server on every change so the number ON the button is the
  // number that will be charged — a price the client works out itself is a
  // guess that disagrees with the bill exactly when it matters.
  const [skills, setSkills] = useState([]);
  const [cost, setCost] = useState(null);
  const [stake, setStake] = useState("");
  const [spinazLeft, setSpinazLeft] = useState(null);
  useEffect(() => {
    api("/api/economy/wallet/").then((w) => setSpinazLeft(w?.wallet?.spinaz ?? null)).catch(() => {});
  }, [id]);

  useEffect(() => {
    const q = skills.length ? `?skills=${encodeURIComponent(skills.join(","))}` : "";
    api(`/api/economy/postz/cost/${q}`).then(setCost).catch(() => setCost(null));
  }, [skills]);

  const [loadErr, setLoadErr] = useState("");
  const load = () => api(`/api/economy/battlez/${id}/`).then((d) => { setB(d); setLoadErr(""); })
    .catch((e) => setLoadErr(e.message || "That battle didn't load."));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  // A post carried in from PostZ fills the entry. The URLs are already hosted,
  // so `uploadWork` finds nothing to upload and the same take enters the
  // battle without being stored a second time.
  useEffect(() => {
    if (!seed?.post_id) return;
    setTitle(seed.title || "");
    setWork({
      audio_url: seed.audio_url || "", video_url: seed.video_url || "",
      image_url: seed.image_url || "", lyrics: seed.lyrics || "",
    });
    setShowEntry(true);
  }, [seed]);

  if (!b) return <LoadGate error={loadErr} what="the battle" onRetry={() => { setLoadErr(""); load(); }} />;

  const entries = asList(b.entries);

  async function enter() {
    setBusy(true);
    setShort(null);
    try {
      // Host the take before the entry is written. It used to be blanked
      // whenever a blob was present, so a recorded entry went in silent.
      if (hasBlobs(work)) onFlash("Uploading your take…");
      const { work: hosted } = await uploadWork(work);
      await api(`/api/economy/battlez/${id}/enter/`, {
        method: "POST",
        body: { title: title.trim(), lyrics: hosted.lyrics || "",
                ...primaryMedia(hosted),
                image_url: hosted.image_url || "", skills },
      });
      setTitle(""); setWork({}); setSkills([]); setShowEntry(false);
      onFlash(talk(P.battle_entered));
      load();
    } catch (e) {
      // A priced refusal is not a flash message. It stays on screen under the
      // button, with what it costs and where to go get it — the flash would be
      // gone in 3.2s, taking the answer with it.
      if (isInsufficient(e)) { setShort(e); return; }
      onFlash(e.message || "Couldn't enter.");
    }
    finally { setBusy(false); }
  }

  async function rate(entry) {
    const raw = window.prompt(`Rate @${entry.user}'s entry 1–10`);
    const score = Number(raw);
    if (!raw || !Number.isFinite(score) || score < 1 || score > 10) return;
    try {
      await api("/api/economy/social/rate/", {
        method: "POST", body: { item: entry.item_key, action: "rate", score: Math.round(score) },
      });
      playSound("rating_given");
      load();
    } catch (e) { onFlash(e.message || "Couldn't rate that."); }
  }

  async function close() {
    await api(`/api/economy/battlez/${id}/`, { method: "PATCH", body: { status: "closed" } })
      .then(setB).catch((e) => onFlash(e.message));
  }

  const is1v1 = b.mode === "1v1";

  async function respond(accept) {
    try {
      setB(await api(`/api/economy/battlez/${id}/respond/`, { method: "POST", body: { accept } }));
      onFlash(accept ? "It's on." : "Declined.");
    } catch (e) { onFlash(e.message || "Couldn't answer that."); }
  }

  // The stake is typed in beside the buttons, so each button can say what it takes
  // before it is pressed. It used to be a browser prompt: the button said "Back @x" and
  // the price turned up in a popup, with no balance beside it.
  async function wager(side) {
    const amount = Math.round(Number(stake));
    if (!Number.isFinite(amount) || amount <= 0) return;
    try {
      setB(await api(`/api/economy/battlez/${id}/wager/`,
                     { method: "POST", body: { side, amount } }));
      setStake("");
      api("/api/economy/wallet/").then((w) => setSpinazLeft(w?.wallet?.spinaz ?? null)).catch(() => {});
      onFlash(talk(P.battle_staked(Math.round(amount))));
      // After the server takes it, never before: a refused wager stakes
      // nothing, and it must not sound like it did.
      playSound("battle");
    } catch (e) { onFlash(e.message || "Couldn't place that."); playSound("error"); }
  }

  async function settle() {
    try {
      setB(await api(`/api/economy/battlez/${id}/settle/`, { method: "POST", body: {} }));
      onFlash(talk(P.battle_settled));
    } catch (e) { onFlash(e.message || "Couldn't settle it."); }
  }

  return (
    <div className="space-y-4">
      <button className="re-btn !w-auto px-3 text-xs" onClick={onBack}>
        <ArrowLeft size={13} /> All battles
      </button>

      <div className="neon-frame space-y-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-extrabold">{b.title}</h3>
            <PartnerzMark pairs={b.partnered} />
            <p className="text-[11px] text-white/60">
              hosted by <AtUser user={b.host} />
              {b.genre && <> · {genreLabel(b.genre)}</>}
              {" · "}{b.entry_count} entr{b.entry_count === 1 ? "y" : "ies"}
              {b.status === "closed" && <span className="text-mcz-ember"> · closed</span>}
            </p>
            <div className="mt-1"><SocialBar item={`battle:${b.id}`} canRate={!b.mine} compact /></div>
          </div>
          <div className="flex shrink-0 flex-wrap justify-end gap-2">
            <ShareBattle id={b.id} title={b.title} />
            {b.mine && b.status === "open" && (
              <button className="re-btn !w-auto px-3 text-xs" onClick={close}>Close it</button>
            )}
          </div>
        </div>
        {b.description && <p className="text-[13px] text-white/75"><MentionText text={b.description} /></p>}
        <Work item={b} />
        {Object.keys(b.gates || {}).length > 0 && (
          <p className="flex items-center gap-1.5 text-[11px] text-white/60">
            <Lock size={11} /> This battle has entry ranges — they're exclusive, so anyone with no
            value for a gated metric is out.
          </p>
        )}
      </div>

      {is1v1 && (
        <>
          {b.status === "pending" && (
            <div className="neon-frame flex flex-wrap items-center gap-2 p-3">
              <p className="flex-1 text-[12px] text-white/70">
                {b.my_side === "opponent"
                  ? <><AtUser user={b.host} /> called you out.</>
                  : <>Waiting on <AtUser user={b.opponent} /> to answer.</>}
              </p>
              {b.my_side === "opponent" && (
                <>
                  <button className="neon-btn-primary !w-auto px-4 py-2 text-xs" onClick={() => respond(true)}>
                    <Check size={13} /> Accept
                  </button>
                  <button className="re-btn !w-auto px-4 py-2 text-xs" onClick={() => respond(false)}>
                    <X size={13} /> Decline
                  </button>
                </>
              )}
            </div>
          )}

          {b.status === "open" && b.ends_at && (
            <p className="flex items-center gap-1.5 text-[11px] text-white/60">
              <Timer size={12} /> Closes {new Date(b.ends_at).toLocaleString()} — it settles itself then.
            </p>
          )}
          {b.status === "settled" && (
            <p className="flex items-center gap-1.5 text-[12px] text-mcz-gold">
              <Crown size={13} /> {b.winner ? <><AtUser user={b.winner} /> took it.</> : "Draw — every wager was refunded."}
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <Side side="host" board={b.scoreboard} battle={{ ...b, entries }}
                  onRate={rate} onSubmit={() => setShowEntry(true)} />
            <Side side="opponent" board={b.scoreboard} battle={{ ...b, entries }}
                  onRate={rate} onSubmit={() => setShowEntry(true)} />
          </div>

          {/* The pool. Every figure is stated before the button that moves it. */}
          <div className="neon-frame space-y-2 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-white/60">
              <Coins size={12} /> Wagers — {b.pool_total || 0} {SPINAZ} in the pot
            </p>
            <div className="flex flex-wrap gap-2">
              {["host", "opponent"].map((side) => (
                <span key={side} className="pill">
                  <AtUser user={b.scoreboard?.[side]?.username} /> · {b.pools?.[side] || 0} {SPINAZ}
                </span>
              ))}
            </div>
            {b.my_wager ? (
              <p className="text-[11px] text-white/60">
                You staked {b.my_wager.amount} {SPINAZ} on <AtUser user={b.scoreboard?.[b.my_wager.side]?.username} />.
                {b.status === "settled" && (
                  <span className={b.my_wager.paid_out > b.my_wager.amount ? " text-emerald-300" : " text-mcz-ember"}>
                    {" "}Paid out {b.my_wager.paid_out} {SPINAZ}.
                  </span>
                )}
              </p>
            ) : b.status === "open" && !b.i_am_contestant ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <input className="neon-input !w-24 !py-1 text-xs" type="number" min="1" step="1" inputMode="numeric"
                         aria-label={`SpinaZ to stake`} placeholder={`${SPINAZ} stake`}
                         value={stake} onChange={(e) => setStake(e.target.value)} />
                  {["host", "opponent"].map((side) => {
                    const n = Math.round(Number(stake)) || 0;
                    const short = spinazLeft != null && n > spinazLeft;
                    return (
                      <button key={side} className="re-btn !w-auto px-3 text-xs" onClick={() => wager(side)}
                              disabled={n <= 0 || short}>
                        Back @{b.scoreboard?.[side]?.username}
                        {n > 0 && <span className="ml-1"><Price amount={n} emoji={SPINAZ} /></span>}
                      </button>
                    );
                  })}
                  {spinazLeft != null && <span className="text-[11px] text-white/60">You have {spinazLeft.toLocaleString()} {SPINAZ}</span>}
                </div>
                <p className="text-[10px] text-white/50">
                  Your stake leaves your wallet now and is held until the result. Winners split the
                  whole pot in proportion to what they staked — no house cut. A draw, or too few
                  judges, refunds everybody.
                </p>
              </>
            ) : b.i_am_contestant ? (
              <p className="text-[10px] text-white/50">You're in this one — you can't wager on it.</p>
            ) : null}
          </div>

          {b.status === "open" && b.i_am_contestant && (
            <button className="re-btn !w-auto px-4 py-2 text-xs" onClick={settle}>
              <Trophy size={13} /> Settle it
            </button>
          )}
        </>
      )}

      <div className={is1v1 ? "hidden" : ""}>
        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-white/60">
          <Trophy size={12} /> Leaderboard
        </p>
        {entries.length === 0 ? (
          <p className="text-[12px] text-white/55">No entries yet{b.status === "open" && b.i_am_contestant ? " — enter yours below." : "."}</p>
        ) : (
          <ol className="space-y-2">
            {entries.map((e, i) => (
              <li key={e.id} className="neon-frame space-y-2 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0">
                    <span className="text-[11px] tabular-nums text-white/30">#{i + 1}</span>{" "}
                    <span className="text-[13px] font-semibold text-white/85">
                      {e.title || <AtUser user={e.user} />}
                    </span>
                    <span className="block text-[10px] text-white/50"><AtUser user={e.user} /></span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="text-[12px] font-bold text-mcz-ember">
                      {e.rating != null ? e.rating : "—"}<span className="text-white/30">/10</span>
                    </span>
                    {!e.mine && (
                      <button className="text-white/30 hover:text-mcz-gold" title="Rate this entry"
                              onClick={() => rate(e)}>
                        <Star size={13} />
                      </button>
                    )}
                  </span>
                </div>
                <Work item={e} />
                <EntryCredits entry={e} />
              </li>
            ))}
          </ol>
        )}
      </div>

      {b.status === "open" && (is1v1 ? showEntry : ((!b.mine || b.kind === "weekly") && !b.entered)) && (
        <div className="neon-frame space-y-3 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-white/60">Enter</p>
          <input className="neon-input !py-2 text-xs" placeholder="Name your entry"
                 value={title} onChange={(e) => setTitle(e.target.value)} />
          <MediaFields value={work} onChange={setWork} label="Your entry" />
          <SkillsUsed value={skills} onChange={setSkills} label="Skills used on this take" />
          {/* Both prices, before the button. They are different resources going
              to different places: the fee is 🍥 to the host, the skills are ⚡
              to nobody — it is what putting the work up costs you. */}
          <button className="neon-btn-primary !w-auto px-5" onClick={enter}
                  disabled={busy || (cost?.cost?.amount > 0 && !cost.affordable)}>
            {busy ? <Loader2 className="animate-spin" size={14} /> : <Swords size={14} />} Enter
            {b.entry_spinaz > 0 && (
              <span className="ml-1 text-mcz-ember">−{b.entry_spinaz} {SPINAZ}</span>
            )}
            {cost?.cost?.amount > 0 && (
              <span className="ml-1 text-mcz-ember">−{cost.cost.amount} {ENERGY}</span>
            )}
          </button>
          {/* The fee is stated on the button, and what happens to it here. */}
          <p className="text-[10px] text-white/50">
            {b.entry_spinaz > 0
              ? `The entry fee goes to @${b.host} for their time. It isn't returned if you withdraw.`
              : "Free to enter."}
          </p>
          {cost?.cost?.amount > 0 && (
            <p className="text-[10px] text-white/50">
              The ⚡ is the combined price of the skills you named:{" "}
              {cost.lines.filter((l) => l.cents > 0).map((l) => skillQuoteLine(l, labelForSkill(l.skill))).join(" + ")}.
              {/* Unlike a post, a take that can't be paid for is REFUSED, so
                  this says so rather than "we'll take what's there". */}
              {!cost.affordable && (
                <span className="text-mcz-ember">
                  {" "}You have {cost.energy} — not enough, so this won't go up yet.
                </span>
              )}
            </p>
          )}
          {short && <Refused err={short} />}
        </div>
      )}
      {b.entered && <p className="text-[12px] text-emerald-300">You're in this one.</p>}
    </div>
  );
}

/** The Weekly Open — one battle a week anyone can enter, ranked by what
 *  other members rate each take. Everything here is the server's: the week,
 *  the deadline, who placed and how many ratings each take still needs. */
function WeeklyOpen({ onOpen }) {
  const [d, setD] = useState(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { api("/api/economy/battlez/weekly/").then(setD).catch(() => setD(null)); }, []);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(t); }, []);
  const w = d?.week;
  if (!w) return null;
  const left = Math.max(0, new Date(w.ends_at).getTime() - now);
  const days = Math.floor(left / 864e5), hrs = Math.floor((left % 864e5) / 36e5);
  const top = w.board.slice(0, 5);
  return (
    <div className="neon-frame mb-4 space-y-3 border-mcz-gold/40 p-4" data-tour="weekly-open">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="flex items-center gap-1.5 font-display text-lg font-extrabold text-mcz-gold">
          <Trophy size={16} /> {w.title}
        </p>
        <span className="text-[11px] text-white/50">ends in {days}d {hrs}h</span>
      </div>
      <p className="text-[12px] text-white/60">
        {w.description} A take places once {d.min_ratings} members have rated it.
        {d.prize_spinaz > 0 && <> Winner: <span className="text-emerald-300">+{d.prize_spinaz} {SPINAZ}</span>.</>}
      </p>
      {d.last_week?.winner && (
        <p className="text-[12px] text-white/70">👑 Last week: <b>@{d.last_week.winner}</b></p>
      )}
      {top.length === 0 ? (
        <p className="text-[12px] text-white/60">No takes in yet — be first in.</p>
      ) : (
        <ol className="space-y-1">
          {top.map((r) => (
            <li key={r.entry_id} className="flex items-center justify-between gap-2 text-[12px]">
              <span className="min-w-0 truncate">
                <span className="tabular-nums text-white/50">{r.rank ? `#${r.rank}` : "—"}</span>{" "}
                <span className={r.mine ? "text-mcz-cyan" : "text-white/85"}>@{r.username}</span>
                {r.title ? <span className="text-white/55"> · {r.title}</span> : null}
              </span>
              <span className="shrink-0 tabular-nums">
                {r.rank
                  ? <><b className="text-mcz-ember">{r.median}</b><span className="text-white/30">/10 · {r.count}</span></>
                  : <span className="text-white/55">needs {r.needs} more rating{r.needs === 1 ? "" : "s"}</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap gap-2">
        <button className="re-btn !w-auto px-4" onClick={() => onOpen(w.id)}>
          {w.entered ? "See the entries & rate" : "Enter this week"}
        </button>
        {w.board.some((r) => !r.mine && !r.rated_by_me) && (
          <span className="self-center text-[11px] text-white/60">
            {w.board.filter((r) => !r.mine && !r.rated_by_me).length} take(s) waiting for your rating
          </span>
        )}
      </div>
    </div>
  );
}

export default function BattleZ() {
  const [list, setList] = useState(null);
  const [calloutCost, setCalloutCost] = useState(null);
  const [hostCost, setHostCost] = useState(null);
  const [open, setOpen] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", genre: recall("battlez.genre") || "Trap", entry_spinaz: "" });
  const [work, setWork] = useState({});
  const [gates, setGates] = useState({});
  const [duel, setDuel] = useState({ opponent: "", kind: "1v1", title: "" });
  const [duelGates, setDuelGates] = useState({});

  // A post carried in from PostZ, waiting for a battle to be entered into.
  const [seed, setSeed] = useState(null);

  const { user } = useAuth();
  const load = () => api("/api/economy/battlez/")
    .then((d) => { const l = asList(d?.battles); setList(l); setCalloutCost(d?.challenge_cost_energy ?? null); setHostCost(d?.host_cost_energy ?? null); celebrateBattles(l, user?.username); celebratePartnerz(l, user?.username, "battle"); })
    .catch((e) => { setMsg(e.message || "Couldn't load BattleZ."); setList([]); });
  useEffect(() => { load(); }, []);

  useEffect(() => onHandoff("battlez", (h) => {
    if (h?.kind === "post" && h.post_id) setSeed(h);
    if (["1v1", "freestyle", "cypher"].includes(h?.kind)) setDuel((d) => ({ ...d, kind: h.kind }));
    if (h?.opponent) setDuel((d) => ({ ...d, opponent: String(h.opponent) }));
  }), []);

  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(""), 3200); };

  async function challenge() {
    if (!duel.opponent.trim()) return;
    setBusy(true);
    try {
      const b = await api("/api/economy/battlez/challenge/", {
        method: "POST",
        body: { ...duel, opponent: duel.opponent.trim(), gates: duelGates },
      });
      setDuel({ ...duel, opponent: "", title: "" });
      setDuelGates({});
      await load();
      setOpen(b.id);
    } catch (e) { flash(e.message || "Couldn't send that challenge."); }
    finally { setBusy(false); }
  }

  async function create() {
    if (!form.title.trim()) return;
    setBusy(true);
    try {
      if (hasBlobs(work)) flash("Uploading the work…");
      const { work: hosted } = await uploadWork(work);
      const b = await api("/api/economy/battlez/", {
        method: "POST",
        body: {
          ...form,
          entry_spinaz: Number(form.entry_spinaz || 0),
          gates,
          lyrics: hosted.lyrics || "",
          ...primaryMedia(hosted),
          image_url: hosted.image_url || "",
        },
      });
      setForm({ ...form, title: "", description: "", entry_spinaz: "" });
      setWork({}); setGates({});
      await load();
      setOpen(b.id);
    } catch (e) { flash(e.message || "Couldn't host that."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-5">
      <CreditsWaiting />
      <header className="flex items-center gap-3">
        <IconImg icon="battlez.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24" />
        <div>
          <h2 className="sr-only">BattleZ</h2>
          <p className="text-xs text-white/60">Set a challenge. Best entry wins on the community's rating.</p>
        </div>
      </header>

      {msg && <p className="rounded-lg bg-white/5 px-3 py-2 text-sm text-mcz-gold">{msg}</p>}

      {!open && <ChallengeZ onOpen={(id) => { setOpen(id); }} />}

      {!open && <MoneyPoll />}

      {/* The post is here to be entered somewhere — say so above the list, and
          say which battles cost what before one is picked. */}
      {!open && seed && (
        <div className="neon-frame space-y-1 border-mcz-gold/30 p-4" data-tour="battlez-list">
          <p className="text-[11px] uppercase tracking-widest text-mcz-gold/90">🎧 From PostZ</p>
          <p className="text-[13px] font-semibold text-white">{seed.title}</p>
          <p className="text-[11px] text-white/50">
            Pick a battle below and this fills the entry — the take, the cover and
            the lyrics come with it. Each battle's fee is on its row, and you pay
            it on the Enter button, not here.
          </p>
          <button className="re-link text-[11px]" onClick={() => setSeed(null)}>Not now</button>
        </div>
      )}

      {open ? (
        <Detail id={open} onBack={() => { setOpen(null); setSeed(null); load(); }}
                onFlash={flash} seed={seed} />
      ) : (
        <>
          <WeeklyOpen onOpen={setOpen} />
          {list === null ? (
            <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>
          ) : list.length === 0 ? (
            <p className="text-sm text-white/60">No battles yet — set the first one below.</p>
          ) : (
            <ul className="space-y-1.5">
              {list.map((b) => (
                <li key={b.id}>
                  <button className="flex w-full items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-left hover:border-mcz-ember/40"
                          onClick={() => setOpen(b.id)}>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] text-white/85">{b.title}</span>
                      <span className="block text-[10px] text-white/50">
                        {b.mode === "1v1"
                          ? <>@{b.host} vs @{b.opponent}{b.pool_total > 0 && <> · {b.pool_total} {SPINAZ} pot</>}</>
                          : <>@{b.host} · {b.entry_count} entr{b.entry_count === 1 ? "y" : "ies"}</>}
                        {b.genre && <> · {genreLabel(b.genre)}</>}
                        {b.mode !== "1v1" && b.entry_spinaz > 0 && <> · {b.entry_spinaz} {SPINAZ} to enter</>}
                        {Object.keys(b.gates || {}).length > 0 && <> · gated</>}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-[11px]">
                      {["closed", "settled", "declined", "pending"].includes(b.status)
                        ? <span className="pill !px-2 !py-0.5 !text-[10px]">
                            {b.status === "settled" && b.winner ? `👑 ${b.winner}` : b.status}
                          </span>
                        : <Users size={12} className="text-white/25" />}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* 1v1 is what people mean by a battle: name somebody, they answer. */}
          <div className="neon-frame space-y-3 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-white/60">
              Throw down a challenge
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              <input className="neon-input !py-2 text-xs" placeholder="Opponent username" data-tour="battlez-opponent"
                     value={duel.opponent} onChange={(e) => setDuel({ ...duel, opponent: e.target.value })} />
              <select aria-label="Battle type" className="neon-input !py-2 text-xs" value={duel.kind}
                      onChange={(e) => setDuel({ ...duel, kind: e.target.value })}>
                <option value="1v1">1v1 ⚔️</option>
                <option value="freestyle">Freestyle 🎤</option>
                <option value="cypher">Battle Cypher 🔥</option>
              </select>
              <input className="neon-input !py-2 text-xs" placeholder="Title (optional)"
                     value={duel.title} onChange={(e) => setDuel({ ...duel, title: e.target.value })} />
            </div>
            <RangeGates requirements value={duelGates} onChange={setDuelGates} title="Who you can call out" />
            <button className="neon-btn-primary !w-auto px-5" onClick={challenge}
                    disabled={busy || !duel.opponent.trim()}>
              {busy ? <Loader2 className="animate-spin" size={14} /> : <Swords size={14} />} Challenge
              {calloutCost > 0 && <span className="ml-2 text-mcz-ember">−{calloutCost} {ENERGY}</span>}
            </button>
            {calloutCost > 0 && (
              <p className="text-[10px] text-white/50">
                Charged when it is sent, <span className="text-emerald-300">+{calloutCost} {ENERGY}</span> back if they decline.
                A challenge that fails to send is not charged.
              </p>
            )}
            <p className="text-[10px] text-white/50">
              1v1, Freestyle and Battle Cypher are labels on the battle: it is the same challenge, rating
              and wagering whichever you pick, and the label is what the opponent sees.
            </p>
            <p className="text-[10px] text-white/50">
              Nothing goes live until they accept. Spectators stake SpinaZ once it does — you can't
              wager on your own battle.
            </p>
          </div>

          <div className="neon-frame space-y-3 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-white/60">
              Or host an open challenge
            </p>
            <input className="neon-input !py-2 text-xs" placeholder="The challenge"
                   value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <textarea className="neon-input !py-2 text-xs" rows={2} placeholder="Rules, brief, what you want back"
                      value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <div className="grid gap-2 sm:grid-cols-2">
              <select aria-label="Genre" data-memo="own" className="neon-input !py-2 text-xs" value={form.genre}
                      onChange={(e) => { remember("battlez.genre", e.target.value); setForm({ ...form, genre: e.target.value }); }}>
                {GENRE_GROUPS.map((grp) => (
              <optgroup key={grp.key} label={`${grp.emoji} ${grp.label}`}>
                {grp.genres.map(([name, emoji]) => (
                  <option key={name} value={name}>{name} {emoji}</option>
                ))}
              </optgroup>
            ))}
              </select>
<UsualHint field="battlez.genre" value={form.genre} onUse={(v) => { remember("battlez.genre", v); setForm({ ...form, genre: v }); }} />
              <input className="neon-input !py-2 text-xs" inputMode="numeric"
                     placeholder="Entry fee in SpinaZ (0 = free)"
                     value={form.entry_spinaz}
                     onChange={(e) => setForm({ ...form, entry_spinaz: e.target.value })} />
            </div>

            <MediaFields value={work} onChange={setWork} label="The beat / brief" />
            <RangeGates requirements value={gates} onChange={setGates} title="Who can enter" />

            <div className="flex items-center gap-2">
              <button className="neon-btn-primary !w-auto px-5" onClick={create}
                      disabled={busy || !form.title.trim()}>
                {busy ? <Loader2 className="animate-spin" size={14} /> : <Plus size={14} />} Host it
                {hostCost > 0 && <span className="ml-2 text-mcz-ember">−{hostCost} {ENERGY}</span>}
              </button>
              {Number(form.entry_spinaz || 0) > 0 && (
                <span className="text-sm text-emerald-300">+{Number(form.entry_spinaz)} {SPINAZ}/entry</span>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
