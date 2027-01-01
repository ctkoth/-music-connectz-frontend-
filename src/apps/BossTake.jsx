// SingZ Boss Take — record one scored take and have it coached.
//
// The blueprint's Boss Take ("one scored final take, exercise pass, or song
// section") against the StatZ AI Vocal Coach. Record in the browser or attach a
// file; the take goes up with genre, target range and difficulty, and comes
// back scored out of 10 with what worked, what to fix, and one drill.
import ReportAI from "../components/ReportAI.jsx";
import WhyPlans from "../components/WhyPlans.jsx";
import SocialBar from "../components/SocialBar.jsx";
import KeyBadge from "../components/KeyBadge.jsx";
import SendTo from "../components/SendTo.jsx";
import AiEnergy, { useAiEnergy } from "../components/AiEnergy.jsx";
import { Cost } from "../components/CoachCost.jsx";
import EnginePick from "../components/EnginePick.jsx";
import { ENERGY, MONEY, PROMPTZ } from "../resources.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Loader2, Mic, Play, Square, Trash2, Upload, Video } from "lucide-react";
import { api } from "../api.js";
import { beatVerdict } from "../challenge.js";
import { EmailMe, ExampleCard, JoinWall, PracticeBeat } from "../components/TrialExtras.jsx";
import RapStyle from "../components/RapStyle.jsx";
import { coachStyle } from "../rapStyles.js";
import { GENRE_GROUPS, GENRES, SCENE_GENRES, SCENE_GROUPS, genreLabel } from "../genres.js";
import { WATCHED } from "../watched.js";
import { useRemembered } from "../useRemembered.js";
import GenreAutoNote from "../components/GenreAutoNote.jsx";
import { useGenreAuto } from "../useGenreAuto.js";
import { AUTO, autoLabel } from "../genreAuto.js";
import ShareScoreCard from "../components/ShareScoreCard.jsx";
import WeeklyChallenge from "../components/WeeklyChallenge.jsx";
import { heardFor, ratingTone, ratingTone as scoreColor } from "../rating.js";
import { RatingBreakdown, RatingStars } from "./../components/Rating.jsx";
import HeardSkill from "../components/HeardSkill.jsx";
import { ScoreDetails, ScoreHero, hasCardFirst } from "./../components/ScoreCard.jsx";
import FlawDoors from "../components/FlawDoors.jsx";
import PartGuide from "../components/PartGuide.jsx";
import TakeItFurther from "../components/TakeItFurther.jsx";
import SendToPost from "../components/SendToPost.jsx";
import RangeAsk from "../components/RangeAsk.jsx";
import UsualHint from "../components/UsualHint.jsx";
import { handInPlace, handOff, onHandoff } from "../handoff.js";
import { goToSpot, openMember, spotlight } from "../goto.js";
import CoachVoice from "../components/CoachVoice.jsx";
import { playSound } from "../sound.js";
import { track, anonId } from "../track.js";
import TierUpgradePrompt from "../components/TierUpgradePrompt.jsx";
import PostWithRead from "../components/PostWithRead.jsx";
import HeardList from "../components/HeardList.jsx";
import Inspiration from "../components/Inspiration.jsx";
import ExtraScores, { extraFields } from "../components/ExtraScores.jsx";
import CoachUpgrades from "../components/CoachUpgrades.jsx";
import { FeelzTips, MixTips } from "../components/FeelTips.jsx";
import SpeakingIn from "../components/SpeakingIn.jsx";
import { IN_SHELL as IN_SHELL_COACH, IN_SKILLZ } from "../standalone.js";
import ReportTake from "../components/ReportTake.jsx";
import { listenersLine } from "../coachUpgrades.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { mediaError, bestMime, sizeLabel, releaseRecorder } from "../recorder.js";
import { useRecordingHold } from "../useRecordingHold.js";
import { useUploadLimit } from "../limits.js";
import { planSize, readyLine, sizeVerdict, skipReason, startCoachCopy } from "../coachCopy.js";
import { coachLinkVerdict } from "../coachLinks.js";
import { WHOSE, askWhose, whoseLine } from "../whoseTake.js";
import { appShell } from "../externalAuth.js";
import { browserExit } from "../openInBrowser.js";
import { readOptsOpen, scoringSummary, writeOptsOpen } from "../coachOptions.js";
import SongReport, { LineupPicker } from "../components/SongReport.jsx";
import SongMarketing from "../components/SongMarketing.jsx";
import CreditsWaiting from "../components/CreditsWaiting.jsx";
import { artistsField } from "../songReport.js";
import { CoachParts } from "../components/PartScores.jsx";
import { addCustomPart, partsField, partsLine, splitParts, togglePart } from "../coachParts.js";
import { openInput } from "../inputChoice.js";
import InputLine from "../components/InputLine.jsx";
import RecordingDesk from "../components/RecordingDesk.jsx";
import { cleanLyrics } from "../lyricsReader.js";
import { useTabActive } from "../useRecordingHold.js";

// The browser inside Instagram, TikTok, Facebook and similar apps. Read once: it cannot change.
const INAPP = (() => { try { return appShell() === "inapp"; } catch { return false; } })();

// Ranges, difficulties, score dimensions and the honest-scope footnote all
// come from GET /api/<appKey>/coach/. They differ per instrument — a guitar
// take has no "breath" and a drummer has no vocal range — and keeping a copy
// here would let the chips disagree with what the model was asked to score.
// How long a video take may run. A rap verse is 30-60s and a song section one
// to two minutes, so ninety seconds covers what a Boss Take actually is — the
// coach scores ONE take, not a session.
//
// It is also what keeps a camera take inside the server's size cap without
// relying on the browser honouring a bitrate hint. It does not: a 640x360,
// 900kbps request came back as 1,407.8MB of 1080p at roughly 20Mbps, because
// every constraint below `max` is a preference the encoder may ignore.
const VIDEO_MAX_SECONDS = 90;

// Why a take came back with no score, as one of the server's closed set of
// slugs. Never the sentence the member read: the reason is what decides what
// gets fixed, and free text is how a visitor's own words end up in a table
// that is supposed to hold none.
const failReason = (e) => {
  const status = e?.status;
  // Nobody answered inside the time we are willing to make somebody wait.
  // Counted apart from "network" because the fixes are opposite: a dropped
  // connection is the member's link, an unanswered request is ours. This is
  // the row the 853-second spinner would have written, had anything been able
  // to write one — it wrote nothing, forever, which is why it took a
  // screenshot to find.
  if (e?.timedOut) return "timeout";
  if (!status) return "network";      // fetch never reached us
  if (status >= 500) return "server";
  return "refused";                   // 400/401/403/413/429 — we said no
};

const DIFFICULTY_LABEL = {
  starter: "Starter 🌱", builder: "Builder 🧩",
  performer: "Performer 🌟", stageboss: "Stage Boss 👑",
};



const mmssOf = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const mb = (n) => (n / 1024 / 1024).toFixed(1);


// A breakdown row says what its score MEASURES before the coach's reason for this take. The meaning is the same
// on every take (the server's describe); the reason is this take's own. Either can be missing, and a row with
// neither is just its number, as it was before the words existed.
const withMeaning = (meaning, reason) => {
  if (!meaning) return reason;
  if (!reason) return meaning;
  return <>{meaning}<span className="mt-1 block text-white/85">{reason}</span></>;
};

/** What this take costs, stated before it is sent.
 *
 * Red minus for what leaves, green plus for what a free allowance covers —
 * never a bare number, and never only after the fact. */
/** The XP a take earns, before it is sent: 10 for doing it plus (score − 5) × 10 above
 * a 5, times the tier bonus — the server's formula (vocalcoach.coach_xp_base). */
function XpGain() {
  const d = useAiEnergy();
  if (!d) return null;
  const m = d.xp_multiplier || 1;
  return <span className="text-[11px] text-emerald-300">+{Math.round(10 * m)}–{Math.round(60 * m)} ⭐ <span className="text-white/55">(more for a higher score)</span></span>;
}

/** The public tier list (price and allowance per plan), read once per mount. A failed read is null, and every line that
 *  would quote a plan's price then simply does not render: no tiers means no figure, never an invented one. */
function useTiers() {
  const [tiers, setTiers] = useState(null);
  useEffect(() => {
    let on = true;
    api("/api/economy/tiers/", { auth: false }).then((d) => on && setTiers(d?.tiers || null)).catch(() => {});
    return () => { on = false; };
  }, []);
  return tiers;
}

/** The member's own rung of the allowance ladder and the one above it, with that plan's price from the tier list. */
function planAfter(price, tiers) {
  const ladder = price?.allowance_ladder || [];
  const at = ladder.findIndex((r) => r.tier === price?.tier);
  const mine = ladder[at];
  const next = at >= 0 ? ladder[at + 1] : null;
  const nextTier = next && tiers?.find?.((t) => t.key === next.tier);
  return { mine, next, nextTier };
}

/** Out of free takes for today: the three ways on, each with its cost and gain, before
 * anything is pressed. It used to be one grey line listing the ladder, with nothing to
 * press — the moment a member most wants another take was the least helpful screen.
 *
 * A tier says how OFTEN, never whether: a take still runs at every tier from PromptZ, and
 * the free ones come back tomorrow — both said beside the upgrade, never instead of it.
 * Tier prices come from /api/economy/tiers/, never typed here; a price that did not load
 * is a line that does not render. */
function OutOfTakes({ price }) {
  const tiers = useTiers();
  const ladder = price?.allowance_ladder;
  // Prompts left but not free means the ENGINE isn't covered (the price line says so), not that the member is out.
  if (!ladder?.length || price.free_today || price.daily_remaining > 0) return null;
  const { mine, next, nextTier } = planAfter(price, tiers);
  const enough = price.promptz >= price.cost_cents;
  const dollars = (c) => `$${(c / 100).toFixed(2)}`;
  return (
    <div className="space-y-2 rounded-xl border border-mcz-gold/30 bg-mcz-gold/[0.06] p-3">
      <p className="text-[13px] font-semibold text-white">Today's free takes are used.</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
        <span className="text-white/70">Keep going now:</span>
        <span className="text-mcz-ember">−{price.cost_cents} {PROMPTZ}</span>
        <span className="text-white/60">a take{enough ? ` — you hold ${price.promptz}` : ""}</span>
        {!enough && (
          <button type="button" className="re-link" onClick={() => goToSpot("membershipz", "promptz-door")}>Get PromptZ</button>
        )}
      </div>
      {next && nextTier?.month_cents > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
          <span className="text-white/70">Or {nextTier.label}:</span>
          <span className="text-emerald-300">+{next.daily - (mine?.daily || 0)} free takes a day</span>
          <span className="text-mcz-ember">−{dollars(nextTier.month_cents)}/mo {MONEY}</span>
          <button type="button" className="re-btn !w-auto px-3 py-1 text-[11px]"
                  onClick={() => goToSpot("membershipz", "membershipz-plans")}>See {nextTier.label}</button>
        </div>
      )}
      {mine?.daily > 0 && (
        <p className="text-[11px] text-white/60">Or wait: your <span className="text-emerald-300">{mine.daily}</span> free takes come back tomorrow.</p>
      )}
      <WhyPlans kind="ai" />
    </div>
  );
}

/** "Beat it tomorrow", under a member's score. The coach's value is the CHANGE between
 * takes, which needs a second visit — so the score points at the next one: the number to
 * beat (their best on this coach, from the server; a personal best when the server says
 * this take is one), that tomorrow's free takes are coming, and one tap to have Lilith keep
 * a daily run. That routine is the server's own starter (`daily_<coach>`): Lilith ticks it
 * from real scored takes, so the streak cannot be typed. Never a guilt line, never a timer. */
function BeatItTomorrow({ appKey, result, price, canAgain = false }) {
  const [pg, setPg] = useState(null);
  const [added, setAdded] = useState("");
  const tiers = useTiers();
  useEffect(() => {
    let on = true;
    api(`/api/${appKey}/progress/`).then((d) => on && setPg(d)).catch(() => {});
    return () => { on = false; };
  }, [appKey, result]);
  if (result?.score == null || result.reference) return null;
  const { mine, next, nextTier } = planAfter(price, tiers);
  // One free take left is the moment a plan's allowance means something, so it is said once, with the price in front:
  // the gain, the cost, and that the free ones come back tomorrow (said above). Out of takes is OutOfTakes' job, and a
  // plan with no price (or no plan above) says nothing, because no figure is better than a made-up one.
  const left = price?.daily_remaining;
  const low = left === 1 && next && nextTier?.month_cents > 0;
  const pb = pg?.takes?.[0]?.pb;
  const best = pg?.personal_best;
  const shown = typeof result.score_exact === "number" ? result.score_exact.toFixed(1) : result.score;
  const head = pb ? `🏆 New personal best — ${shown}. Beat it tomorrow.`
    : best != null && best > result.score ? `This one: ${shown}. Your best here: ${best}. Beat it tomorrow.`
    : `${shown} is the one to beat. Same piece tomorrow — see if it moves.`;
  async function remind() {
    try {
      const r = await api("/api/economy/lilith/starters/", {
        method: "POST", body: { kind: "routine", key: `daily_${appKey}`, app_key: appKey },
      });
      setAdded(r?.already ? "It's already on your Lilith board." : "Added to Lilith — she ticks it when you send a take, and the run is your streak.");
    } catch (e) { setAdded(e.message || "Couldn't add that."); }
  }
  return (
    <div className="space-y-2 rounded-xl border border-mcz-cyan/25 bg-mcz-cyan/[0.05] p-3">
      <p className="text-[13px] font-semibold text-white">{head}</p>
      {mine?.daily > 0 && (
        <p className="text-[11px] text-white/50">Your <span className="text-emerald-300">{mine.daily}</span> free takes are back tomorrow.</p>
      )}
      {low && (
        <p className="text-[11px] text-white/60" data-low-takes>
          <span className="text-white/75">1 free take left today.</span>{" "}
          {nextTier.label}: <span className="text-emerald-300">+{next.daily - (mine?.daily || 0)} free takes a day</span>{" "}
          <span className="text-mcz-ember">−${(nextTier.month_cents / 100).toFixed(2)}/mo {MONEY}</span>{" "}
          <button type="button" className="re-link" onClick={() => goToSpot("membershipz", "membershipz-plans")}>See {nextTier.label}</button>
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {canAgain && (
          <button type="button" className="re-btn !w-auto px-3 py-1 text-[11px]" onClick={() => spotlight("bosstake-mic")}>
            Take it again
          </button>
        )}
        {added ? <p className="text-[12px] text-emerald-300">{added}</p> : (
          <button type="button" className="re-btn !w-auto px-3 py-1 text-[11px]" onClick={remind}>Remind me every day</button>
        )}
      </div>
    </div>
  );
}

/** Coach Corey, read aloud — the house voice free at every tier, Premium can
 * sample any catalog voice once, StatZ can save a standing choice. Never on
 * the trial: this is a member's own take, on their own account, and the
 * StatZ upsell inside the picker has nothing to say to a visitor who has no
 * tier yet.
 *
 * The text read aloud is assembled client-side from the fields already on
 * screen — nothing new is asked of the server, and it stays under
 * MAX_SPEAK_CHARS by construction (verdict + now + goal + two fixes is
 * nowhere near 2000 characters for any take this coach has ever produced).
 */
function CoachVoicePlayer({ result }) {
  const text = [
    result.verdict,
    result.now && `Where you're at: ${result.now}`,
    result.goal && `What you're aiming at: ${result.goal}`,
    ...(result.fixes || []).slice(0, 2),
  ].filter(Boolean).join(" ");
  return text ? <CoachVoice text={text} /> : null;
}

// `trial` swaps the member coach for the no-account door. Same recorder, same
// rubric, same score chips — the only differences are the endpoint, the price
// line, and what happens after the score.
export default function BossTake({ appKey = "singz", trial = false, onResult, onReady, onTake }) {
  const { user } = useAuth();
  // "Beat this score" from a share card, for a signed-in member (a visitor gets the
  // trial door, which does the same). The number to beat is the server's record of
  // the card, never the URL's, and only a card from THIS coach counts — a RapZ 8 is
  // not comparable with a SingZ take.
  const [beatTarget, setBeatTarget] = useState(null);
  // Just joined to keep a free take (Register sends them here with ?claimed=1): say where
  // it went. The claim made it the first row of their history, server-side.
  const [claimed] = useState(() => !trial && new URLSearchParams(window.location.search).get("claimed") === "1");
  // The trial's optional address: the score is emailed the moment it exists (server-side).
  const [trialEmail, setTrialEmail] = useState("");
  useEffect(() => {
    if (trial) return;
    const t = new URLSearchParams(window.location.search).get("beat");
    if (!t) return;
    api(`/api/economy/scores/${encodeURIComponent(t)}/`, { auth: false })
      .then((d) => { if (d && !d.progress && d.app_key === appKey) setBeatTarget(d); })
      .catch(() => {});
  }, [appKey, trial]);
  const path = trial ? `/api/${appKey}/trial/` : `/api/${appKey}/coach/`;
  // What this take costs, read BEFORE anything is sent. A price you only see
  // in the response is a bill, not a price.
  const [price, setPrice] = useState(null);
  // Each picker opens on what the member chose last time (else what they
  // choose most) — per instrument, since a rap style is not a drum style. The
  // option lists arrive with `price`, so the memory is re-applied once they do
  // and only ever lands on a value the server still offers.
  // `price.usual` is what the server read off the member's own past takes.
  const usual = price?.usual || {};
  // A coach that watches (a dance, a scene, a mime). A scene has a kind, Drama or Comedy, where music has a genre.
  const watched = WATCHED[appKey];
  const genreNames = watched?.scene ? SCENE_GENRES : GENRES;
  const [genre, setGenre, setGenreQuiet] = useRemembered(`${appKey}.genre`, watched?.scene ? "Drama" : "R&B", genreNames, usual.genre);
  const [range, setRange] = useRemembered(`${appKey}.range`, "tenor",
    price?.ranges ? [...(price.range_auto ? [price.range_auto] : []), ...price.ranges.map((r) => r.key)] : undefined, usual.target || price?.range_auto);
  // Auto-detect in the range menu: the coach hears it in the same listen that scores the take, so nothing extra is sent.
  const autoRange = !!price?.range_auto && range === price.range_auto;
  const [result, setResult] = useState(null);
  const [difficulty, setDifficulty, setDifficultyQuiet] = useRemembered(`${appKey}.difficulty`, "builder",
    price?.difficulties && [...(price.level_auto ? [price.level_auto.key] : []), ...price.difficulties], price?.level_auto?.key || usual.difficulty);
  // Auto-detect for difficulty: the server levels the member from their past scores and says which level before the press.
  const levelAuto = result?.level_auto || price?.level_auto;
  const autoLevel = !!levelAuto && difficulty === levelAuto.key;
  const levelName = (v) => (levelAuto && v === levelAuto.key ? autoLabel({ kind: "set", genre: DIFFICULTY_LABEL[levelAuto.level] || levelAuto.level }) : DIFFICULTY_LABEL[v] || v);
  // Have the coach judge the WRITING as well as the performance. Off by
  // default and deliberately so: somebody working on breath control has not
  // asked for their lyrics to be marked, and scoring a member on something
  // they did not submit for scoring is how a coach stops being trusted.
  //
  // Only offered where the server says the coach can do it (`rates_lyrics`) —
  // a drum take has no words, and a toggle a screen cannot honour is the
  // switch that changes nothing.
  const [rateLyrics, setRateLyrics] = useState(false);
  const [extra, setExtra] = useState({});
  // Have the coach judge the RECORDING as well as the playing. Off by default
  // for the same reason as lyrics, and one more: most takes here are a phone in
  // a bedroom, so a coach that scored production by default would be marking
  // somebody down for their room — a number they could raise by buying an
  // interface rather than by getting better.
  const [rateMix, setRateMix] = useState(false);
  // Which verses or choruses of the song are the member's (none = the whole take is theirs).
  const [myParts, setMyParts] = useState([]);
  // SongZ hears one finished song, not a take: the upload leads, there is no camera or practice beat, and the member can
  // say who is on it (the report scores each of them).
  const wholeSong = appKey === "songz";
  // DanceZ is scored from the picture: the camera and a video file are the ways in, and nothing here offers a sound-only take
  // the server would refuse. Known by name too, so the mic never flashes up while the price loads.
  const visual = !!watched || !!price?.visual;
  const seen = watched || WATCHED.dancez;
  const [artists, setArtists] = useState([]);
  const lineupField = wholeSong ? artistsField(artists) : "";
  const [partDraft, setPartDraft] = useState("");
  // The scoring options are folded by default; open is the member's choice and is kept.
  const [optsOpen, setOptsOpenState] = useState(readOptsOpen);
  const setOptsOpen = (open) => { setOptsOpenState(open); writeOptsOpen(open); };
  // RapZ picks a style the way SingZ picks a range. The list comes from the
  // server profile, so the coach is judging against the same names the picker
  // offered rather than a second list kept over here.
  const [style, setStyle] = useRemembered(`${appKey}.style`, "",
    price?.styles ? price.styles.map((v) => v.label) : undefined, usual.style);
  // A post handed over from PostZ. It is a take that is already recorded and
  // already stored, so there is nothing to upload: the coach is given the
  // post's id and reads the file itself. Null the rest of the time.
  const [fromPost, setFromPost] = useState(null);
  // A reel or video by its address (YouTube, Shorts included). Other reel apps are
  // told before the press to attach the file instead — the server's sentences.
  const [linkUrl, setLinkUrl] = useState("");
  // The handed-over recording failed to load. Not the same as "too big" — the
  // file is gone, and the send button must not be the thing that discovers it.
  const [takeGone, setTakeGone] = useState(false);
  const [blob, setBlob] = useState(null);
  // Auto-detect in the Genre menu listens to a file, so a handed-over post (it says its genre) and a link keep the picked one.
  const canAutoGenre = !trial && !IN_SHELL_COACH && !watched?.scene && !fromPost && !(linkUrl.trim() && !blob);
  const auto = useGenreAuto({ file: blob, onDetect: setGenreQuiet, enabled: canAutoGenre });
  const pickGenre = (g) => { if (g !== AUTO) setGenre(g); auto.choose(g === AUTO); };
  // Video takes are scored on delivery and breath as well as sound, so the
  // preview has to be a <video> or the member can't check what they sent.
  const [isVideo, setIsVideo] = useState(false);
  const [takeName, setTakeName] = useState("take.webm");
  // Lets a host screen (the free door's Inspiration) see the take that is in the recorder, as a file.
  useEffect(() => { onTake?.(blob, takeName); }, [blob, takeName]); // eslint-disable-line react-hooks/exhaustive-deps
  const [url, setUrl] = useState("");
  const [recording, setRecording] = useState(false);
  // The words on screen while recording: this coach's last ones, kept on the device.
  const onScreen = useTabActive();
  const [reading, setReading] = useState(false);
  const [words, setWords] = useState(() => { try { return cleanLyrics(JSON.parse(localStorage.getItem(`mcz_read_${appKey}`) || "null")); } catch { return null; } });
  const keepWords = useCallback((w) => { setWords(w); try { localStorage.setItem(`mcz_read_${appKey}`, JSON.stringify(w)); } catch { /* this visit only */ } }, [appKey]);
  const [secs, setSecs] = useState(0);
  const [asking, setAsking] = useState(false);   // waiting on the browser's mic/camera permission
  const askId = useRef(0);                         // a Cancel bumps it, so a late grant does not start recording
  // Bytes recorded so far. Hints can be ignored; bytes cannot — this is what
  // the size stop actually reads, and what the member watches climb.
  const [bytes, setBytes] = useState(0);
  const [busy, setBusy] = useState(false);
  // The score is the point of the screen, and it lands BELOW a recorder and a
  // history panel. Bring it into view when it arrives so it is the first thing
  // seen, not something to scroll for.
  const resultRef = useRef(null);
  useEffect(() => {
    if (result && resultRef.current) resultRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [result]);
  const [msg, setMsg] = useState("");
  // Why the recorder stopped itself, when it did. Kept apart from `msg`: an
  // auto-stop is not an error — the take is good, it just ended on its own, and
  // dressing it in the red warning box would read as a failure.
  const [stopNote, setStopNote] = useState("");
  // Why the last mic attempt failed, kept so the trial can stop offering a
  // button that cannot work here. Funnel: one browser pressed Record 21 times
  // into a refusal while upload sat unused.
  const [micWhy, setMicWhy] = useState("");
  // Show upgrade prompt when upload limit is hit
  const [showUploadLimitPrompt, setShowUploadLimitPrompt] = useState(false);
  // "take" = the member's own performance. "reference" = somebody else's track,
  // listened to and forgotten: the server enforces it (`reference` on the POST)
  // and writes nothing that measures the member. Members only - the trial's one
  // free take is for a stranger's own performance.
  const [mode, setMode] = useState("take");
  const refMode = !trial && mode === "reference" && !!price?.reference?.available;
  // True for a file the member picked (not one recorded here): that is the only take whose owner is in
  // doubt, so it is the only one asked "whose is this?". Switching the answer keeps the file.
  const [uploaded, setUploaded] = useState(false);
  const [scoringElapsed, setScoringElapsed] = useState(0);
  // Bytes on the wire: { loaded, total, pct, bytesPerSecond, etaSeconds, done }
  // while the take uploads, null once the server has it. Only the multipart
  // path can produce this — a take handed over from PostZ is already stored,
  // so there is nothing to send and nothing to measure.
  const [upload, setUpload] = useState(null);
  // The smaller copy the coach gets instead of a big take. It is started the moment there is a take (`copyRef`), so it is
  // usually ready before Send is pressed; `copy` is what the line beside Send says about it ({ pct } while it is made, then
  // { before, after }), and `packing` is { pct } only when Send has to wait for the end of it. The original `blob` is never
  // replaced - posting and storage still use it.
  const copyRef = useRef(null);
  const [copy, setCopy] = useState(null);
  // The original on its way to their uploads after the score: { pct }, or { error } with `retry`.
  const [saving, setSaving] = useState(null);
  const [packing, setPacking] = useState(null);
  // Optional, because a smaller copy is a different file to the one that was
  // recorded and nobody has measured the coach's scores on both. Default ON
  // (it makes big uploads several times faster); a member who wants the
  // original scored as-is turns it off, and the choice is remembered on this
  // device. Storage can throw (private window), so every touch is guarded.
  const [smallerCopy, setSmallerCopy] = useState(() => {
    try { return localStorage.getItem("mcz_coach_smaller_copy") !== "0"; } catch { return true; }
  });
  // Keep this take: per take, and remembered once chosen. What it starts as is the plan's call (`keeps_by_default` from the
  // server: Premium and StatZ start ticked, Free starts off), and a choice made on this device always beats it. What is kept is
  // somebody's voice, so the screen says which it is and how to change it; the privacy policy says the same. Keeping sends the ORIGINAL
  // (the smaller copy is for scoring only), and the file then counts against their storage like any upload.
  const [keepChoice, setKeepChoice] = useState(() => {
    try { const v = localStorage.getItem("mcz_keep_take"); return v === "1" ? true : v === "0" ? false : null; } catch { return null; }
  });
  const keepsByDefault = !!price?.keeps_by_default;
  const keep = keepChoice ?? keepsByDefault;
  function chooseKeep(on) {
    setKeepChoice(on);
    try { localStorage.setItem("mcz_keep_take", on ? "1" : "0"); } catch { /* per-device convenience only */ }
  }
  function chooseSmallerCopy(on) {
    setSmallerCopy(on);
    try { localStorage.setItem("mcz_coach_smaller_copy", on ? "1" : "0"); } catch { /* per-device convenience only */ }
  }
  // Why the last send came back with nothing, or "". Separate from `msg`
  // because a visitor at the trial door needs the way FORWARD, and a red line
  // is not one — see the card below.
  // The whole failure, not a label for it: {why, status, data}. The server
  // says something specific on every one of these — which cap, which cause —
  // and a card that keeps only a category throws that away.
  const [failed, setFailed] = useState(null);
  const rec = useRef(null);
  const chunks = useRef([]);
  const fileInput = useRef(null);
  // Inside Instagram and the like the page is refused the microphone, but the phone's own camera still opens from a file button.
  const camInput = useRef(null), filming = trial && INAPP;
  const sendBtn = useRef(null);
  // A take is ready: the next thing to press is brought to them, or on a phone it sits under the screen.
  useEffect(() => { if (!trial || !blob) return undefined; const t = setTimeout(() => sendBtn.current?.scrollIntoView({ block: "center", behavior: "smooth" }), 350); return () => clearTimeout(t); }, [trial, blob]);
  // WHAT THE MICROPHONE IS ACTUALLY SENDING, while it is being sent.
  //
  // "The microphone was open but captured nothing" names three possible causes
  // — muted input, wrong device, or a take too short to encode — and cannot
  // say which. That is the exact fault the recorder audit was about: every
  // failure reported a cause that was not the cause. Bytes arriving is not the
  // same question as sound arriving, either: a muted input still produces a
  // perfectly valid file full of silence, which the coach then refuses with a
  // 502 after the visitor has already spent their one free take.
  //
  // So the level is measured off the live stream and shown while recording. A
  // meter that never moves is the member's answer before they finish
  // performing, not ours afterwards.
  const meter = useRef(null);         // {ctx, analyser, raf, peak, source}
  const [level, setLevel] = useState(0);      // 0-1, right now
  const [heard, setHeard] = useState(false);  // did it ever cross the floor
  // The device the browser actually opened. When somebody has three inputs and
  // the browser picked the HDMI one, this is the only thing on screen that
  // says so.
  const [inputName, setInputName] = useState("");
  // Whether the take now running came from the camera. A ref, not state,
  // because the size stop reads it from inside the recorder's own callback.
  const videoRec = useRef(false);
  // The live camera, while it is recording. Without it a video take is
  // recorded blind: you cannot tell whether you are in frame, whether the
  // light is usable, or — before the facingMode fix above — that you were
  // pointing the wrong camera at the ceiling. A recorder you cannot see
  // yourself in is one people press once.
  const preview = useRef(null);
  const [previewOn, setPreviewOn] = useState(false);

  /** One step of the JOIN funnel, from the trial door only.
   *
   * Trial-only because that is what the funnel measures — a member's recorder
   * is not a step on the way to having an account, and counting both would
   * put K-Oth's own takes in the number that says whether strangers get a
   * score. The kinds are the server's closed set (FUNNEL_KINDS); anything
   * else is dropped with a 400 and measures nothing, which is exactly what
   * happened to the four `boss_take_*` names this replaced. */
  function step(kind, meta = {}) {
    if (!trial) return;
    try {
      track(kind, { app_key: appKey, ...meta });
    } catch {
      // Belt and braces, and earned: the calls this replaced sat OUTSIDE the
      // try blocks around them, so one bad line in the measurement took the
      // recorder down with it. `track` guards itself, but the guard that
      // matters is the one between a measurement and the feature it measures
      // — and it belongs here, once, rather than at six call sites.
    }
  }

  // The size ceiling, in bytes, as published by the server. One copy of the
  // number, on the server, where the transport that imposes it lives.
  const capBytes = price?.max_mb ? price.max_mb * 1024 * 1024 : 0;
  // What may be PICKED is the plan's own size for one file (Corey: StatZ should be higher than 300MB); what is SENT still fits capBytes.
  const upLimit = useUploadLimit();
  const pickMb = trial ? price?.max_mb || 0 : Math.max(price?.max_mb || 0, upLimit.mb || 0);
  const tooBig = !!blob && sizeVerdict(blob.size, capBytes, false) === "too_big";
  // The longest the server will now let a take run before it gives up and
  // says so. From the server, because a ceiling the screen invented would be
  // the second place that number lives — and the whole point of showing it is
  // that it is the real one.
  const coachCeiling = price?.coach_budget_seconds || 0;

  // Re-asked after the member switches the engine that writes the answer, so the price beside the button is the
  // price of the engine shown, never the one before.
  const [priceAsk, setPriceAsk] = useState(0);
  const reloadPrice = () => new Promise((done) => { setPriceAsk((n) => n + 1); setTimeout(done, 0); });
  useEffect(() => {
    // The trial's "one free take each" is counted per BROWSER now, not per IP
    // address — a carrier's shared CGNAT address meant one stranger spent the
    // take for everybody behind it. The server needs the same id the funnel
    // uses, on the GET as well as the POST, or the door reports availability
    // it will not honour a moment later.
    api(trial ? `${path}?anon_id=${encodeURIComponent(anonId())}` : path, { auth: !trial })
      .then((p) => {
        setPrice(p);
        onReady?.();
      })
      .catch(() => {
        onReady?.();
      });
  }, [path, trial, onReady, priceAsk]);
  // The engine the ⚡ is priced on: the Claude that will write the answer, when there is a second pass at all.
  const answerEngine = price?.think?.configured ? price?.think?.engine?.key || null : null;

  const attachRef = useRef(null);
  // A post arriving from PostZ. The trial door is for people with no account
  // and therefore no posts, so it never listens.
  useEffect(() => {
    if (trial) return undefined;
    return onHandoff(appKey, (h) => {
      // A recording made elsewhere on this screen (Sing along, Ride the beat, Song map), still in the tab's memory: it lands in the recorder exactly as
      // one made here does, and nothing is sent until Send. A tab that reloaded in between has lost it, and says so.
      if (h?.kind === "clip" && String(h.url || "").startsWith("blob:")) {
        fetch(h.url).then((r) => r.blob()).then((b) => { setMode("take"); attachRef.current(b, h.name || "take.webm", false, true); })
          .catch(() => setMsg("That recording is no longer in this tab. Do it again, or record it here."));
        return;
      }
      // A post, or a page of the member's own diary — a voice note kept in
      // JournalZ is a take like any other, and it is already stored, so it
      // rides as an id exactly like a post does.
      if (!((h?.kind === "post" && h.post_id)
            || (h?.kind === "journal" && h.journal_id)
            || (h?.kind === "upload" && h.upload_id))) return;
      setMode("take");     // a handed-over post is the member's own take
      setFromPost(h);
      setTakeGone(false);
      setResult(null);
      setMsg("");
      setStopNote("");
      // The post already says what it is. Its genre seeds the picker so the
      // coach isn't asked to score a Drill verse as "unspecified" — the member
      // can still change it before sending.
      if (h.genre) setGenreQuiet(h.genre);
    });
  }, [appKey, trial]);

  // Object URLs must be revoked or every take leaks for the life of the page.
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [recording]);

  // Stop on time — video only. Audio at speech bitrates needs a quarter of an
  // hour to reach the size cap, and a song section can legitimately run long;
  // the size stop covers it without putting a clock on singing.
  useEffect(() => {
    if (recording && videoRec.current && secs >= VIDEO_MAX_SECONDS) {
      stopRec(`Stopped at ${VIDEO_MAX_SECONDS} seconds — that's a full Boss Take. Send it, or record another.`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording, secs]);

  // Opening another app no longer ends a take: the shell keeps this screen
  // mounted while it records, and its bar carries a Stop (recordingHold.js).
  useRecordingHold({ recording, label: "a take for the coach", stop: () => stopRec() });
  // ...and if this screen really is going away (signed out, a crash above it),
  // the recorder goes with it. It used to be left running with the microphone
  // open and nothing on any screen that could close it.
  useEffect(() => () => {
    releaseRecorder(rec.current);
    const m = meter.current;
    meter.current = null;
    if (m) {
      try { cancelAnimationFrame(m.raf); } catch { /* nothing to cancel */ }
      try { m.ctx.close(); } catch { /* already closed */ }
    }
  }, []);

  // In the SkillZ app every coach stays mounted, only hidden, when the member moves to
  // another one (standalone/skillz/Shell.jsx) — so a recorder left running would keep
  // the microphone, and the camera, open under a screen nobody can see. The shell says
  // which screen it left; this one stops its own recorder.
  useEffect(() => {
    if (!IN_SKILLZ) return undefined;
    const leave = (e) => {
      if (e.detail === appKey) stopRec("Recording stopped when you left this screen. What it caught is still here — send it, or record another.");
    };
    window.addEventListener("mcz-shell-leave", leave);
    return () => window.removeEventListener("mcz-shell-leave", leave);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appKey]);

  // Track elapsed time while scoring is in progress
  // Counted from when SCORING starts, not from the click. The ceiling shown
  // beside it (`coach_budget_seconds`) is the server's, and the server's clock
  // only starts once the whole file has arrived — so a 129MB take that spent
  // five minutes uploading read "05:02 of up to 02:00" on a run that was fine.
  // While bytes are still going up the clock holds at zero; it is the upload
  // bar's turn to speak.
  const uploading = !!(upload && !upload.done) || !!packing;
  useEffect(() => {
    if (!busy) return;
    if (uploading) { setScoringElapsed(0); return; }
    const t = setInterval(() => setScoringElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [busy, uploading]);

  // Make the coach's copy while they look the take over, so Send has less to do.
  useEffect(() => {
    setCopy(null); copyRef.current = null;
    if (!blob || !smallerCopy) return undefined;
    const job = startCoachCopy(blob, { isVideo, onChange: ({ done, result: made }) => {
      if (copyRef.current !== job) return;
      setCopy(made ? (made.compressed ? { before: made.originalBytes, after: made.newBytes } : null) : { pct: Math.round(done * 100) });
    } });
    copyRef.current = job;
    return () => { job.stop(); if (copyRef.current === job) copyRef.current = null; };
  }, [blob, isVideo, smallerCopy]);

  attachRef.current = attach;
  function attach(b, name, video = false, recorded = false) {
    if (visual && !video && (b.type || "").startsWith("audio/")) {
      return setMsg(price?.needs_video || "This coach watches you, so it needs a video, not just sound.");
    }
    // Checked here rather than on submit, because the server sends the take to
    // a model that caps the whole request — an oversize take fails upstream and
    // comes back as "the coach couldn't process that", which blames the take
    // instead of the size. Say it before the upload, not after.
    const capMb = price?.max_mb;
    const overPlan = b.size > pickMb * 1024 * 1024;
    // The limit is on what is SENT, so a big take with a smaller copy coming is let in and checked again at Send.
    if (sizeVerdict(b.size, capBytes, !skipReason(b, video || (b.type || "").startsWith("video/")), pickMb * 1024 * 1024) === "too_big") {
      // The server says WHOSE limit this is, because it can now be either: the
      // coach's own judgement about what one take is, or this member's tier
      // upload limit when that binds first. Reading a StatZ member's refusal as
      // their tier's is how somebody concludes the plan they paid for is being
      // ignored — and telling a Free member it ISN'T their tier when it is, is
      // the same lie pointing the other way. Fall back only for an old server.
      setMsg(overPlan && pickMb > capMb
        ? `That take is ${sizeLabel(b.size)}. Your plan takes files up to ${planSize(pickMb)}. Trim it to the part you want scored.`
        : `That take is ${(b.size / 1024 / 1024).toFixed(1)}MB — keep it under ${capMb}MB. `
        + (price?.max_mb_why
           || "Trim it to the section you want scored, or record video at a shorter length."));
      setShowUploadLimitPrompt(true);
      step("try_failed", { why: "too_big" });
      setFailed({ why: "too_big", status: 0, data: {} });
      return;
    }
    if (url) URL.revokeObjectURL(url);
    // Keep the filename in state rather than assigning onto the Blob: File.name
    // is a read-only getter, so Object.assign threw and swallowed the attach.
    setBlob(b);
    // A fresh take replaces the handed-over post. Both loaded at once would
    // leave the Send button ambiguous about which one it is spending on.
    setFromPost(null); setTakeGone(false);
    setIsVideo(video || (b.type || "").startsWith("video/"));
    setTakeName(name || b.name || (video ? "take-video.webm" : "take.webm"));
    setUrl(URL.createObjectURL(b));
    setResult(null);
    setMsg("");
    setUploaded(!recorded);
    if (!recorded) step("try_attach");
  }

  // Anything above this counts as "the input is live". It is deliberately
  // low — a fifth of a percent of full scale — because the job is telling
  // SILENCE from SOUND, not judging whether somebody sang loudly enough. Room
  // tone from a working microphone clears it easily; a muted input does not
  // clear it at all.
  const SILENCE_FLOOR = 0.002;

  function startMeter(stream) {
    // Best-effort, and nothing downstream depends on it. If WebAudio is
    // unavailable or the context will not start, the meter simply never
    // reports — which leaves the recorder exactly as it was, rather than
    // making a claim about the take from a measurement that did not run.
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);
      // NOT connected to ctx.destination, deliberately: that would play the
      // member's own microphone back through their speakers, which is
      // feedback in a room with no headphones.
      const buf = new Float32Array(analyser.fftSize);
      const state = { ctx, analyser, source, raf: 0, peak: 0 };
      const tick = () => {
        analyser.getFloatTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        const rms = Math.sqrt(sum / buf.length);
        state.peak = Math.max(state.peak, rms);
        setLevel(rms);
        if (rms > SILENCE_FLOOR) setHeard(true);
        state.raf = requestAnimationFrame(tick);
      };
      state.raf = requestAnimationFrame(tick);
      meter.current = state;
    } catch {
      meter.current = null;
    }
  }

  function stopMeter() {
    const m = meter.current;
    meter.current = null;
    setLevel(0);
    if (!m) return null;
    try { cancelAnimationFrame(m.raf); } catch { /* nothing to cancel */ }
    try { m.source.disconnect(); } catch { /* already gone */ }
    // `running` is the only state a reading can be trusted from. A context the
    // autoplay policy left suspended produces a flat line that looks exactly
    // like a muted microphone, and reporting that as silence would be this
    // recorder's oldest bug wearing a new hat.
    const ran = m.ctx.state === "running";
    try { m.ctx.close(); } catch { /* already closed */ }
    return ran ? m.peak : null;
  }

  async function startRec(video = false, relaxed = false) {
    setMsg(""); setStopNote("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      // The usual cause is not the browser. `mediaDevices` is undefined on any
      // origin that isn't https (or localhost), and "this browser can't
      // record" sends somebody to install a different browser to fix a URL.
      if (typeof window !== "undefined" && window.isSecureContext === false) {
        step("try_mic_denied", { video, why: "insecure" });
        setMicWhy("insecure");
        return setMsg("Recording needs a secure (https) connection — this page isn't on one. "
          + "Upload a clip instead and the coach scores it the same.");
      }
      step("try_mic_denied", { video, why: "other" });
      setMicWhy("other");
      return setMsg("This browser can't record. Upload a clip instead — it scores the same.");
    }
    if (!relaxed) step("try_record", { video });
    // While the browser decides. A phone that has had the prompt dismissed before shows it only as a small icon
    // (Chrome's quiet permission UI), or not at all, and the page waits on an answer that never comes — which
    // reads as a dead button. So the wait is said out loud from the first moment, with the way round it.
    setAsking(true);
    const myAsk = ++askId.current;
    try {
      const stream = await openInput(
        relaxed ? { audio: true, ...(video ? { video: true } : {}) } :
        video
          // `max`, not bare values. A bare `width: 640` is an IDEAL the camera
          // may overshoot, and overshoot it did — straight to 1080p.
          ? { audio: true,
              video: { width: { max: 854 }, height: { max: 480 },
                       frameRate: { max: 30 },
                       // THE FRONT CAMERA. With no facingMode a phone hands
                       // back the BACK camera, so a member who pressed
                       // "record on camera" to sing was filming the ceiling —
                       // and with no preview (below) there was nothing on
                       // screen to tell them. That is most of what "the camera
                       // doesn't work" actually was.
                       //
                       // `ideal`, never `exact`: exact fails outright on a
                       // laptop with one camera, which would turn a wrong
                       // camera into no camera.
                       facingMode: { ideal: "user" } } }
          : { audio: true });
      if (askId.current !== myAsk) { stream.getTracks().forEach((t) => t.stop()); return; }   // cancelled while it waited
      setAsking(false);
      chunks.current = [];
      setBytes(0);
      videoRec.current = video;
      setHeard(false);
      setLevel(0);
      const audioTrack = stream.getAudioTracks()[0];
      // Held as a local as well as in state. `onstop` closes over the values
      // that existed when `startRec` ran, so reading `inputName` in there
      // would always give the PREVIOUS take's device — a stale closure is how
      // a message that exists to name the right cause ends up naming the
      // wrong one, which is the whole fault being fixed here.
      const label = audioTrack?.label || "";
      setInputName(label);
      // `muted` on a track means the SOURCE is delivering nothing — the
      // browser's own word for it, not a guess. Known before the member
      // performs, so it is said before rather than after.
      if (audioTrack && audioTrack.muted) {
        stream.getTracks().forEach((t) => t.stop());
        setPreviewOn(false);
        step("try_failed", { why: "empty" });
        return setMsg(`"${audioTrack.label || "That input"}" is open but sending no audio — `
          + "it's muted at the device or the operating system. Unmute it, pick a "
          + "different input, or upload a clip instead.");
      }
      startMeter(stream);
      if (video) {
        setPreviewOn(true);
        // Attached after the element mounts. `muted` is not cosmetic: an
        // unmuted preview plays the member's own microphone back through
        // their speakers, which is feedback in a room without headphones —
        // the same reason the level meter never connects to the destination.
        setTimeout(() => {
          if (preview.current) {
            preview.current.srcObject = stream;
            preview.current.play?.().catch(() => { /* autoplay policy; the
              frame still shows, and this is a preview rather than playback */ });
          }
        }, 0);
      }
      // Same reason: `secs` in `onstop` would be whatever it was at the moment
      // recording started, which is zero.
      const startedAt = Date.now();
      // Ask for a modest bitrate on video so a minute of take lands inside the
      // size cap. This is a HINT and phones ignore it — the byte count below is
      // what actually holds the line.
      const mimeType = bestMime(video);
      const mr = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        ...(video ? { videoBitsPerSecond: 900_000 } : { audioBitsPerSecond: 96_000 }),
      });
      // The stop that can't be argued with. A timeslice makes the recorder hand
      // over a chunk every second instead of one blob at the end, so we can
      // total the real bytes as they arrive and stop at the published cap —
      // whatever the browser decided to do with resolution, codec or bitrate.
      mr.ondataavailable = (e) => {
        if (!e.data.size) return;
        chunks.current.push(e.data);
        const total = chunks.current.reduce((n, c) => n + c.size, 0);
        setBytes(total);
        // Stop BELOW the cap, not at it. stop() flushes one more chunk, so
        // leaving room for two seconds of the heaviest second seen so far keeps
        // the finished take inside the limit — otherwise the size stop would
        // hand attach() a file attach() then refuses, losing the take twice.
        const headroom = 2 * chunks.current.reduce((n, c) => Math.max(n, c.size), 0);
        if (capBytes && total + headroom >= capBytes) {
          stopRec(`Stopped near ${price.max_mb}MB — that's as much as the coach can take in one go. `
            + "It's still a take: send it, or record a shorter one.");
        }
      };
      mr.onerror = (e) => {
        setMsg(`The recorder stopped with an error (${e?.error?.name || "unknown"}). `
          + "Upload a clip instead — it scores the same.");
        step("try_failed", { why: "empty" });
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setPreviewOn(false);
        if (preview.current) preview.current.srcObject = null;
        // null means the meter never ran, so it gets no opinion. A reading of
        // 0 from a context that DID run is a fact.
        const peak = stopMeter();
        const named = label ? `"${label}"` : (video ? "The camera" : "The microphone");
        const held = (Date.now() - startedAt) / 1000;
        // ...and a take too short for the analyser to have sampled anything is
        // not evidence either. Verified in a browser rather than reasoned
        // about: a 300ms take of a REAL tone came back reading zero peak and
        // was reported as silent, which is this recorder's oldest bug — a
        // message naming a cause that was not the cause — reintroduced by the
        // thing written to end it. Below the floor, the meter says nothing.
        const MEASURABLE_AFTER = 1.5;
        const silent = peak !== null && peak <= SILENCE_FLOOR && held >= MEASURABLE_AFTER;
        // A take with no bytes in it is not a take.
        //
        // This attached whatever it had, including nothing — which is exactly
        // what a 0:00 / 0:00 player is: an empty Blob wearing a filename. The
        // send then uploaded zero bytes, the coach answered 502, and it cost
        // the visitor their one free take to find out. Refuse it here, where
        // the reason is still knowable.
        const total = chunks.current.reduce((n, c) => n + c.size, 0);
        if (!total) {
          setRecording(false);
          step("try_failed", { why: "empty" });
          // Three different causes, and until the meter existed this line had
          // to list all three and let the member guess. Now it can say which.
          if (held < 2) {
            return setMsg("That was too short for the recorder to produce anything — "
              + "it writes the file in one-second pieces. Hold it for a few seconds; "
              + "eight is enough to score.");
          }
          if (silent) {
            return setMsg(`${named} was open and never heard a sound — the level meter `
              + "stayed flat the whole way through. It's muted, or the browser is on a "
              + "different input than you think. Pick another input, or upload a clip.");
          }
          return setMsg(`${named} was open but the recorder produced no file. `
            + "That's the browser rather than your input — upload a clip instead, "
            + "it scores the same.");
        }
        // Bytes without sound. A muted input still produces a perfectly valid
        // file full of silence, and sending it costs a free take to be told
        // the audio was silent. Said here, where the take is still in hand:
        // it is attached either way, because a meter that got it wrong must
        // not be the reason somebody loses a performance.
        if (silent) {
          setStopNote(`Recorded, but ${named} never rose above silence for the whole take. `
            + "If that's not right, check the input and record again — the coach can't "
            + "score a silent file.");
        }
        // Keep the recorder's own mime — the server normalises it — but give
        // the file an extension that matches, so an attached-file round trip
        // and a recorded one look the same to everything downstream.
        const type = mr.mimeType || (video ? "video/webm" : "audio/webm");
        const ext = type.includes("mp4") ? "mp4" : type.includes("ogg") ? "ogg" : "webm";
        attach(new Blob(chunks.current, { type }),
               `${video ? "take-video" : "take"}.${ext}`, video, true);
      };
      rec.current = mr;
      // One chunk a second. Without a timeslice the recorder holds everything
      // until stop(), and the first time we'd learn a take was 1.4GB is after
      // it was performed.
      mr.start(1000);
      setMicWhy("");
      setSecs(0);
      setRecording(true);
      playSound("record_start");
    } catch (err) {
      setAsking(false);
      const { why, msg: line, retry } = mediaError(err, video);
      // Our constraints were impossible on this device. That is ours to fix,
      // not something to hand the member as a refusal — one retry with plain
      // settings, then whatever it says the second time is real.
      if (retry && !relaxed) {
        setMsg(line);
        return startRec(video, true);
      }
      step("try_mic_denied", { video, why });
      setMicWhy(why);
      setMsg(line);
    }
  }

  // `note` is set when the recorder stopped ITSELF — on time or on size. A
  // member pressing Stop gets no note; they know why it stopped.
  function stopRec(note = "") {
    if (rec.current?.state !== "recording") return;
    rec.current.stop();
    setRecording(false);
    playSound("record_stop");
    if (note) setStopNote(note);
  }

  function discard() {
    if (url) URL.revokeObjectURL(url);
    setBlob(null); setIsVideo(false); setUrl(""); setResult(null); setMsg(""); setSecs(0);
    setBytes(0); setStopNote(""); setShowUploadLimitPrompt(false); setFailed(null); setUploaded(false);
  }

  // Answer "whose is this file?" without losing it: switchMode() discards, this does not.
  function pickWhose(next) {
    if (next === mode || busy || recording) return;
    setMode(next);
  }

  function switchMode(next) {
    if (next === mode || busy || recording) return;
    discard();
    setFromPost(null); setTakeGone(false);
    setMode(next);
  }

  // The original, into their uploads, after the score is on screen. The server attaches it to the take it belongs to.
  async function saveOriginal(id, file, name, small = null) {
    setSaving({ id, pct: 0 });
    const f = new FormData();
    f.append("take", file, name);
    try {
      const d = await api(`/api/${appKey}/take/${id}/keep/`, { method: "POST", body: f, onProgress: (u) => setSaving({ id, pct: u?.pct || 0 }) });
      setResult((r) => (r?.take_score_id === id ? { ...r, ...d } : r));
      setSaving(null);
    } catch (e) {
      setSaving({ id, error: e.message || "The connection dropped.", retry: () => saveOriginal(id, file, name, small),
        // A huge original can keep dropping on a weak connection. The copy the coach scored is minutes shorter to send.
        saveSmall: small && (() => saveOriginal(id, small, small.name)), smallSize: small?.size });
    }
  }

  async function submit() {
    const linkTake = !blob && !fromPost && coachLinkVerdict(linkUrl, price?.links).state === "ok";
    if (!blob && !(fromPost && !refMode) && !linkTake) return;
    // An empty file is a round trip that can only fail, and on the trial door
    // it costs the visitor the one free take they came for. The recorder
    // refuses to attach a 0-byte take now; this catches the same shape
    // arriving from a file picker.
    if (blob && !blob.size) {
      step("try_failed", { why: "empty" });
      setFailed({ why: "empty", status: 0, data: {} });
      return setMsg("That file is empty — there's no audio in it to score. "
        + "Record again, or pick a different clip.");
    }
    setBusy(true); setScoringElapsed(0); setUpload(null); setMsg(""); setResult(null); setFailed(null);
    step("try_send");
    try {
      // A big audio take goes to the coach as a smaller copy; the original
      // stays in `blob` for posting. Any failure inside returns the original,
      // so this can only make the send faster, never stop it.
      let sendBlob = blob;
      let sendName = takeName;
      const wantsKept = keep && !trial && !refMode && !IN_SHELL_COACH;
      const job = copyRef.current;
      if (blob && !fromPost && job) {
        if (!job.state.result) setPacking({ pct: Math.round(job.state.done * 100) });
        const made = await job.finish((f) => setPacking({ pct: Math.round(f * 100) }), blob.size > capBytes && capBytes > 0);
        setPacking(null);
        // The thin mono fallback can't be judged as a mix, so a mix rating gets the original.
        if (made.compressed && !(made.method === "wav" && rateMix)) { sendBlob = made.file; sendName = made.file.name; }
      }
      if (sendBlob && !fromPost && sizeVerdict(sendBlob.size, capBytes, false) === "too_big") {
        step("try_failed", { why: "too_big" });
        setFailed({ why: "too_big", status: 0, data: {} });
        setMsg(`This browser couldn't make that take small enough: it's ${sizeLabel(sendBlob.size)} and the coach takes up to ${price.max_mb}MB. Trim it to the part you want scored. Nothing was charged.`);
        return;
      }
      // Kept means the ORIGINAL is kept. With a copy scored, it is saved after the score instead of holding the score up.
      const keepAfter = wantsKept && sendBlob !== blob;
      const takeGenre = (auto.on && await auto.heard()) || genre;
      // A handed-over post is already stored, so it rides as its id. Uploading
      // the same file a second time to have it coached is the dead end this
      // handoff exists to remove — and it would spend the member's storage
      // quota on a duplicate of a track they already posted.
      const body = linkTake
        ? { link: linkUrl.trim(), genre, ...(style ? { style } : {}),
            ...(refMode ? { reference: "true" } : {
              range, difficulty,
              ...(rateLyrics && price?.rates_lyrics ? { rate_lyrics: "1" } : {}),
              ...(rateMix && price?.rates_mix ? { rate_mix: "1" } : {}),
              ...(partsField(myParts) ? { my_part: partsField(myParts) } : {}),
              ...(lineupField ? { artists: lineupField } : {}),
              ...extraFields(extra, price?.wit_scores, price?.wit_never_counted) }) }
        : fromPost && !refMode
        ? { ...(fromPost.kind === "journal"
              ? { journal_id: fromPost.journal_id }
              : fromPost.kind === "upload"
                ? { upload_id: fromPost.upload_id }
                : { post_id: fromPost.post_id }),
            genre, range, difficulty, ...(style ? { style } : {}),
            // A take handed over from PostZ takes the toggle too. It was
            // missing here while the upload path had it, which is the quiet
            // half of a feature: the control renders on both screens and only
            // one of them honours it.
            ...(rateLyrics && price?.rates_lyrics ? { rate_lyrics: "1" } : {}),
            ...(rateMix && price?.rates_mix ? { rate_mix: "1" } : {}),
            ...(partsField(myParts) ? { my_part: partsField(myParts) } : {}),
            ...(lineupField ? { artists: lineupField } : {}),
            ...extraFields(extra, price?.wit_scores, price?.wit_never_counted) }
        : (() => {
            const f = new FormData();
            f.append("take", sendBlob, sendName);
            f.append("genre", takeGenre);
            if (style) f.append("style", style);
            if (refMode) {
              f.append("reference", "true");
              return f;
            }
            f.append("range", range);
            f.append("difficulty", difficulty);
            if (rateLyrics && price?.rates_lyrics) f.append("rate_lyrics", "1");
            if (rateMix && price?.rates_mix) f.append("rate_mix", "1");
            if (partsField(myParts) && !trial) f.append("my_part", partsField(myParts));
            if (lineupField) f.append("artists", lineupField);
            for (const [k, v] of Object.entries(extraFields(extra, price?.wit_scores, price?.wit_never_counted))) f.append(k, v);
            if (wantsKept && !keepAfter) f.append("keep", "1");
            // Same id as the GET above, and as the funnel's. Blank in a
            // private window, which the server reads as "unknown" rather than
            // as a visitor who has already been here.
            if (trial) f.append("anon_id", anonId());
            if (trial && trialEmail.trim() && price?.remind?.ready) f.append("email", trialEmail.trim());
            return f;
          })();
      const send = () => api(path, {
        method: "POST", body, auth: !trial,
        // Only a FormData body has bytes to report. A handed-over post is
        // already on the server, so `api` ignores this and the panel falls
        // straight through to the scoring phase, which is correct.
        onProgress: setUpload,
      });
      let out;
      try {
        out = await send();
      } catch (e) {
        // ONE automatic resend, on the trial, for a connection that dropped.
        // The only take a stranger ever sent in a month died this way, and the
        // "Send it again" button asks somebody with no reason to trust us yet
        // to try twice. Not for a timeout or a refusal: resending cannot help
        // those. Not while offline: it would fail the same way a second later.
        // Cost, accepted: if the first send did reach the coach before the
        // link died, this is a second model call and the visitor's second
        // free take.
        if (!(trial && failReason(e) === "network" && navigator.onLine !== false)) throw e;
        await new Promise((r) => setTimeout(r, 1500));
        out = await send();
      }
      setResult(out);
      if (keepAfter && out?.take_score_id) saveOriginal(out.take_score_id, blob, takeName, sendBlob);
      if (out?.score == null) {
        step("try_failed", { why: "empty" });
        setFailed({ why: "empty", status: 200, data: {} });
      }
      else step("try_scored");
      // The score landing is the moment worth hearing. The prompt it spent
      // is announced separately, and only when one was actually spent — a
      // take covered by the day's free allowance costs nothing, and saying
      // otherwise in audio would be the same lie as saying it on screen.
      // A high score gets the bigger flourish: same moment, and the number on screen says why.
      playSound(Number(out?.score_exact ?? out?.score) >= 8 ? "score_high" : "score_in");
      if (!trial && out?.cost_cents) playSound("promptz_spend");
      // A reference listen is not a result of the member's: nothing upstream
      // (post attach, history, SkillZ) gets it.
      if (!refMode) onResult?.(out);
    } catch (e) {
      setMsg(e.message || "The coach couldn't take that one.");
      setFailed({ why: failReason(e), status: e?.status, data: e?.data || {} });
      playSound("error");
      step("try_failed", { why: failReason(e) });
    } finally { setBusy(false); setPacking(null); }
  }

  // Measured in PostZ and carried over. Zero means nobody measured it, which
  // is not the same as "it fits" — the send is allowed and the server still
  // holds the wall.
  const postTooBig = !!(fromPost?.take_bytes && fromPost?.max_bytes
                        && fromPost.take_bytes > fromPost.max_bytes);
  // Either way the post can't be sent, so the recorder below is the way out
  // and must not look like the dimmed path.
  const postUnsendable = postTooBig || takeGone;

  /** Put the post back down. The recorder is free again, and the post is
   *  still in PostZ — nothing was consumed by looking at it here. */
  function dropPost() {
    setFromPost(null); setTakeGone(false); setResult(null); setMsg("");
  }

  const mmss = mmssOf(secs);

  // Whether this visitor can have a take AT ALL, answered before they perform
  // one.
  //
  // `available`, `already_used`, `configured` and `cap_reached` have been in
  // GET /api/<key>/trial/ the whole time and nothing has ever read them. So
  // the door showed a stranger a recorder, let them do a take, and refused it
  // on Send — the cost/gain rule broken the most expensive way there is,
  // because the thing they spent was a performance. `price` null means the
  // fetch failed, and a failed fetch is not a refusal: nothing is blocked.
  const blocked = trial && price && price.available === false;
  const [linkCopied, setLinkCopied] = useState(false);
  const blockedNote = !blocked ? "" : !price.configured
    ? "The coach isn't switched on right now. That's our end, not yours — nothing here will fix it, so don't spend a take on it."
    : price.already_used
      ? `You've had today's free takes ${price.per_address ? `(${price.per_address})` : ""}. An account gets you more, every day.`
      // Never phrased as something they did. The per-address ceiling was ONE
      // for most of this app's life, so a mobile carrier's shared address
      // meant a stranger spent the take and the next visitor got told they
      // had used theirs — a false accusation on the one screen a stranger
      // ever sees, and unanswerable, because there is nothing they can do
      // about somebody else's phone.
      : price.address_busy
        ? "This network has already used today's free takes — that's the connection you're on, not you. Common on mobile data, where thousands of phones share one address. An account gets you the coach on any connection."
        : price.cap_reached
          ? "Today's free takes are all spoken for — they're capped so we can keep giving them away. Tomorrow, or make an account now."
          : "The free take isn't available right now.";

  // A shut door is a funnel step. `blocked` hides EVERY control — upload, mic
  // and camera all vanish — so a visitor who was refused and one who looked
  // and left produce the same two rows: a try_view and nothing after it. 18
  // opened the trial and 1 started the recorder, and nothing could say which
  // of those the other 17 were; they need opposite fixes.
  //
  // Fired once per mount, from the state that actually drove the render, so
  // it can never disagree with what the visitor was shown.
  const toldNo = useRef(false);
  useEffect(() => {
    if (!blocked || toldNo.current) return;
    toldNo.current = true;
    step("try_blocked", {
      why: !price.configured ? "not_configured"
        : price.already_used ? "already_used"
        // Ordered above cap_reached because it is the narrower claim, and
        // below already_used because a visitor who really has had their take
        // should be told that rather than blamed on their network.
        : price.address_busy ? "address_busy"
        : price.cap_reached ? "cap_reached"
        : undefined,
    });
  }, [blocked, price]);

  const challengeCard = !refMode && price?.challenge && (
    <WeeklyChallenge appKey={appKey} challenge={price.challenge}
      onSetup={(c) => { if (genreNames.includes(c.genre)) { setGenreQuiet(c.genre); auto.pin(); } setDifficultyQuiet(c.difficulty); }} />
  );
  // What the take will be judged on, in one line, so the options can stay folded
  // and the member still reads them before recording.
  const scoringLine = scoringSummary({
    genre: auto.on ? (auto.state.kind === "set" ? `${genre} (auto)` : "Auto-detect genre") : genre, style, difficulty: refMode ? "" : autoLevel ? `${DIFFICULTY_LABEL[levelAuto.level] || levelAuto.level} (auto)` : levelName(difficulty),
    lyrics: !!price?.rates_lyrics && !refMode && rateLyrics,
    extras: refMode ? 0 : Object.keys(price?.wit_scores || {}).filter((k) => extra[k]?.on).length,
    mix: !!price?.rates_mix && !refMode && rateMix,
  }) + (!refMode && !trial && partsLine(myParts) ? ` · ${partsLine(myParts)}` : "");
  const settings = (
    <>
      <div className="grid gap-2 sm:grid-cols-3">
        <label className="text-[11px] text-white/50">
          {watched?.scene ? "Kind of scene" : "Genre"}
          <select data-memo="own" value={auto.on ? AUTO : genre} onChange={(e) => pickGenre(e.target.value)} className="neon-input !py-2 text-xs">
            {canAutoGenre && <option value={AUTO}>{autoLabel(auto.state)}</option>}
            {(watched?.scene ? SCENE_GROUPS : GENRE_GROUPS).map((grp) => (
              <optgroup key={grp.key} label={`${grp.emoji} ${grp.label}`}>
                {grp.genres.map(([name, emoji]) => (
                  <option key={name} value={name}>{name} {emoji}</option>
                ))}
              </optgroup>
            ))}
          </select>
          {!auto.on && <UsualHint field={`${appKey}.genre`} value={genre} onUse={setGenre} allowed={genreNames} server={(price?.usual_top || {}).genre} />}
        </label>
        {price?.range_label && !refMode && (
          <label className="text-[11px] text-white/50">
            {price.range_label}
            <select data-memo="own" value={range} onChange={(e) => setRange(e.target.value)} className="neon-input !py-2 text-xs">
              {price.range_auto && <option value={price.range_auto}>{autoLabel({ kind: "set", genre: (price.ranges || []).find((r) => r.key === result?.range_heard)?.label })}</option>}
              {(price.ranges || []).map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
            </select>
            {autoRange && <span className="block pt-1 text-white/60">The coach hears it while it scores your take. Nothing extra is sent.</span>}
            <UsualHint field={`${appKey}.range`} value={range} onUse={setRange} allowed={(price.ranges || []).map((r) => r.key)} server={(price?.usual_top || {}).target}
                       label={(v) => (price.ranges || []).find((r) => r.key === v)?.label || v} />
          </label>
        )}
        {price?.style_label && (
          <label className="text-[11px] text-white/50">
            {price.style_label}
            <select data-memo="own" value={style} onChange={(e) => setStyle(e.target.value)} className="neon-input !py-2 text-xs">
              <option value="">Any</option>
              {(price.styles || []).map((v) => <option key={v.key} value={v.label}>{v.label}</option>)}
            </select>
            <UsualHint field={`${appKey}.style`} value={style} onUse={setStyle} allowed={(price.styles || []).map((v) => v.label)} server={(price?.usual_top || {}).style} />
          </label>
        )}
        {!refMode && <label className="text-[11px] text-white/50">
          Difficulty
          <select data-memo="own" value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="neon-input !py-2 text-xs">
            {levelAuto && <option value={levelAuto.key}>{levelName(levelAuto.key)}</option>}
            {(price?.difficulties || ["starter", "builder", "performer", "stageboss"])
              .map((v) => <option key={v} value={v}>{DIFFICULTY_LABEL[v] || v}</option>)}
          </select>
          {autoLevel && <span className="block pt-1 text-white/60">{levelAuto.why}</span>}
          <UsualHint field={`${appKey}.difficulty`} value={difficulty} onUse={setDifficulty} server={(price?.usual_top || {}).difficulty}
                     label={levelName} />
        </label>}
      </div>
      {refMode ? (
        <p className="text-[11px] leading-relaxed text-white/60">
          {watched?.scene ? "Kind of scene" : "Genre"}{price?.style_label ? ` and ${price.style_label.toLowerCase()}` : ""} tell the coach what to
          listen for. Nothing here is held against you - it's their track, not your take.
        </p>
      ) : (
      <p className="text-[11px] leading-relaxed text-white/60">
        These tell the coach what to hold your take against. {watched?.scene ? "Kind of scene" : "Genre"}{price?.style_label ? ` and ${price.style_label.toLowerCase()}` : ""} set
        what Style Match is measured against;{price?.range_label ? ` ${price.range_label.toLowerCase()} is ${autoRange ? "heard from your take, and it's judged against that" : "the range it checks you aimed at"};` : ""} Difficulty sets
        how the 1-10 scale and your next goal are pitched. They change how the take is judged, not whether it is scored.
      </p>
      )}

      {/* Whose part: a song with more than one performer. The member picks every verse or
          chorus they are on; the coach scores those and grades each one. The choices and
          the sentence are the server's. Not on the trial (one stranger, one take). */}
      {price?.my_part?.choices?.length > 0 && !refMode && !trial && (
        <fieldset className="space-y-1.5 text-[11px] text-white/60" data-tour="bosstake-parts">
          <legend className="text-white/75">Which parts are yours? <span className="text-white/50">(optional — leave empty if the whole take is you)</span></legend>
          <p className="text-white/50">{price.my_part.note}</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Which parts are yours">
            {[...price.my_part.choices, ...myParts.filter((x) => !price.my_part.choices.includes(x))].map((label) => (
              <button key={label} type="button" aria-pressed={myParts.includes(label)} disabled={busy}
                      onClick={() => setMyParts((cur) => togglePart(cur, label, price.my_part.max_parts))}
                      className={`rounded-full border px-2.5 py-1 text-[11px] ${myParts.includes(label)
                        ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/15 text-white/60 hover:border-white/40"}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input className="neon-input !w-44 !py-1.5 text-[11px]" placeholder="Another part (e.g. second 16)"
                   maxLength={price.my_part.max_chars} value={partDraft} disabled={busy}
                   onChange={(e) => setPartDraft(e.target.value)}
                   onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setMyParts((cur) => addCustomPart(cur, partDraft, { max: price.my_part.max_parts, maxChars: price.my_part.max_chars })); setPartDraft(""); } }} />
            <button type="button" className="underline text-mcz-cyan disabled:opacity-40" disabled={busy || !partDraft.trim()}
                    onClick={() => { setMyParts((cur) => addCustomPart(cur, partDraft, { max: price.my_part.max_parts, maxChars: price.my_part.max_chars })); setPartDraft(""); }}>
              Add
            </button>
            {myParts.length > 0 && (
              <button type="button" className="underline text-white/50" onClick={() => setMyParts([])}>Clear ({myParts.length})</button>
            )}
            {myParts.length >= (price.my_part.max_parts || 6) && <span className="text-white/50">That's the most one take can name.</span>}
          </div>
        </fieldset>
      )}

      {/* The server says whether this coach has words to read. Rendering it
          off a hardcoded ["singz","rapz"] would be the two-door TrialTake
          mistake again — a list in the client that the backend has already
          moved past. */}
      {price?.rates_lyrics && !refMode && (
        <label className="flex cursor-pointer items-start gap-2 text-[11px] text-white/60">
          <input type="checkbox" checked={rateLyrics}
                 onChange={(e) => setRateLyrics(e.target.checked)}
                 className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-mcz-cyan" />
          <span>
            Rate my lyrics too
            <span className="block text-white/50">
              Scores{" "}
              {Object.values(price.lyric_scores || {}).join(", ").toLowerCase()
                || "rhyme scheme, punchlines, story, imagery and freshness"}
              {" "}— weighted by the style you picked, so a dimension that style
              isn't asking for reads "—" rather than a low mark. It judges the
              craft, not what you're talking about, and if the words aren't clear
              enough to catch it says so instead of guessing.
            </span>
          </span>
        </label>
      )}

      {Object.keys(price?.wit_scores || {}).length > 0 && !refMode && !trial && (
        <ExtraScores scores={price.wit_scores} neverCounted={price.wit_never_counted || []}
                     value={extra} onChange={setExtra} disabled={busy} />
      )}

      {/* The other half of "score the performance, not the mix". The coach is
          told to ignore production unless this is on, so this is the only way
          to hear about it — and it stays off by default because a phone
          recording of a great take is still a great take. */}
      {price?.rates_mix && !refMode && (
        <label className="flex cursor-pointer items-start gap-2 text-[11px] text-white/60">
          <input type="checkbox" checked={rateMix}
                 onChange={(e) => setRateMix(e.target.checked)}
                 className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-mcz-cyan" />
          <span>
            Rate my mix too
            <span className="block text-white/50">
              Scores{" "}
              {Object.values(price.mix_scores || {}).join(", ").toLowerCase()
                || "balance, low end, space and level"}
              {" "}— the recording judged as a recording. Leave it off and
              production is ignored entirely: room noise and a phone mic never
              pull your performance scores down either way. It rates the mix you
              made, never the gear you used.
            </span>
          </span>
        </label>
      )}

    </>
  );

  return (
    <div className="neon-frame space-y-4 p-4">
      <div>
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
          {refMode ? "🎧 Reference listen" : wholeSong ? "🧠 Your best song" : visual ? seen.mark : "👑 Boss Take"} — {price?.label || "AI"} Coach
        </p>
        {claimed && !result && (
          <p className="mt-2 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-[12px] text-emerald-200">
            ✓ Welcome in — your free take is saved. It's the first entry in your history on this coach.
            Send the next one and see what moved.
          </p>
        )}
        {beatTarget && !refMode && (
          <p className="mt-2 rounded-lg border border-mcz-gold/30 bg-mcz-gold/5 px-3 py-2 text-[12px] text-mcz-gold">
            🏁 To beat: {beatTarget.username ? `@${beatTarget.username}'s ` : ""}{beatTarget.shown || beatTarget.score}/10 on this coach
          </p>
        )}
        {/* A shut door shows the join card and nothing that implies a take can be sent:
            a beat to perform over, or options for a take, would read as controls that work. */}
        {!trial && price?.reference?.available && (
          <div role="tablist" aria-label="Whose track" className="mt-2 flex flex-wrap gap-2">
            {[["take", "My take"], ["reference", visual ? seen.other : "Listen to someone else's track"]].map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={mode === k}
                      onClick={() => switchMode(k)} disabled={busy || recording}
                      className={`rounded-full border px-3 py-1 text-[11px] ${mode === k
                        ? "border-mcz-cyan bg-mcz-cyan/15 text-white"
                        : "border-white/15 text-white/55 hover:text-white"}`}>
                {l}
              </button>
            ))}
          </div>
        )}
        {!trial && !IN_SHELL_COACH && !refMode && !visual && price?.reference?.available && (
          <Inspiration appKey={appKey} genre={genre} hostBlob={blob} hostName={takeName} />
        )}
        {refMode && (
          <div className="mt-2 space-y-1 rounded-xl border border-mcz-cyan/25 bg-mcz-cyan/[0.05] p-3 text-[11px] leading-relaxed text-white/70">
            <p>
              {visual ? seen.otherLine
                : "Upload a track by another artist and hear what the coach hears in it - to get a feel for what you know and like. "}{price.reference.notice}
            </p>
            <p className="font-semibold text-white/80">Not saved to your progress.</p>
          </div>
        )}
        {/* Not on the trial: the page above the recorder already says this, and on a
            phone every line here pushed Upload further below the first screen. */}
        <p className={`mt-1 text-[11px] text-white/60 ${refMode || blocked || trial ? "hidden" : ""}`}>
          {wholeSong
            ? "Upload a finished song, start to end. You'll get how ready it is to win listeners, what's working, what if you changed one thing, and a score for every voice and instrument on it."
            : visual ? seen.how
            : "Record one take — mic or camera — or upload audio or video, and have it scored. You'll get what actually worked, what to fix, and a drill to run before the next one. On camera the coach can mark delivery and breath too."}
        </p>
        {/* The ceiling, before the button that hits it. A limit you discover by
            reaching it costs you the take you already performed. */}
        <p className={`mt-1 text-[11px] text-white/50 ${trial || refMode || wholeSong ? "hidden" : ""}`}>
          Video takes run up to {VIDEO_MAX_SECONDS} seconds — {visual ? "one section" : "one verse or one section"}, which is what the
          coach scores. {visual ? "" : `Audio can run longer${price?.max_mb ? `, up to ${price.max_mb}MB` : ""}; either way `}
          {visual ? "The" : "the"} recorder stops itself before the take gets too big to send.
          {pickMb > (price?.max_mb || 0) && <> Uploading a file? <span className="text-emerald-300">Up to {planSize(pickMb)} on your plan</span>; the coach gets a small copy.</>}
        </p>
        {/* When the member's own tier is what's holding the ceiling down, say
            what a tier up would actually buy here — the same "frequency, not
            access" upsell the allowance ladder makes, about size instead. */}
        {!IN_SHELL_COACH && price?.max_mb_is_tier_limit && price?.coach_max_mb > price?.max_mb && (
          <p className="mt-1 text-[11px] text-white/50">
            {price.max_mb}MB is your tier's upload limit. The coach itself takes up to{" "}
            <span className="text-mcz-gold">{price.coach_max_mb}MB</span> —{" "}
            <button type="button" onClick={() => goToSpot("membershipz")}
                    className="text-mcz-cyan hover:underline">
              a tier up gets you there
            </button>.
          </p>
        )}
      </div>

      {/* On the trial the options fold away: a stranger came for a score,
          and three dropdowns plus two checkboxes ahead of the record button
          read as homework. The defaults score a take fine. */}
      {trial && blocked ? null : trial ? (
        <details className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2">
          <summary className="cursor-pointer text-[12px] text-white/55">
            Options — {wholeSong ? "genre, difficulty, lyrics" : visual ? seen.options : "genre, range, difficulty, lyrics, mix"} <span className="text-white/50">(the defaults are fine)</span>
          </summary>
          <div className="mt-3 space-y-4">{challengeCard}{settings}</div>
        </details>
      ) : (
        <>
          {challengeCard}
          {/* Outside the folded options: it says what is sent, and what it heard, without a tap. */}
          <GenreAutoNote auto={auto} genre={genre} onPick={() => { auto.choose(false); setOptsOpen(true); }} />
          {/* A member came to record. The options are one line saying what the take will be
              judged on; they open on a tap and stay how the member left them. */}
          <details className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2"
                   data-tour="bosstake-options" open={optsOpen}
                   onToggle={(e) => setOptsOpen(e.currentTarget.open)}>
            <summary className="cursor-pointer text-[12px] text-white/70">
              <span className="font-semibold text-white/85">Scoring options</span>{" "}
              <span className="text-white/55">— {scoringLine}</span>{" "}
              <span className="text-mcz-cyan">{optsOpen ? "hide" : "change"}</span>
            </summary>
            <div className="mt-3 space-y-4">{settings}</div>
          </details>
        </>
      )}

      {/* A post arrived from PostZ. It IS the take — there is nothing to record
          and nothing to upload, so the recorder steps aside and the only thing
          left is the price and the button that spends it. */}
      {fromPost && !recording && !refMode && (
        <div className="space-y-2 rounded-xl border border-mcz-gold/30 bg-mcz-gold/[0.05] p-3">
          <p className="text-[11px] uppercase tracking-widest text-mcz-gold/90">
            {fromPost.kind === "journal" ? "📔 From your journal" : fromPost.kind === "upload" ? "🗂️ From your FileZ"
              : fromPost.radar ? "📡 Radar read — somebody else's post" : "🎧 From PostZ"}
          </p>
          <p className="text-[13px] font-semibold text-white">{fromPost.title}</p>
          <p className="text-[11px] text-white/60">
            {fromPost.kind === "journal" || fromPost.kind === "upload"
              ? (fromPost.day || "your file")
              : <>by <button className="hover:underline" onClick={() => openMember(fromPost.author)}>@{fromPost.author}</button></>}
            {fromPost.genre ? ` · ${genreLabel(fromPost.genre)}` : ""}
            {fromPost.coach_kind ? ` · the ${fromPost.coach_kind} on it` : ""}
          </p>
          {fromPost.radar && (
            <p className="text-[11px] text-white/55">
              The coach's read of their work, for you to see. It isn't counted as your take, earns no XP, and nothing is
              written on their post.
            </p>
          )}
          {fromPost.kind === "journal" && (
            <p className="text-[11px] text-white/60">
              The entry stays private — sending a take to the coach publishes nothing.
            </p>
          )}
          {/* The player is the first thing that knows whether the recording is
              actually there. A take that 404s shows 0:00 / 0:00 and says
              nothing — and the send button then spends a press to find out.
              `onError` is that answer, for free, before the button. */}
          {fromPost.coach_kind === "video" && fromPost.video_url
            ? <video src={fromPost.video_url} controls playsInline className="w-full rounded-lg"
                     onError={() => setTakeGone(true)} />
            : fromPost.audio_url
              ? <audio src={fromPost.audio_url} controls className="w-full"
                       onError={() => setTakeGone(true)} />
              : null}
          {/* The ceiling, before the button that would hit it. The row in PostZ
              says this too — this is the second line of defence, for a card
              rendered before anyone measured the file. */}
          {takeGone ? (
            <p className="rounded-lg border border-mcz-ember/30 bg-mcz-ember/10 px-3 py-2 text-[11px] leading-relaxed text-mcz-ember">
              This recording won't load — it isn't on the server any more, so there's nothing
              for the coach to listen to. Nothing was charged. Record or attach the take below
              and it'll be scored.
            </p>
          ) : postTooBig ? (
            <p className="rounded-lg border border-mcz-ember/30 bg-mcz-ember/10 px-3 py-2 text-[11px] leading-relaxed text-mcz-ember">
              This {fromPost.coach_kind || "take"} is {mb(fromPost.take_bytes)}MB and the coach reads
              one in a single request that caps out near {mb(fromPost.max_bytes)}MB. It isn't your
              tier's upload limit — the post keeps the full track. Record or attach just the section
              you want scored, below.
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <button className="neon-btn-primary !w-auto px-5" onClick={submit} disabled={busy}>
                {busy ? <Loader2 className="animate-spin" size={15} /> : <Play size={15} />}
                {busy ? "Coaching it…" : fromPost.radar ? "Get the Radar read" : fromPost.kind === "post" ? "Send this post to the coach" : "Send it to the coach"}
              </button>
              <Cost price={price} trial={trial} />{!trial && price && <AiEnergy engine={fromPost.radar ? null : answerEngine} className="text-[11px]" />}{!trial && price && <XpGain />}
              {!trial && !IN_SHELL_COACH && !fromPost.radar && <EnginePick think={price?.think} onChanged={reloadPrice} />}
              {/* The ⚡ half of the price, before the press. A post costs Energy on
                  top of the prompt; a freshly recorded take does not. */}
              {!trial && price?.post_energy_cost > 0 && fromPost?.kind === "post" && (
                <span className="text-[11px] text-mcz-ember">
                  −{price.post_energy_cost} {ENERGY}{" "}
                  <span className="text-white/60">— coaching a post. Not run means not charged.</span>
                </span>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <button className="re-link" onClick={dropPost}>
              Record a fresh take instead
            </button>
            <button className="re-link" onClick={() => goToSpot("postz", "feed")}>
              Back to the post
            </button>
          </div>
          <p className="text-[11px] text-white/50">
            Nothing is uploaded again — the coach reads the take already on the
            post. A take it can't read isn't charged.
          </p>
        </div>
      )}

      {/* Order matters at the trial door, and only there.
          A visitor's first move is the browser's mic dialog — a permission
          prompt, from a site they have never heard of, usually on a phone,
          before they have been given anything. Leading with a file they
          already have skips the one step nobody has to say yes to; the mic
          stays right beside it for whoever would rather sing now. A member is
          already past that, so their recorder keeps the order it had. */}
      {/* Stated before the recorder, not after the performance. */}
      {/* The three "no"s an account fixes get the join card: what an account is worth, in the
          server's numbers, before the button. Our own outage keeps the plain note below. */}
      {blocked && price.configured && (
        <JoinWall note={blockedNote}
                  reason={price.already_used ? "already_used" : price.address_busy ? "address_busy" : "cap_reached"} />
      )}
      {blocked && !price.configured && (
        <div className="space-y-2 rounded-xl border border-mcz-gold/30 bg-mcz-gold/[0.07] p-4">
          <p className="text-[12px] font-semibold text-white">No free take right now</p>
          <p className="text-[11px] leading-relaxed text-white/70">{blockedNote}</p>
        </div>
      )}

      {/* Before a take exists, so nobody performs first and finds out after; once there is
          a take, the same card sits beside Send instead. */}
      {!trial && !IN_SHELL_COACH && !url && !recording && <OutOfTakes price={price} />}
      {appKey === "rapz" && !trial && !refMode && !recording && (
        <RapStyle value={genre} onPick={(g) => { pickGenre(g); setStyle(coachStyle(g, price?.styles)); }} />
      )}
      {/* The two things a member comes here to do are the two biggest things on the screen: a round
          record button and an upload tile of the same weight. Both are one tap from the first screen
          on a phone. Camera, attach and discard are smaller and sit beneath. On the trial, Upload leads
          (see the note above); everywhere else Record does. Every handler is the one it always was. */}
      <div className={`space-y-2 ${blocked ? "hidden" : ""} ${fromPost && !postUnsendable && !recording ? "opacity-60" : ""}`}>
        {filming && <input ref={camInput} type="file" accept="video/*" capture={visual ? "environment" : "user"} className="hidden" data-tour="trial-film"
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) { setStopNote(""); attach(f, f.name || "My take", true); playSound("upload_video"); } }} />}
        <input ref={fileInput} type="file" accept={visual ? "video/*" : "audio/*,video/*"} className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) { setStopNote(""); attach(f, f.name); playSound((f.type || "").startsWith("video/") ? "upload_video" : "upload_audio"); } }} />
        {recording && !refMode ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-mcz-ember/30 bg-black/30 px-3 py-4" role="status">
            <p className="font-display text-4xl font-extrabold tabular-nums text-white">{mmss}</p>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-mcz-ember">● Recording ●</p>
            <button type="button" onClick={() => stopRec()} aria-label={`Stop recording, ${mmss} so far`}
                    className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-mcz-ember/60 bg-gradient-to-b from-red-500 to-red-700 text-white shadow-[0_0_28px_rgba(239,68,68,0.45)] transition active:scale-95">
              <Square size={34} fill="currentColor" />
            </button>
            <span className="text-[11px] font-semibold uppercase tracking-widest text-mcz-ember">Stop recording</span>
          </div>
        ) : !refMode ? (
          <div className={`grid grid-cols-2 gap-2 ${(trial && !filming) || wholeSong ? "[&>*:first-child]:order-2" : ""}`}>
            {/* On the trial, a device with no usable mic (or an insecure page) is told once, in the
                message below, and is not offered the same button again - upload is the way through. A
                blocked permission or a busy mic can be fixed, so it stays. */}
            {filming ? (
              <button type="button" onClick={() => { step("try_record", { video: true }); camInput.current?.click(); }} disabled={busy}
                      className="flex min-h-[8.5rem] flex-col items-center justify-center gap-2 rounded-2xl border border-mcz-cyan/40 bg-gradient-to-b from-mcz-cyan/15 to-transparent px-2 py-3 text-white transition active:scale-[0.97] disabled:opacity-50">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-b from-mcz-cyan to-teal-600 text-black shadow-[0_0_22px_rgba(34,211,238,0.35)]"><Video size={30} /></span>
                <span className="text-sm font-bold">{blob ? "Film it again" : "Film it now"}</span>
                <span className="text-xs text-white/70">Opens your camera</span>
              </button>
            ) : !(trial && ["notfound", "insecure", "other"].includes(micWhy)) ? (
              <button type="button" onClick={() => startRec(visual)} disabled={busy || asking} data-tour={visual ? "bosstake-camera" : "bosstake-mic"}
                      className="flex min-h-[8.5rem] flex-col items-center justify-center gap-2 rounded-2xl border border-mcz-cyan/40 bg-gradient-to-b from-mcz-cyan/15 to-transparent px-2 py-3 text-white transition active:scale-[0.97] disabled:opacity-50">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-b from-mcz-cyan to-teal-600 text-black shadow-[0_0_22px_rgba(34,211,238,0.35)]">
                  {visual ? <Video size={30} /> : <Mic size={30} />}
                </span>
                <span className="text-sm font-bold">{blob ? "Record again" : micWhy ? (visual ? "Try the camera again" : "Try the mic again") : visual ? seen.mine : "Record now"}</span>
                <span className="text-[10px] text-white/55">{visual ? seen.frame : "Tap to start"}</span>
              </button>
            ) : <span />}
            <button type="button" onClick={() => fileInput.current?.click()} disabled={busy || recording}
                    className={`flex min-h-[8.5rem] flex-col items-center justify-center gap-2 rounded-2xl border px-2 py-3 text-white transition active:scale-[0.97] disabled:opacity-50 ${wholeSong ? "border-fuchsia-400/70 bg-fuchsia-500/20 shadow-[0_0_22px_rgba(236,72,153,0.35)]" : "border-white/15 bg-white/[0.04]"}`}>
              <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-white/[0.06] text-mcz-cyan">
                <Upload size={28} />
              </span>
              <span className="text-sm font-bold">{wholeSong ? "Upload your song" : visual ? "Upload a video" : "Upload a clip"}</span>
              <span className="text-[10px] text-white/55">{wholeSong ? "MP3, WAV, M4A or video" : visual ? "From your phone" : "Import audio or video"}</span>
            </button>
          </div>
        ) : (
          <button type="button" className="re-btn re-btn-emerald w-full px-4" onClick={() => fileInput.current?.click()} disabled={busy || recording}>
            <Upload size={15} /> {visual ? "Upload their video" : "Upload their track"}
          </button>
        )}
        {/* Trial only: no mic prompt, no file of their own. A real take the owner kept is loaded as the clip, so the
            visitor still gets a fresh read from the real coach in one tap. It uses one of their free takes (the line
            says so) and the screen never claims the take is theirs. */}
        {trial && !blob && !recording && !refMode && !blocked && price?.example?.audio && (
          <button type="button" disabled={busy} data-tour="trial-sample"
                  className="w-full rounded-xl border border-mcz-gold/30 bg-mcz-gold/[0.06] px-3 py-2 text-left text-[12px] text-white/85"
                  onClick={async () => {
                    try {
                      setMsg("");
                      const r = await fetch(price.example.audio);
                      if (!r.ok) throw new Error("load");
                      const b = await r.blob();
                      attach(b, "sample-take", (b.type || "").startsWith("video/"));
                    } catch { setMsg("The sample clip didn't load. Upload a clip or record one instead."); }
                  }}>
            🎧 <span className="font-semibold">No mic, no file? Score a sample clip.</span>
            <span className="block text-[11px] text-white/60">A real take we kept, read fresh by the coach — you see the score and what to fix. It uses one of your free takes.</span>
          </button>
        )}
        {/* The coach watches as well as listens. On camera it can mark delivery, breath and posture,
            which sound alone can't show. */}
        <div className="flex flex-wrap items-center gap-2">
          {filming && !blob && !visual && !recording && !micWhy && <button type="button" className="min-h-[40px] text-sm text-white/70 underline" disabled={busy || asking} onClick={() => startRec(false)}>Record sound only</button>}
          {!filming && !recording && !refMode && !wholeSong && !visual && !(trial && micWhy) && (
            <button className="re-btn re-btn-pink !w-auto px-4" onClick={() => startRec(true)} disabled={busy || asking}
                    data-tour="bosstake-camera" title="Record with camera — the coach scores delivery too">
              <Video size={15} /> Record on camera
            </button>
          )}
          {!trial && !IN_SHELL_COACH && !refMode && !wholeSong && !visual && (recording || !blob) && (
            <button type="button" className="re-btn !w-auto px-4" aria-pressed={reading} onClick={() => setReading((v) => !v)} data-tour="bosstake-lyrics" title="Tuner, metronome, chords and your lyrics in one panel, with Record always in it. Free.">
              🎬 {reading ? "Close the desk" : "Recording desk: tune, tempo, chords, lyrics"}
            </button>
          )}
          {blob && !recording && (
            <button aria-label="Discard this take" className="re-btn !w-auto px-3 !text-mcz-ember" onClick={discard} disabled={busy}>
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>
      {askWhose({ trial, shell: IN_SHELL_COACH, uploaded, hasFile: !!blob, recording, hasResult: !!result, available: !!price?.reference?.available }) && (
        <div role="group" aria-label="Whose is this file" data-tour="bosstake-whose"
             className="space-y-1.5 rounded-xl border border-mcz-cyan/25 bg-mcz-cyan/[0.05] p-3">
          <p className="text-[12px] font-semibold text-white">Whose is this file?</p>
          <div className="flex flex-wrap gap-2">
            {WHOSE.map((w) => (
              <button key={w.key} type="button" aria-pressed={mode === w.key} onClick={() => pickWhose(w.key)} disabled={busy}
                      className={`rounded-full border px-3 py-1 text-[11px] ${mode === w.key
                        ? "border-mcz-cyan bg-mcz-cyan/15 text-white"
                        : "border-white/15 text-white/55 hover:text-white"}`}>
                {w.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-white/70">{whoseLine(mode)}</p>
        </div>
      )}
      {reading && !visual && onScreen && (recording || !blob) && !refMode && (
        <RecordingDesk kept={words} onKeep={keepWords} running={recording} recording={recording} onClose={() => setReading(false)}>
          <button type="button" onClick={() => (recording ? stopRec() : startRec(false))} disabled={busy || asking} className={`rounded-full px-3 py-1.5 text-xs font-bold text-white ${recording ? "bg-red-600" : "border border-red-500/70"}`}>
            {recording ? `■ Stop ${mmss}` : "● Record"}</button>
          {micWhy && msg && !recording && <span className="basis-full text-xs text-mcz-gold">{msg}</span>}
        </RecordingDesk>
      )}
      {/* Why the mic did not open, right under the button that was pressed — further down the page it landed
          below the first screen on a phone, and the button just seemed dead. */}
      {micWhy && msg && !asking && (
        <p role="alert" className="rounded-lg border border-mcz-gold/30 bg-mcz-gold/10 px-3 py-2 text-[12px] text-white/85">{msg}</p>
      )}
      {asking && (
        <div role="status" className="rounded-lg border border-mcz-cyan/30 bg-mcz-cyan/10 px-3 py-2 text-[12px] text-white/80">
          <p className="font-semibold text-white">Waiting for your browser to allow the {visual ? "camera" : "microphone"}…</p>
          <p>Look for the prompt, or a {visual ? "🎥" : "🎤"} / 🔒 icon by the address bar, and tap Allow. If nothing shows, {visual ? "camera" : "mic"} access is blocked for
            this site in your browser settings — or skip it and upload a {visual ? "video" : "clip"}; it scores the same.</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            <button type="button" className="re-btn !w-auto px-3 !py-1" onClick={() => { askId.current++; setAsking(false); fileInput.current?.click(); }}>
              <Upload size={13} /> Upload a {visual ? "video" : "clip"} instead
            </button>
            <button type="button" className="text-[11px] text-white/60 underline" onClick={() => { askId.current++; setAsking(false); }}>Cancel</button>
          </div>
        </div>
      )}
      {!trial && !visual && !blocked && !blob && !fromPost && !recording && <InputLine />}
      {!trial && !IN_SHELL_COACH && !blocked && !blob && !fromPost && !recording && price?.links && (() => {
        const v = coachLinkVerdict(linkUrl, price.links);
        return (
          <div className="space-y-1" data-tour="bosstake-link">
            <input className="neon-input w-full text-sm" inputMode="url" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)}
              aria-label="A reel or video link"
              placeholder={refMode ? "Or paste their YouTube video or Short" : "Or paste your reel — a YouTube video or Short"} />
            {v.state === "empty" && <p className="text-[11px] text-white/55">{price.links.note}</p>}
            {v.state !== "empty" && (
              <p className={`text-[11px] ${v.state === "ok" ? "text-emerald-300" : "text-mcz-gold"}`}>{v.text}</p>
            )}
            {v.state === "ok" && (
              <div className="flex flex-wrap items-center gap-3">
                <button className="neon-btn-primary !w-auto px-5" onClick={submit} disabled={busy}>
                  {busy ? <Loader2 className="animate-spin" size={15} /> : <Play size={15} />}
                  {busy ? (refMode && !visual ? "Listening…" : "Coaching it…") : refMode ? (visual ? "Watch this video" : "Listen to this video") : "Score my reel"}
                </button>
                <Cost price={price} trial={trial} />
              </div>
            )}
          </div>
        );
      })()}
      {wholeSong && !trial && <CreditsWaiting />}
      {wholeSong && !refMode && !blocked && !result && !recording && <LineupPicker offer={price?.lineup} value={artists} onChange={setArtists} disabled={busy} />}
      {trial && !blocked && !blob && !recording && (
        <p className="text-[11px] text-white/55">
          {wholeSong
            ? `Send the whole song, so the coach hears the start, the build and the end.${price?.max_mb ? ` Up to ${price.max_mb}MB.` : ""}`
            : visual ? `Eight seconds is enough to score. A ${seen.noun} video already on your phone works — nothing to install.`
            : filming ? "Ten seconds is plenty. You see it before you send it."
            : "Eight seconds is enough to score. A voice note you already have works — nothing to install, nothing to allow."}
        </p>
      )}
      {/* The browser inside Instagram, TikTok, Facebook and the rest. Recording and the
          file picker often fail there and the page cannot tell from inside, so it says
          where the fault would be and gives the way out, before anything is pressed. */}
      {trial && !blocked && !result && INAPP && (
        <div className="text-sm leading-relaxed text-white/75">
          <p>Camera or upload not opening? Tap ••• at the top of this screen, then “Open in browser”.</p>
          {(() => {
            const exit = browserExit(window.location.href, navigator.userAgent || "");
            return (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                {exit.kind === "intent" && (
                  <a href={exit.href} className="rounded-md bg-mcz-cyan/20 px-2.5 py-1 font-semibold text-mcz-cyan">
                    {exit.label}
                  </a>
                )}
                <button type="button" className="text-mcz-cyan underline"
                        onClick={() => navigator.clipboard?.writeText(window.location.href)
                          .then(() => setLinkCopied(true)).catch(() => {})}>
                  {linkCopied ? "Link copied — paste it into Chrome or Safari" : "Copy this page's link"}
                </button>
              </div>
            );
          })()}
        </div>
      )}
      {/* AFTER the controls on purpose. This sat above them, and on a phone it put
          Upload a clip a full screen down (773px on a 664px screen): 156 visitors
          opened the trial and 1 pressed anything. A real take to hear and a beat to
          perform over are still here, one scroll below the thing they came to do. */}
      {trial && !result && !busy && !blocked && !recording && (
        <div className="space-y-2">
          <ExampleCard example={price?.example} open={!blob} />
          {!blob && !wholeSong && !visual && <PracticeBeat vocal={appKey === "singz" || appKey === "rapz"} />}
        </div>
      )}

      {/* The camera, live, while it rolls. Mirrored, because a selfie preview
          that is not mirrored reads as somebody else's face and people
          instinctively correct the wrong way — the RECORDING is not mirrored,
          only what they watch. */}
      {previewOn && recording && (
        <video ref={preview} muted playsInline autoPlay
               className="w-full -scale-x-100 rounded-lg border border-mcz-ember/30" />
      )}

      {recording && (
        <div className="space-y-1.5">
          <p className="flex items-center gap-2 text-[11px] text-mcz-ember">
            <span className="h-2 w-2 animate-pulse rounded-full bg-mcz-ember" />
            Recording — {mmss}
            {videoRec.current && ` / ${mmssOf(VIDEO_MAX_SECONDS)}`}
            {bytes > 0 && ` · ${mb(bytes)}MB${price?.max_mb ? ` of ${price.max_mb}MB` : ""}`}
          </p>
          {/* The live input level, and the device it is coming from.
              Bytes ticking up says the recorder is writing; it says nothing
              about whether anything is being recorded INTO it. A muted mic
              produces a perfectly good file full of silence, and until this
              bar existed the first anyone knew was a 502 after the take was
              over — which on the trial door costs the visitor the one free
              take they came for. A bar that never moves is the answer while
              there is still time to do something about it.

              `Math.min(1, level * 8)` is a display scale, not a measurement:
              speech RMS sits around 0.05-0.15, so an unscaled bar would look
              broken at normal volume. */}
          <div className="flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-[width] duration-75 ${
                  heard ? "bg-emerald-400" : "bg-white/25"}`}
                style={{ width: `${Math.min(100, level * 800)}%` }}
              />
            </div>
            <span className="shrink-0 text-[10px] text-white/55">
              {heard ? "input live" : "no sound yet"}
            </span>
          </div>
          {!heard && secs >= 3 && (
            <p className="text-[11px] text-mcz-ember">
              Nothing has reached {inputName ? `"${inputName}"` : "the microphone"} in {secs}s.
              Stop, check the input isn't muted, or upload a clip instead — the coach
              can't score silence.
            </p>
          )}
          {heard && inputName && (
            <p className="text-[10px] text-white/50">Input: {inputName}</p>
          )}
        </div>
      )}

      {/* The recorder stopped itself. Said plainly, in its own line, because
          the take is fine — this is information, not a warning. */}
      {stopNote && !recording && (
        <p className="rounded-lg border border-mcz-cyan/25 bg-mcz-cyan/5 px-3 py-2 text-[11px] text-white/70">
          {stopNote}
        </p>
      )}

      {url && !recording && (
        <div className="space-y-2">
          {isVideo
            ? <video src={url} controls playsInline className="w-full rounded-lg" />
            : <audio src={url} controls className="w-full" />}
          {!isVideo && <KeyBadge url={url} auto />}
          {/* What is actually in the take, measured by us.
              The player says 0:00 / 0:00 on a perfectly good recording,
              every time: a MediaRecorder WebM carries no Duration in its
              header because it was written as a live stream, so the element
              has nothing to read. Somebody looking at 0:00 has no way to tell
              that from a recording that genuinely captured nothing — which is
              the difference between "send it" and "something is broken". We
              counted the seconds and the bytes on the way in; this is them. */}
          {blob && (
            <p className="text-[11px] text-white/60">
              {secs > 0 && <>{mmss} · </>}{sizeLabel(blob.size)}
              <span className="text-white/30">
                {" "}— the player may show 0:00 for a browser recording; that's the file's
                header, not your take.
              </span>
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button ref={sendBtn} className={`neon-btn-primary scroll-mb-24 ${trial ? "!w-full py-4 text-base" : "!w-auto px-5"}`} onClick={submit} disabled={busy || (tooBig && (!smallerCopy || !copy))}>
              {busy ? <Loader2 className="animate-spin" size={15} /> : <Play size={15} />}
              {busy ? (refMode ? "Listening…" : "Coaching your take…")
                : refMode ? "Listen to this track" : "Send it to the coach"}
            </button>
            <Cost price={price} trial={trial} />{!trial && price && <AiEnergy engine={refMode ? null : answerEngine} className="text-[11px]" />}{!trial && price && <XpGain />}
            {!trial && !IN_SHELL_COACH && !refMode && <EnginePick think={price?.think} onChanged={reloadPrice} />}
            {/* The ⚡ half for a freshly recorded take: small, and it takes what you
                hold rather than refusing, so the coach is never gated by Energy. */}
            {!trial && !refMode && price?.take_energy_cost > 0 && (
              <span className="text-[11px] text-mcz-ember">
                −{price.take_energy_cost} {ENERGY}{" "}
                <span className="text-white/60">— or whatever you hold, if less. Never blocks a take.</span>
              </span>
            )}
            {!trial && !IN_SHELL_COACH && <SpeakingIn surface="coach" />}
          </div>
          {trial && !busy && <EmailMe remind={price?.remind} value={trialEmail} onChange={setTrialEmail} />}
          {/* The cost of keeping, said before the press: storage, not credits. */}
          {blob && !trial && !refMode && !fromPost && !busy && !IN_SHELL_COACH && (
            <label className="flex items-start gap-2 text-[11px] text-white/55" data-tour="keep-take">
              <input type="checkbox" className="mt-0.5" checked={keep} onChange={(e) => chooseKeep(e.target.checked)}
                     aria-label="Keep this take" />
              <span>
                Keep this take — saves the recording ({sizeLabel(blob.size)}) to your uploads so you can play it back from
                your history and LogZ. <span className="text-white/55">It counts toward your storage, costs no credits, and you can delete it any time. {keepChoice == null && keepsByDefault ? "Your plan starts this ticked — untick it for a take you don't want kept; your choice is remembered." : keepChoice == null ? "Off unless you tick it; your choice is remembered." : "Your choice, remembered on this device."}</span>
              </span>
            </label>
          )}
          {/* What the coach will be sent, before the press. A copy for scoring, never a replacement for the original. */}
          {tooBig && smallerCopy && !copy && !busy && (
            <p role="alert" className="text-[11px] text-mcz-gold">
              This browser couldn't make a smaller copy, and {sizeLabel(blob.size)} is over the coach's {price.max_mb}MB. Trim it to the part you want scored.
            </p>
          )}
          {blob && !busy && (copy || !smallerCopy) && (
            <label className="flex items-start gap-2 text-[11px] text-white/60" data-tour="coach-copy">
              <input type="checkbox" className="mt-0.5" checked={smallerCopy} disabled={tooBig && smallerCopy}
                     onChange={(e) => chooseSmallerCopy(e.target.checked)}
                     aria-label="Send the coach a smaller copy of this take" />
              <span>
                {!smallerCopy ? (tooBig ? `This take is ${sizeLabel(blob.size)} and the coach takes up to ${price.max_mb}MB. Tick this to send a smaller copy.` : "Send a smaller copy, so your score comes back faster.")
                  : copy.after ? <><span className="text-emerald-300">✓ {readyLine(copy.before, copy.after)}</span> — {tooBig ? `the original is over the coach's ${price.max_mb}MB, so this one goes.` : "sends faster."} Your original isn't touched.</>
                    : <>Making a smaller copy so it sends faster… {copy.pct}%. You can press Send now.</>}
              </span>
            </label>
          )}
          {price && (
            <p className="text-[11px] text-white/50">
              {refMode ? "A track the coach can't read isn't charged. Costs the same as a take." : "A take the coach can't read isn't charged."}
            </p>
          )}
          {!trial && !IN_SHELL_COACH && <OutOfTakes price={price} />}
        </div>
      )}

      {/* Suppressed on the trial when the card below is showing it: the two
          were rendering the same failure in two different sets of words, one
          of them invented here. */}
      {msg && !micWhy && !(trial && failed) && (
        <p className="flex items-start gap-2 rounded-lg border border-mcz-ember/30 bg-mcz-ember/10 px-3 py-2 text-[11px] text-mcz-ember">
          <AlertTriangle size={13} className="mt-0.5 shrink-0" /> {msg}
        </p>
      )}

      {/* A spinner that ends in a red line is a bounce.
          Somebody at the trial door came for a number and did not get one, and
          what they need next is the move that gets them one. It never invents
          a partial score: a made-up number at the exact moment somebody is
          deciding whether any of this is real is the substance rule's worst
          case.

          It leads with the SERVER'S sentence, not a category of its own. The
          first version of this card mapped every 5xx to "the coach is down at
          our end, give it a minute and send the same take again" — which is
          the wrong advice for a 502 "the audio was silent" (resending the
          identical take fails identically) and a flat contradiction of a 503
          "free takes are all spoken for today". A 429 got "try a shorter
          clip", when the actual answer is that today's free take is spent and
          an account is what lifts it. The server already knows which of those
          it is and says so; the card's job is the NEXT MOVE, not a second
          opinion about the cause. */}
      {trial && failed && !busy && !result && (() => {
        const spent = !!failed.data?.already_used || !!failed.data?.retry_tomorrow;
        // Resending helps a dropped connection. It cannot help a take the
        // coach read and refused, and it cannot help a used-up allowance.
        const resendable = blob && (failed.why === "network" || failed.why === "server") && !spent;
        return (
          <div className="space-y-2 rounded-xl border border-mcz-cyan/25 bg-mcz-cyan/[0.06] p-4">
            <p className="text-[12px] font-semibold text-white">
              {spent
                ? "No score this time — and nothing was charged for it."
                : "No score came back — and nothing was charged for it."}
            </p>
            <p className="text-[11px] leading-relaxed text-white/70">
              {msg || (failed.why === "network"
                ? "The take never reached us. That is usually the connection rather than the take."
                : "The coach couldn't read a take out of that one.")}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {resendable && (
                <button className="neon-btn-primary !w-auto px-4" onClick={submit} disabled={busy}>
                  <Play size={15} /> Send it again
                </button>
              )}
              {/* The allowance is spent, so the honest next move is the thing
                  that lifts it — not another attempt at the same wall. */}
              {spent ? (
                <Link to="/register" className="re-btn re-btn-emerald !w-auto px-4">
                  Make a free account
                </Link>
              ) : (
                <button className="re-btn re-btn-emerald !w-auto px-4"
                        onClick={() => fileInput.current?.click()} disabled={busy}>
                  <Upload size={15} /> Try a shorter clip
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {showUploadLimitPrompt && !trial && !IN_SHELL_COACH && price?.max_mb_is_tier_limit && (
        <TierUpgradePrompt
          limit="upload_mb"
          current={0}
          userTier={user?.tier || "free"}
          onUpgrade={() => goToSpot("membershipz")}
        />
      )}

      {/* Two phases, told apart, because they fail differently and only one
          of them can honestly show a percentage.
          *
          * This was a spinner and a rising second count, and a member watched
          * it reach 853s on a take that was never coming back. A number that
          * only goes up is not progress — it cannot distinguish "working" from
          * "hung", which is the one thing the person watching needs to know.
          *
          * UPLOADING is measurable: bytes sent over bytes total, so it gets a
          * real bar, a percent and an ETA. SCORING is not — the model takes
          * as long as it takes and reports nothing on the way — so it gets no
          * fake bar. It gets the CEILING instead: the longest this can now
          * run before the server gives up and says so. "0:42 of up to 1:40" is
          * a wait somebody can sit through; "853s" is one they abandon. */}
      {busy && !result && (
        <div className="space-y-3 rounded-xl border border-mcz-cyan/20 bg-mcz-cyan/5 p-4">
          <div className="flex items-center justify-center gap-2">
            <Loader2 className="animate-spin text-mcz-cyan" size={18} />
            <span className="text-sm text-white/75">
              {packing ? "Making a smaller copy for the coach…" : upload && !upload.done ? (refMode ? "Sending the track…" : "Sending your take…") : (refMode ? "Listening to the track…" : "Scoring your take…")}
            </span>
          </div>

          {packing ? (
            <div className="space-y-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-mcz-cyan transition-[width] duration-200" style={{ width: `${packing.pct}%` }} />
              </div>
              <div className="text-[11px] text-white/50">{packing.pct}% · your original is kept; only the copy is sent</div>
            </div>
          ) : upload && !upload.done ? (
            <>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-mcz-cyan transition-[width] duration-200"
                     style={{ width: `${upload.pct}%` }} />
              </div>
              <div className="flex justify-between text-[11px] text-white/50">
                <span>
                  {upload.pct}% · {sizeLabel(upload.loaded)} of {sizeLabel(upload.total)}
                  {upload.bytesPerSecond ? ` · ${sizeLabel(upload.bytesPerSecond)}/s` : ""}
                </span>
                {/* Null until there is enough of a sample to mean anything. A
                    wrong ETA is worse than none, because people plan around it. */}
                <span>{upload.etaSeconds != null ? `${mmssOf(upload.etaSeconds)} left` : "…"}</span>
              </div>
            </>
          ) : (
            <div className="flex justify-between text-[11px] text-white/50">
              <span>The AI coach is {visual ? "watching" : "listening"}</span>
              <span>
                {coachCeiling && scoringElapsed > coachCeiling
                  ? `${mmssOf(scoringElapsed)} — longer than the ${mmssOf(coachCeiling)} limit; still waiting on the answer`
                  : <>{mmssOf(scoringElapsed)}{coachCeiling ? ` of up to ${mmssOf(coachCeiling)}` : ""}</>}
              </span>
            </div>
          )}
          {trial && trialEmail.trim() && price?.remind?.ready && (
            <p className="text-center text-[12px] text-emerald-300">
              We'll also email the score to {trialEmail.trim()}, so you can close this tab.
            </p>
          )}
          {trial && <ExampleCard example={price?.example} open title={`While the coach ${visual ? "watches" : "listens"} — a real take it scored`} />}
        </div>
      )}

      {/* The coach heard no performance — silence, a room, a TV, the wrong
          file. That is not a bad take, it is not a take, and the two need
          opposite answers: one is what to fix, the other is what to send.
          Rendering a 2 here would be the substance rule's worst case, at the
          exact moment a stranger is deciding whether any of this is real.
          So: no number, no dimension chips, and the next move instead. */}
      {result?.unscorable ? (
        <div className="space-y-3 border-t border-white/10 pt-3">
          <div className="rounded-xl border border-mcz-cyan/30 bg-mcz-cyan/[0.06] p-3">
            <p className="text-[10px] uppercase tracking-widest text-mcz-cyan/70">
              🎧 {result.reference ? "Nothing to read in that file" : "Nothing to score yet"}
            </p>
            <p className="pt-1.5 text-[12px] leading-relaxed text-white/80">
              {result.unscorable}
            </p>
          </div>
          {/* `discard`, not a partial reset — it also revokes the object URL
              and clears the player, so the old take doesn't sit there under
              the invitation to record a new one. */}
          <button className="neon-btn" onClick={discard}>
            {result.reference ? (visual ? "Try another video" : "Try another track") : "Try another take"}
          </button>
        </div>
      ) : result && (
        <div ref={resultRef} className="mcz-reveal space-y-3 border-t border-white/10 pt-3">
          {result.reference && (
            <p className="text-[10px] font-semibold uppercase tracking-widest text-mcz-cyan/80">
              {result.radar ? `📡 Radar read — what @${result.post_author}'s track shows` : "🎧 Reference listen — what this track shows"}
            </p>
          )}
          <div className="rounded-2xl border border-fuchsia-400/40 bg-black/30 px-4 py-4 text-center shadow-[0_0_22px_rgba(217,70,239,0.25)]">
            <p className="text-[12px] font-bold uppercase tracking-[0.3em] text-fuchsia-300">Overall AI score</p>
            <span className="my-2 flex justify-center">
              <ScoreHero card={result.card} value={result.score} exact={result.score_exact} ring />
            </span>
            <p className="text-[14px] leading-relaxed text-white/85">{result.verdict}</p>
            {/* A weak part the verdict names gets its door here, beside the sentence that names it. */}
            {!trial && <FlawDoors text={result.verdict} parts={result.card?.guide} center />}
          </div>
          <HeardSkill saw={visual} skill={result.skill_heard} mine={!trial && !IN_SHELL_COACH} />
          {!trial && !IN_SHELL_COACH && <SendToPost key={result.take_id || result.verdict} doors={result.exports} appKey={appKey} file={blob} />}
          {result.part?.label && (
            <div className="space-y-1 rounded-xl border border-mcz-cyan/25 bg-mcz-cyan/[0.05] p-3 text-[11px] text-white/70" data-testid="coach-parts">
              <p>The score above is for <b className="text-white">your parts</b>: {result.part.label}. The song has its own score below.</p>
              {!splitParts(result.parts).mine.length && <p className="text-mcz-gold">The coach did not grade your parts one by one this time. The score above still covers them together.</p>}
            </div>
          )}
          <CoachParts parts={result.parts} />
          {/* XP and the coach's badge, side by side. Every figure is the server's (`progress`); an older
              server sends none, and then only the XP this take earned is shown, never a made-up total. */}
          {(result.xp_awarded > 0 || result.progress?.badge || result.progress?.badges) && (
            <div className="grid gap-2 sm:grid-cols-2">
              {result.xp_awarded > 0 && (
                <div className="rounded-xl border border-mcz-cyan/30 bg-mcz-cyan/[0.06] px-3 py-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-mcz-cyan">XP earned</p>
                  <p className="text-2xl font-extrabold text-emerald-300">+{result.xp_awarded} ⭐ <span className="text-base">XP</span></p>
                  {result.progress?.xp ? (
                    <>
                      <span aria-hidden="true" className="mt-1 block h-1.5 overflow-hidden rounded-full bg-white/10">
                        <span className="block h-full rounded-full bg-mcz-cyan"
                              style={{ width: `${Math.min(100, (result.progress.xp.into_level / result.progress.xp.level_size) * 100)}%` }} />
                      </span>
                      <p className="mt-1 text-[11px] text-white/60">
                        Level {result.progress.xp.level} · {result.progress.xp.into_level.toLocaleString()} / {result.progress.xp.level_size.toLocaleString()} XP
                        · {result.progress.xp.total.toLocaleString()} total
                      </p>
                    </>
                  ) : <p className="text-[11px] text-white/60">for this take</p>}
                </div>
              )}
              {(result.progress?.badge || result.progress?.badges) && (() => {
                const bd = result.progress.badge, all = result.progress.badges;
                return (
                  <div className="rounded-xl border border-fuchsia-400/30 bg-fuchsia-400/[0.06] px-3 py-2.5">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-fuchsia-300">Badge progress</p>
                    {bd && (
                      <>
                        <p className="text-lg font-extrabold text-white">{bd.emoji} {bd.name}</p>
                        <span aria-hidden="true" className="mt-1 block h-1.5 overflow-hidden rounded-full bg-white/10">
                          <span className="block h-full rounded-full bg-fuchsia-400" style={{ width: `${(bd.have / bd.need) * 100}%` }} />
                        </span>
                        <p className="mt-1 text-[11px] text-white/60">
                          {bd.held ? "You hold it" : `${bd.need - bd.have} more`} · {bd.have} / {bd.need} takes scored {bd.min_score}+ in {bd.window_days} days
                        </p>
                      </>
                    )}
                    {all?.total > 0 && (
                      <div className={bd ? "mt-2 border-t border-white/10 pt-2" : ""}>
                        <p className="text-[12px] font-semibold text-white/85">All badges · {all.held} / {all.total}</p>
                        <span aria-hidden="true" className="mt-1 block h-1.5 overflow-hidden rounded-full bg-white/10">
                          <span className="block h-full rounded-full bg-fuchsia-400/70" style={{ width: `${Math.min(100, (all.held / all.total) * 100)}%` }} />
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
          {trial && result.as_member && (
            <p className="text-[12px] text-white/60">
              As a member this take would have been free (1 of your {result.as_member.daily_prompts} daily prompts),{" "}
              <span className="text-mcz-ember">−{result.as_member.energy} ⚡</span>, and earned{" "}
              <span className="text-emerald-300">+{result.as_member.xp} ⭐</span>. Join and it's kept, with the XP.
            </p>
          )}
          {trial && result.emailed && (
            <p className={`text-[12px] ${result.emailed.sent ? "text-emerald-300" : "text-mcz-gold"}`}>
              {result.emailed.sent ? `Sent to ${result.emailed.email}.` : result.emailed.detail}
            </p>
          )}
          {beatTarget && !result.reference && (() => {
            const v = beatVerdict({ mine: result.score_exact ?? result.score,
                                    theirs: beatTarget.shown || beatTarget.score, who: beatTarget.username });
            return v && (
              <p className={`rounded-lg border px-3 py-2 text-center text-sm font-semibold ${v.won
                ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" : "border-white/15 bg-white/5 text-white/80"}`}>
                {v.text}
              </p>
            );
          })()}
          {/* What the number is, in the server's words, beside the number; and
              real listener ratings (server-read only) next to the coach's. */}
          {result.score_rule && <p className="text-[11px] text-white/60">{result.score_rule}</p>}
          {saving && saving.id === result.take_score_id && (saving.error
            ? <p role="alert" className="text-[11px] text-mcz-gold">Your score is safe, but the recording wasn't saved: {saving.error}{" "}
                <button type="button" className="re-link" onClick={saving.retry}>Save it again</button>
                {saving.saveSmall && <>{" "}or <button type="button" className="re-link" onClick={saving.saveSmall}>save the smaller copy ({sizeLabel(saving.smallSize)})</button></>}</p>
            : <p role="status" className="text-[11px] text-white/60">Saving your original recording… {saving.pct}%. Keep this page open.</p>)}
          {result.kept && <p className="text-[11px] text-emerald-300">Kept — the recording is in your uploads and opens from your history.</p>}
          {!result.kept && result.kept_note && <p className="text-[11px] text-mcz-gold">{result.kept_note}</p>}
          {listenersLine(result.listeners, result.score) && (
            <p className="text-[12px] font-semibold text-emerald-300">{listenersLine(result.listeners, result.score)}</p>
          )}
          {/* The human reasons beside the AI's. Only the performer is shown these: they are
              a stranger's words about somebody's work, so they never reach a public card. */}
          {result.listener_reasons?.length > 0 && (
            <div className="space-y-0.5 text-[12px]">
              <p className="text-[10px] uppercase tracking-widest text-emerald-300/80">What real listeners said</p>
              {result.listener_reasons.map((r, i) => (
                <p key={i} className="text-white/70"><b className={ratingTone(r.score)}>{r.score}</b> — “{r.text}”</p>
              ))}
            </div>
          )}
          {/* Each number is LARGE and sits with the reason for it: the strongest moment
              the coach filed under that dimension (`heard`, by `dim`), or its own
              sentence for HookZ and FeelZ. A bare number is the score with no
              description this app does not ship. */}
          {result.lineup && <SongReport report={result.lineup} trial={trial} song={{ exact: result.score_exact, genre }} />}
          <SongMarketing plan={result.marketing} trial={trial}
            onCut={(start) => { handInPlace("songmap", { start, url: blob ? URL.createObjectURL(blob) : "", name: blob?.name || "" }); goToSpot(appKey, `${appKey}-songmap`); }} />
          <p className="text-[13px] font-bold uppercase tracking-widest text-white/80">{result.lineup ? "The song as a whole" : "AI score breakdown"}</p>
          <RatingBreakdown rows={Object.entries({
            ...(price?.scores || {}),
            ...(result.rated_lyrics ? (price?.lyric_scores || { writing: "Writing 📝" }) : {}),
            ...(result.rated_mix ? (price?.mix_scores || { mix: "Mix 🎚️" }) : {}),
            ...Object.fromEntries((result.rated_extras || []).map((k) => [k,
              `${price?.wit_scores?.[k] || k}${(result.counted_extras || []).includes(k) ? " · in overall" : " · beside overall"}`])),
            ...(result.hook_counted && result.hook_score != null ? { hookz: "HookZ 🪝" } : {}),
            ...(result.feelz_counted && result.feelz_score != null ? { feelz: "FeelZ 💗" } : {}),
          }).map(([k, label]) => ({
            key: k, label,
            // What to do about this part, on its row: the exercise and its tool when weak, the tool when strong.
            action: <PartGuide part={result.card?.guide?.find((g) => g.key === k)} doors={!trial}
                               listed={!!result.card?.work?.some((w) => w.key === k)} />,
            value: k === "hookz" ? result.hook_score : k === "feelz" ? result.feelz_score : result.scores?.[k],
            // The take's OWN dimensions (`rated_lyrics`, not the toggle's state now): the
            // member may have switched it since, and a row that followed a checkbox
            // would relabel a score that was never given.
            // Every scored skill's own reason and tip, when the coach gave them; otherwise
            // main's fallback (the strongest moment filed under that skill, or the wit note).
            detail: withMeaning(price?.describe?.[k], k === "hookz" ? result.hook_why : k === "feelz" ? result.feelz_why
              : result.score_notes?.[k]
                ? <>{result.score_notes[k].why}{result.score_notes[k].tip && <span className="block text-mcz-cyan/80">→ {result.score_notes[k].tip}</span>}</>
                : (heardFor(result.heard, k) || (result.rated_extras || []).includes(k) ? (heardFor(result.heard, k) || result.wit_note) : undefined)),
          }))} />

          {hasCardFirst(result) && <ScoreDetails card={result.card} appKey={appKey} practice={result.practice} doors={!trial} />}
          {!hasCardFirst(result) && result.strengths?.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-300/80">{result.reference ? "What this track does well" : "What worked"}</p>
              <ul className="mt-1 space-y-1">
                {result.strengths.map((s, i) => (
                  <li key={i} className="text-[12px] leading-relaxed text-white/65">· {s}</li>
                ))}
              </ul>
            </div>
          )}

          {!hasCardFirst(result) && !result.reference && result.fixes?.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-mcz-ember/80">Fix this</p>
              <ul className="mt-1 space-y-1">
                {result.fixes.map((s, i) => (
                  <li key={i} className="text-[12px] leading-relaxed text-white/65">· {s}</li>
                ))}
              </ul>
            </div>
          )}

          {result.reference && result.borrow && (
            <p className="rounded-lg border border-mcz-cyan/25 bg-mcz-cyan/5 px-3 py-2 text-[12px] text-white/70">
              <span className="font-semibold text-mcz-cyan">Worth borrowing · </span>{result.borrow}
            </p>
          )}
          {/* What to practise — and why, and how. A drill with no reason is a chore;
              a reason with no steps is a lecture. `practice` is the coach's own, one per
              fix, written about THIS take; `next_drill` is the older single-line form and
              is only shown when no practice came back. */}
          {!hasCardFirst(result) && !result.reference && (result.practice?.length > 0 ? (
            <div className="space-y-2">
              <p className="text-[12px] font-bold uppercase tracking-widest text-fuchsia-300">Next drill recommended</p>
              {result.practice.map((p, i) => (
                <div key={i} className="space-y-1 rounded-lg border border-mcz-cyan/25 bg-mcz-cyan/5 px-3 py-2 text-[12px] leading-relaxed text-white/75">
                  <p><span className="font-semibold text-mcz-cyan">What · </span>{p.what}</p>
                  {p.why && <p><span className="font-semibold text-mcz-cyan">Why · </span>{p.why}</p>}
                  {p.how && <p><span className="font-semibold text-mcz-cyan">How · </span>{p.how}</p>}
                </div>
              ))}
            </div>
          ) : result.next_drill && (
            <p className="rounded-lg border border-mcz-cyan/25 bg-mcz-cyan/5 px-3 py-2 text-[12px] text-white/70">
              <span className="font-semibold text-mcz-cyan">Next drill · </span>{result.next_drill}
            </p>
          ))}

          <HeardList result={result} labels={price?.scores} />

          {/* The member's score card: the coach's own score and words, minted
              by the server, with their handle as the referral code. (The
              trial page has its own share row under the result.) */}
          {!trial && !IN_SHELL_COACH && !result.reference && (
            <button className="neon-btn-ghost !w-auto px-3 py-1.5 text-xs inline-flex items-center gap-1"
                    title="Your take with the coach's read over it, 9:16 — made free in the browser"
                    onClick={() => handOff("videoconnectz", "coach-promo", { coach_review: {
                      score: result.score, exact: result.score_exact, label: price?.label || "Coach",
                      verdict: result.verdict, strengths: result.strengths || [], fixes: result.fixes || [],
                      media_url: result.kept_url || result.post_media_url || (blob ? URL.createObjectURL(blob) : ""),
                      media_kind: isVideo ? "video" : "audio" } })}>
              🎬 Coach Review Promo Video <span className="text-white/55">· free</span>
            </button>
          )}
          {!trial && !IN_SHELL_COACH && !result.reference && (
            <SendTo from={appKey} kind="take" label="Send this take to any app"
                    item={{
                      kind: result.post_id ? "post" : result.kept_upload_id ? "upload" : "take",
                      take_score_id: result.take_score_id,
                      title: `${price?.label || "Coach"} take — ${result.score_exact != null ? Number(result.score_exact).toFixed(1) : result.score}/10`,
                      text: [result.verdict, result.share_url ? `${location.origin}${result.share_url}` : ""].filter(Boolean).join("\n\n"),
                      description: result.verdict || "",
                      ...(result.post_id ? { post_id: result.post_id } : {}),
                      ...(result.kept_upload_id ? { upload_id: result.kept_upload_id } : {}),
                      ...(result.kept_url ? { [isVideo ? "video_url" : "audio_url"]: result.kept_url, url: result.kept_url } : {}),
                    }} />
          )}
          {!trial && !IN_SHELL_COACH && !result.reference && <RangeAsk appKey={appKey} check={result.range_check} />}
          {!trial && !IN_SHELL_COACH && !result.reference && <TakeItFurther doors={(result.exports || []).filter((d) => d.kind !== "post_take" && d.kind !== "post_read")} appKey={appKey} />}
          {/* A reference listen / Radar read has no take of yours to post, but the READ can be posted (to show the person it is about). */}
          {!trial && !IN_SHELL_COACH && result.reference && <TakeItFurther doors={(result.exports || []).filter((d) => d.kind !== "post_take" && d.kind !== "post_read")} appKey={appKey} />}
          {!trial && !IN_SHELL_COACH && !result.reference && result.share_url && (
            <SocialBar item={`score:${result.share_url.replace(/^\/s\//, "")}`} canRate={false} compact />
          )}
          {!trial && !IN_SHELL_COACH && !result.reference && result.share_url && <ShareScoreCard key={result.share_url} url={result.share_url} kept={!!result.kept} tier={result.card?.overall?.tier || null} score={result.score} exact={result.score_exact} extras={[result.hook_score != null && { label: "HookZ", value: result.hook_score }, result.feelz_score != null && { label: "FeelZ", value: result.feelz_score }].filter(Boolean)} />}
          {!trial && !IN_SHELL_COACH && <BeatItTomorrow appKey={appKey} result={result} price={price} canAgain={!refMode} />}
          {!IN_SHELL_COACH && !result.reference && <PostWithRead result={result} blob={blob} appKey={appKey} trial={trial} isVideo={isVideo} takeName={takeName} genre={genre} />}

          {!trial && !IN_SHELL_COACH && !result.reference && <CoachVoicePlayer result={result} />}

          {/* The SONG, kept out of the performance number entirely — its own
              card, its own label, its own score, right beside the one it is
              easiest to confuse with. A take can connect with real listeners
              while the performance underneath still has real work to do;
              rendering these as one grid or one number is exactly the
              confusion this card exists to end. Absent (not 0) when the take
              was a warm-up or exercise with no actual song to react to. */}
          {result.song_score != null && (
            <div className="flex items-center gap-3 rounded-xl border border-amber-400/30 bg-amber-400/[0.06] p-3">
              <span className={`font-display text-2xl font-extrabold ${scoreColor(result.song_score)}`}>
                🎶 {result.song_score}<span className="text-sm text-white/30">/10</span>
              </span>
              <div className="flex-1">
                <p className="text-[10px] uppercase tracking-widest text-amber-300/80">
                  {result.reference ? "Song — separate from the reading above" : wholeSong ? "Song — separate from the score above" : "Song — separate from the performance score above"}
                </p>
                {result.song_why && (
                  <p className="text-[12px] leading-relaxed text-white/80">{result.song_why}</p>
                )}
              </div>
            </div>
          )}

          {/* HookZ: the chorus, with its own number on show AND counted in the overall
              (it is one more strength-weighted part, `hook_counted`). Absent, never 0,
              when the take has no chorus or hook to judge. */}
          {result.hook_score != null && (
            <div className="flex items-center gap-3 rounded-xl border border-fuchsia-400/30 bg-fuchsia-400/[0.06] p-3">
              <span className={`font-display text-2xl font-extrabold ${scoreColor(result.hook_score)}`}>
                🪝 HookZ {result.hook_score}<span className="text-sm text-white/30">/10</span>
              </span>
              <div className="flex-1">
                <p className="text-[10px] uppercase tracking-widest text-fuchsia-300/80">
                  HookZ (chorus) — {result.hook_counted ? "counted in your overall score" : "not counted in the overall"}
                </p>
                {result.hook_why && (
                  <p className="text-[12px] leading-relaxed text-white/80">{result.hook_why}</p>
                )}
              </div>
            </div>
          )}

          {/* FeelZ: how strongly the take moves a listener, rated apart from the polish
              and counted in the overall. It is the AI's read as a listener — said on the
              card — and real listeners' ratings (the line under the score) sit beside it
              as the check. Absent, never 0, for an exercise with nothing to feel. */}
          {result.feelz_score != null && (
            <div className="flex items-center gap-3 rounded-xl border border-rose-400/30 bg-rose-400/[0.06] p-3">
              <span className={`font-display text-2xl font-extrabold ${scoreColor(result.feelz_score)}`}>
                💗 FeelZ {result.feelz_score}<span className="text-sm text-white/30">/10</span>
              </span>
              <div className="flex-1">
                <p className="text-[10px] uppercase tracking-widest text-rose-300/80">
                  FeelZ{result.feelz_emotion ? ` · ${result.feelz_emotion}` : ""} — {result.feelz_counted ? "counted in your overall score" : "not counted in the overall"}
                </p>
                {result.feelz_why && (
                  <p className="text-[12px] leading-relaxed text-white/80">{result.feelz_why}</p>
                )}
                <p className="text-[11px] text-white/60">
                  The coach's read as a listener, not a prediction of how anyone will feel — people's own ratings are the real test.
                </p>
              </div>
            </div>
          )}
          <FeelzTips tips={result.feelz_tips} cause={result.feelz_cause_label} onGear={() => spotlight("coach-upgrades")} />
          <MixTips tips={result.mix_tips} />

          {/* Where you are, and where you're going. A score with no
              destination is a number, not coaching — so the two sit together,
              current read first. Each row hides itself when the coach had
              nothing honest to put in it (a take too short to read a range
              from says so by leaving this empty). */}
          {(result.now || result.goal) && (
            <div className="grid gap-2 sm:grid-cols-2">
              {result.now && (
                <div className="rounded-xl border border-white/[0.08] bg-black/20 p-3">
                  <p className="mb-1 text-[10px] uppercase tracking-widest text-white/55">
                    {result.reference ? "What this track is" : "Where you're at"}
                  </p>
                  <p className="text-[12px] leading-relaxed text-white/75">{result.now}</p>
                </div>
              )}
              {result.goal && (
                <div className="rounded-xl border border-mcz-cyan/25 bg-mcz-cyan/[0.05] p-3">
                  <p className="mb-1 text-[10px] uppercase tracking-widest text-mcz-cyan/80">
                    {result.reference ? "What it's going for" : "What you're aiming at"}
                  </p>
                  <p className="text-[12px] leading-relaxed text-white/80">{result.goal}</p>
                </div>
              )}
            </div>
          )}

          {result.range_profile && (
            <div className="rounded-xl border border-white/[0.08] bg-black/20 p-3">
              <p className="mb-1 text-[10px] uppercase tracking-widest text-white/55">
                📏 {result.reference ? "Its range" : "Your range"}
              </p>
              <p className="text-[12px] leading-relaxed text-white/75">{result.range_profile}</p>
            </div>
          )}

          {result.style_fit && (
            <div className="rounded-xl border border-white/[0.08] bg-black/20 p-3">
              <p className="mb-1 text-[10px] uppercase tracking-widest text-white/55">
                🎯 {style || genre}
              </p>
              <p className="text-[12px] leading-relaxed text-white/75">{result.style_fit}</p>
            </div>
          )}

          {/* What it made of the writing, and — first — what it actually
              heard. The words come before the verdict on purpose: a lyric
              review is worth nothing if the member cannot check it was
              listening to the right words, and this is the one field on the
              screen where a confident wrong answer is hardest to spot. */}
          {(result.lyrics_note || result.lyrics_read) && (
            <div className="rounded-xl border border-white/[0.08] bg-black/20 p-3 space-y-1.5">
              <p className="text-[10px] uppercase tracking-widest text-white/55">📝 Your words</p>
              {result.lyrics_read && (
                <p className="whitespace-pre-wrap text-[12px] italic leading-relaxed text-white/55">
                  {result.lyrics_read}
                </p>
              )}
              {result.lyrics_note && (
                <p className="text-[12px] leading-relaxed text-white/75">{result.lyrics_note}</p>
              )}
            </div>
          )}

          {/* Kept apart from the performance notes above, because that is the
              whole claim the toggle makes: production is scored in its own box
              or not at all. */}
          {result.mix_note && (
            <div className="rounded-xl border border-white/[0.08] bg-black/20 p-3 space-y-1.5">
              <p className="text-[10px] uppercase tracking-widest text-white/55">🎚️ Your mix</p>
              <p className="text-[12px] leading-relaxed text-white/75">{result.mix_note}</p>
            </div>
          )}

          {!trial && !IN_SHELL_COACH && !result.reference && (
            <CoachUpgrades appKey={appKey} price={price} takeScoreId={result.take_score_id} />
          )}
          {/* Both stores require an in-app way to flag AI output. The SkillZ app names the take alone; everywhere
              else the coach's words go with it. */}
          {IN_SKILLZ && !result.reference && <ReportTake takeId={result.take_score_id} appKey={appKey} />}
          {(!IN_SKILLZ || result.reference) && <ReportAI app={appKey} id={result.take_score_id} said={[result.verdict, result.mix_note, result]} />}

          {!trial && (
            <p className="text-[11px]">
              {result.cost_cents
                ? <span className="text-mcz-ember">−{result.cost_cents} 🏷️ spent</span>
                : <span className="text-emerald-300">Free — a daily prompt covered it 🏷️</span>}
            </p>
          )}

          {/* The score is not a dead end either: it says which post it scored
              and takes you back to it. When the post is yours the coaching is
              kept ON it, so it is there next time without paying twice. */}
          {result.reference && (
            <div className="space-y-2 rounded-xl border border-white/10 bg-black/20 p-3">
              <p className="text-[11px] text-white/60">
                Not saved to your progress. This read of someone else's track isn't on your profile
                and doesn't count toward your skills. It isn't posted unless you choose "Post this read" in Take it further.
              </p>
              <button type="button" className="neon-btn !w-auto px-4"
                      onClick={() => switchMode("take")}>
                Now try your own take{style || genre ? ` in ${style || genre}` : ""}
              </button>
            </div>
          )}
          {result.source === "post" && (
            <p className="text-[11px] text-white/60">
              {result.saved_to_post
                ? `Kept on "${result.post_title}" — it'll be on the post next time you look.`
                : <>Scored <button className="hover:underline" onClick={() => openMember(result.post_author)}>@{result.post_author}</button>'s "{result.post_title}". This read is yours; their post is untouched.</>}
              {" "}
              <button className="re-link" onClick={() => goToSpot("postz", "feed")}>
                Back to the post
              </button>
            </p>
          )}

          <p className="text-[10px] text-white/30">{price?.caveat}</p>
        </div>
      )}
    </div>
  );
}
