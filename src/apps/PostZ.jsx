// PostZ — the feed, wired to the API that exists.
//
// This tab was written against an imagined backend. It fetched `/api/postz/`
// (a root path that only ever served ONE post by id), read `content`, `genre`,
// `view_count`, `avg_rating`, `comment_count` — fields a Post has never had —
// and posted to `/api/postz/{id}/rate/` and `/{id}/comment/`, neither of which
// exists. So the tab loaded, said "No PostZ yet", and every action failed.
//
// The real shapes:
//   GET  /api/economy/postz/?sort=hot          → { posts: [...] }
//   POST /api/economy/postz/                   → { title, description, genre, visibility, media }
//   POST /api/economy/uploads/                 → hosts a recording, returns its URL
//   GET  /api/economy/social/?item=post:<id>   → reactions, comments, my rating
//   POST /api/economy/social/rate/             → { item, action:"rate", score }
//   POST /api/economy/social/comment/          → { item, body }
//   POST /api/economy/social/listened/         → { item, seconds, finished }
//
// The unlock countdowns tick from the SERVER's `age_sec`, and the unlock
// lengths come from the server too — a phone an hour fast used to show a post
// as rateable the moment it landed.
//
// The age window is only a floor now. Rating a track also needs it to have
// been PLAYED — the age gate stopped nobody on a post older than a minute,
// which was every post anybody ever scrolled past. See `listen.js`.
import EntryAttachments, { newKey } from "../components/EntryAttachments.jsx";
import { PollEdit, PollView } from "../components/Poll.jsx";
import PostComments from "../components/PostComments.jsx";
import PostDrafts from "../components/PostDrafts.jsx";
import { pollBody } from "../boardz.js";
import { FEEDS, addOlder, agoText, feedUrl, firstTime, fromDraft, postBody, refreshTop, toLocalInput, whenText } from "../postFeed.js";
import MediaGallery from "../components/MediaGallery.jsx";
import { albumExtras } from "../journalMedia.js";
import SendTo from "../components/SendTo.jsx";
import KeyBadge from "../components/KeyBadge.jsx";
import { useInViewTracker } from "../viewz.js";
import ViewCount from "../components/ViewCount.jsx";
import { celebrate } from "../celebrate.js";
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle, Check as CheckIcon, Flame, Handshake, Loader2, Lock, RefreshCw, Bookmark, BookmarkCheck, CalendarClock, ChevronDown, Search, SlidersHorizontal,
  Pencil, Pin, Send, Share2, ThumbsDown, ThumbsUp, Trash2, X as XIcon,
  Rocket,
} from "lucide-react";
import { api } from "../api.js";
import { HIDE_PURCHASES } from "../platform.js";
import AddMoney from "../components/AddMoney.jsx";
import { PushAsk } from "../components/PushSettings.jsx";
import { playTrack, useNowPlaying } from "../nowPlaying.js";
import { usePinned, setPinned } from "../pinned.js";
import OfferPanel from "../OfferPanel.jsx";
import SoundCloudLibrary from "../components/SoundCloudLibrary.jsx";
import KarmaRewards from "../KarmaRewards.jsx";
import { asList } from "../shape.js";
import { useCharLimit } from "../limits.js";
import CharLimit, { TierCharTable } from "../CharLimit.jsx";
import TierUpgradePrompt from "../components/TierUpgradePrompt.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { IconImg } from "../IconImg.jsx";
import { GENRE_GROUPS, genreLabel } from "../genres.js";
import TakeAnalysisDisplay from "../components/TakeAnalysisDisplay.jsx";
import MentionText from "../MentionParser.jsx";
import MemberName from "../MemberName.jsx";
import ThoroughMark from "../components/ThoroughMark.jsx";
import SkillsUsed from "../SkillsUsed.jsx";
import { SkillsCredited } from "../components/SkillProof.jsx";
import MediaFields from "../MediaFields.jsx";
import { hasBlobs, mediaItems, primaryMedia, storageNote, uploadBlob, uploadWork } from "../uploadWork.js";
import { ENERGY, MONEY, PROMPTZ } from "../resources.js";
import { labelForSkill, skillQuoteLine } from "../personaSkills.js";
import { playSound } from "../sound.js";
import { useSay } from "../voice.js";
import { P } from "../phrases.js";
import { goToSpot, openMember } from "../goto.js";
import { handOff, onHandoff } from "../handoff.js";
import ShareSheet from "../components/ShareSheet.jsx";
import PromoteButton from "../components/PromoteButton.jsx";
import PromoLine from "../components/PromoLine.jsx";
import CoachReadCard, { CoachReadSetting } from "../components/CoachReadCard.jsx";
import PostEmbeds from "../PostEmbeds.jsx";
import PostParts from "../components/PostParts.jsx";
import { OpenIn, usePostDoors } from "../components/PostDoors.jsx";
import RangeGates from "../RangeGates.jsx";
import { ChallengeButton } from "../ChallengeZ.jsx";
import { trackListening } from "../listen.js";
import EditWindowCountdown from "../components/EditWindowCountdown.jsx";
import LeaderboardZ from "./LeaderboardZ.jsx";
import { useRemembered } from "../useRemembered.js";
import { remember } from "../remember.js";
import UsualHint from "../components/UsualHint.jsx";
import MoodPicker from "../components/MoodPicker.jsx";
import GenreDetect from "../components/GenreDetect.jsx";
import { IN_SHELL } from "../standalone.js";
import { toggleKey } from "../moodPick.js";

const SORTS = [["hot", "Hot"], ["new", "New"], ["top", "Top rated"]];



/** An <audio>/<video> that tells the server how much of it was really played.
 *
 * The rating gate used to be the post's AGE, which stopped nobody: anything
 * older than a minute could be rated without pressing play. The seconds are
 * counted off this element instead — see `listen.js` for what does and does
 * not count.
 */
function ListenedMedia({ kind, src, item, className, onProgress }) {
  const ref = useRef(null);
  useEffect(() => trackListening(ref.current, item, onProgress), [item]);
  const Tag = kind === "video" ? "video" : "audio";
  return <Tag ref={ref} src={src} controls className={className} />;
}

/** Audio plays in the app-wide bar (NowPlayingBar), so a track keeps going
 *  while the member scrolls or switches tabs. The bar banks the listening
 *  exactly as ListenedMedia did and its heartbeats come back here, so the
 *  rating unlock on this card still runs off the server's credited seconds. */
function BarPlay({ src, item, title, author, url, onProgress }) {
  const np = useNowPlaying();
  const isOn = np.track?.item === item;
  const heard = np.heard[item];
  useEffect(() => { if (heard) onProgress?.(heard); }, [heard]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <button type="button" onClick={() => playTrack({ item, src, title, author, url })}
            className={`mt-3 flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-sm transition ${
              isOn ? "border-mcz-ember/60 bg-mcz-ember/10 text-white" : "border-white/10 bg-white/[0.03] text-white/80 hover:border-mcz-ember/40"}`}>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mcz-ember text-black">▶</span>
      <span className="truncate">{isOn ? "In the player below — keeps going while you browse" : "Play"}</span>
    </button>
  );
}

// One 1s clock for the whole feed, so every countdown ticks together.
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

// The rating reward as the server last stated it (amount, and whether today's
// cap is spent). Module-level because every card reads it and the feed load
// that sets it re-renders them all.
let RATING_REWARD = null;
const rewardLine = () => (RATING_REWARD
  ? (RATING_REWARD.amount ? `+${RATING_REWARD.amount} ${ENERGY} per rating (${RATING_REWARD.left_today} left today)`
                          : `Today's ${RATING_REWARD.cap} paid ratings are used — ratings still count, they just don't pay ${ENERGY}.`)
  : "");

// Server age → a local reference point, so countdowns run off the API's clock.
const mapPost = (s) => ({ ...s, localCreated: Date.now() - (s.age_sec || 0) * 1000 });

export default function PostZ() {
  const now = useNow();
  const { user } = useAuth();
  const [posts, setPosts] = useState(null);
  const [sort, setSort] = useState("hot");
  // Moods: the server's list of fifty; the artist declares up to song_max on a post; the feed can filter by one.
  const [moodCat, setMoodCat] = useState(null);
  const [songMoods, setSongMoods] = useState([]);
  const [moodFilter, setMoodFilter] = useState("");
  const [notMine, setNotMine] = useState(false);
  useEffect(() => { api("/api/economy/moods/").then(setMoodCat).catch(() => {}); }, []);
  const [loadErr, setLoadErr] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [genre, setGenre, setGenreQuiet] = useRemembered("postz.genre", "Trap");
  // 🆓 Freestyle rides ALONGSIDE the genre, never instead of it. A freestyle
  // Trap verse is still Trap — putting Freestyle in the genre list would have
  // forced a choice between the two and split the tag across every family.
  const [freestyle, setFreestyle] = useState(false);
  // Incognito: other members see "Anonymous". The server decides who may and says what it does (cost.incognito).
  const [anonymous, setAnonymous] = useState(false);
  const [skillsUsed, setSkillsUsed] = useState([]);
  // CoverZ / RemixeZ: the post this one is made from. The server checks it (public, someone else's)
  // and stores the credit; nothing is paid to the original yet, and the banner says so.
  const [derived, setDerived] = useState(null);
  // The original's cut, stated BEFORE posting (cost/gain rule) and read from the server, never typed here.
  const [derivedTerms, setDerivedTerms] = useState(null);
  useEffect(() => {
    if (derived && !derivedTerms) api("/api/economy/derivedz/").then(setDerivedTerms).catch(() => {});
  }, [derived, derivedTerms]);
  const [visibility, setVisibility] = useState("public");
  const [gates, setGates] = useState({});
  const [toast, setToast] = useState("");
  // Asked right after a post lands — the one moment a push is obviously worth
  // having — never on page load.
  const [justPosted, setJustPosted] = useState(false);
  const [posting, setPosting] = useState(false);
  const [work, setWork] = useState({});      // MediaFields' shape
  const [pictures, setPictures] = useState([]);   // several, in order: more than one makes the post an album
  const [poll, setPoll] = useState(null);
  const [more, setMore] = useState(false);        // the parts of the composer most posts don't need
  const [draftId, setDraftId] = useState(0);      // the draft open in the composer
  const [at, setAt] = useState("");               // the time picked for it, as this device's clock shows it
  const [drafts, setDrafts] = useState(null);
  // Which feed, what is searched for, and where the next page starts (the server's own marker).
  const [feed, setFeed] = useState("");
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [next, setNext] = useState(null);
  const [olderBusy, setOlderBusy] = useState(false);
  const asked = useRef(0);
  const view = useRef(0);                         // moves when the feed, order, mood or search does
  const opened = useRef(false);                   // an older page is on screen, so a refresh keeps it
  useEffect(() => { api("/api/economy/postz/drafts/").then(setDrafts).catch(() => {}); }, []);
  useEffect(() => { const t = setTimeout(() => setQ(typed.trim()), 350); return () => clearTimeout(t); }, [typed]);
  const [storage, setStorage] = useState(null);
  const [cost, setCost] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  // The owner can edit and delete any post at any age. The server enforces it;
  // this only decides whether the buttons are worth drawing.
  const [isOwner, setIsOwner] = useState(false);
  const cl = useCharLimit();
  const charLimit = cl.unlimited ? null : cl.limit;
  const charState = cl.ready ? cl.state(description) : null;

  // Another app can hand over a draft (BodieZ's session summary, LogZ). It
  // fills the composer and stops there: the member still sees the price on
  // the Post button and decides.
  useEffect(() => onHandoff("postz", (p) => {
    if (p.title) setTitle(String(p.title).slice(0, 160));
    const body = p.description ?? p.text;
    if (body) setDescription(String(body).slice(0, 4000));
    // A file from FileZ arrives already hosted: its stable address goes straight into
    // the slot, so posting it uploads nothing a second time.
    const files = {};
    if (p.image_url) setPictures((l) => [...l, { key: newKey(), type: "image", title: "", url: String(p.image_url) }]);
    for (const slot of ["audio", "video"]) {
      if (p[`${slot}_url`]) files[`${slot}_url`] = String(p[`${slot}_url`]);
    }
    if (Object.keys(files).length) setWork((w) => ({ ...w, ...files }));
  }), []);

  useEffect(() => {
    api("/api/auth/stats/").then((st) => setIsOwner(!!st?.is_owner)).catch(() => {});
  }, []);

  // The landing OAuthCallback.jsx sends a member to after a SoundCloud
  // import, carrying the count — this is the one place that reads it.
  // Without this the confirmation the redirect exists for never fired: the
  // import ran, the drafts were there to scroll to, but nothing said so.
  useEffect(() => {
    const n = new URLSearchParams(window.location.search).get("imported");
    if (n == null) return;
    const count = parseInt(n, 10) || 0;
    // The server's own sentence when we have it: it is the one that knows
    // about private tracks left behind and a run cut short. The count-only
    // copy is the fallback for when storage was unavailable.
    let detail = "";
    try { detail = JSON.parse(sessionStorage.getItem("mcz_sc_import_result") || "{}").detail || ""; } catch { /* fallback below */ }
    try { sessionStorage.removeItem("mcz_sc_import_result"); } catch { /* nothing to clear */ }
    setToast(detail ? `🎧 ${detail}` : count > 0
      ? `🎧 ${count} track${count === 1 ? "" : "s"} imported as private drafts — Publish each one when you're ready.`
      : "No new tracks to import — everything from SoundCloud is already here.");
    setTimeout(() => setToast(""), detail ? 9000 : 5000);
    // Strip the param so a refresh doesn't re-show a stale confirmation.
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  // One post changed in place, or removed when `next` is null. Beats reloading
  // the feed: a re-sort under somebody's thumb after they edited a caption is
  // its own small betrayal.
  const replacePost = (id, next) => setPosts((cur) => (cur || []).flatMap(
    (x) => (x.id !== id ? [x] : next ? [mapPost(next)] : [])));

  async function load({ quiet } = {}) {
    if (!quiet) setRefreshing(true);
    const mine = ++asked.current;                 // a slow answer to an old question never lands on a new one
    try {
      const data = await api(feedUrl({ sort, mood: moodFilter, feed, q }));
      if (mine !== asked.current) return;
      if (data?.rating_reward) RATING_REWARD = data.rating_reward;
      const top = asList(data?.posts).map(mapPost);
      const keep = quiet && opened.current;
      setPosts((cur) => (keep ? refreshTop(cur, top) : top));
      if (!keep) { setNext(data?.next || null); opened.current = false; }
      setLoadErr("");
    } catch (e) {
      if (mine === asked.current && !quiet) { setLoadErr(e.message || "Couldn't load PostZ."); setPosts((cur) => cur || []); }
    } finally {
      if (mine === asked.current) setRefreshing(false);
    }
  }

  async function older() {
    if (!next || olderBusy) return;
    setOlderBusy(true);
    const mine = view.current;
    try {
      const data = await api(feedUrl({ sort, mood: moodFilter, feed, q }, next));
      // The feed was switched while this was on its way: these posts belong to the old one.
      if (mine === view.current) {
        opened.current = true;
        setPosts((cur) => addOlder(cur, asList(data?.posts).map(mapPost)));
        setNext(data?.next || null);
      }
    } catch (e) { flash(e.message || "Couldn't load more."); }
    setOlderBusy(false);
  }

  // The price of the skills picked, quoted before the button rather than
  // discovered by pressing it. Re-asked whenever the picks change, because a
  // stale quote is the same lie as no quote.
  useEffect(() => {
    const q = skillsUsed.length ? `?skills=${encodeURIComponent(skillsUsed.join(","))}` : "";
    api(`/api/economy/postz/cost/${q}`).then(setCost).catch(() => setCost(null));
  }, [skillsUsed]);

  useEffect(() => {
    opened.current = false;
    view.current += 1;
    load();
    const t = setInterval(() => { if (document.visibilityState === "visible") load({ quiet: true }); }, 30000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sort, moodFilter, feed, q]);

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(""), 3200); };

  const something = title.trim() || description.trim() || hasBlobs(work) || mediaItems(work).length || pictures.length || poll;

  // Everything picked goes up first, one at a time, and each file keeps its address as it lands: a post that fails
  // halfway never sends the same file twice, and never goes out having quietly lost one.
  async function readyBody() {
    if (poll && !pollBody(poll)) throw new Error("A poll needs at least two different answers.");
    if (hasBlobs(work) || pictures.some((p) => p.blob)) flash("Uploading…");
    let pics = pictures;
    for (const p of pictures) {
      if (!p.blob) continue;
      const up = await uploadBlob(p.blob, "image");
      pics = pics.map((x) => (x.key === p.key ? { key: x.key, type: "image", title: x.title, url: up.url } : x));
      setPictures(pics);
      setStorage(up.storage);
    }
    const { work: hosted, storage: st } = await uploadWork(work);
    if (st) { setStorage(st); setWork(hosted); }
    const t = title.trim();
    return postBody({ title, description, genre, freestyle, visibility, moods: songMoods, notMine, anonymous, gates, skills: skillsUsed, derived, poll: pollBody(poll) },
      [...mediaItems(hosted, t), ...pics.map((p) => ({ url: p.url, type: "image", title: p.title || t, lyrics: "" }))], primaryMedia(hosted));
  }

  function clearComposer() {
    setTitle(""); setDescription(""); setSkillsUsed([]); setSongMoods([]); setNotMine(false); setAnonymous(false); setFreestyle(false);
    setWork({}); setPictures([]); setPoll(null); setDerived(null); setDraftId(0); setAt("");
  }

  async function createPost() {
    if (!title.trim() || posting) return;
    setPosting(true);
    try {
      const s = await api("/api/economy/postz/", { method: "POST", body: { ...(await readyBody()), ...(draftId ? { draft_id: draftId } : {}) } });
      playSound("post");
      setPosts((cur) => [mapPost(s), ...(cur || [])]);
      if (draftId) api("/api/economy/postz/drafts/").then(setDrafts).catch(() => {});
      clearComposer();
      flash("Posted. Rating opens in 30s, comments in 60s.");
      setJustPosted(true);
    } catch (e) {
      flash(e.message || "Couldn't post.");
    } finally {
      setPosting(false);
    }
  }

  // Keep it for later, with a time to go out or without one. Free: nothing is charged until it goes out.
  async function keep(when) {
    if (posting) return;
    setPosting(true);
    try {
      const r = await api(`/api/economy/postz/drafts/${draftId ? `${draftId}/` : ""}`, {
        method: draftId ? "PUT" : "POST",
        body: { payload: await readyBody(), post_at: when ? new Date(when).toISOString() : null },
      });
      setDrafts(r);
      clearComposer();
      flash(r.saved.post_at ? `Scheduled. It goes out ${whenText(r.saved.post_at)}.` : "Kept in your drafts.");
    } catch (e) {
      flash(e.message || "Couldn't keep that. It's all still here.");
    } finally {
      setPosting(false);
    }
  }

  function openDraft(d) {
    if (something && d.id !== draftId && !window.confirm("Open this draft? What's in the box now will be replaced.")) return;
    const f = fromDraft(d);
    setTitle(f.title); setDescription(f.description); if (f.genre) setGenreQuiet(f.genre);
    setFreestyle(f.freestyle); setVisibility(f.visibility); setSongMoods(f.moods); setNotMine(f.notMine); setAnonymous(f.anonymous);
    setGates(f.gates); setSkillsUsed(f.skills); setDerived(f.derived); setPoll(f.poll); setWork(f.work); setPictures(f.pictures);
    setDraftId(d.id); setAt(d.post_at ? toLocalInput(d.post_at) : "");
    goToSpot("postz", "post-compose");
  }

  const searchTag = (tag) => { setFeed(""); setTyped(`#${tag}`); setQ(`#${tag}`); document.querySelector("[data-tour='postz-find']")?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  if (posts === null && !loadErr) {
    return <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading PostZ…</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
      {/* FunnelZ offers, above the feed, because this is where every member
          lands after signing in and an offer nobody scrolls to is an offer
          nobody got. It renders NOTHING when the server has nothing true to
          say, so on most visits this line costs a member zero pixels. */}
      <OfferPanel />
      <SoundCloudLibrary />
      {/* What rating, voting and commenting pay, and how much of today's
          allowance is left — above the feed, because this is the screen where
          all three happen and a reward found out afterwards is a coincidence.
          Collapsed to one line of counters by default: a price list between a
          member and their feed is a price list nobody reads. */}
      <KarmaRewards />

      <header className="flex items-center gap-3">
        <IconImg icon="postz.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24" />
        <div className="flex-1">
          <h2 className="sr-only">PostZ</h2>
          <p className="text-xs text-white/60">Community rating &amp; comments open on a timer.</p>
        </div>
        <button className="rounded-lg p-2 text-white/50 hover:bg-white/[0.06] hover:text-white"
                onClick={() => load()} title="Refresh feed">
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
        </button>
      </header>

      <div className="re-card space-y-3" data-tour="post-compose">
        <div className="re-label">Create a PostZ</div>
        <input
          data-tour="composer"
          className="w-full rounded-xl border border-white/[0.08] bg-black/40 p-3 text-sm text-white placeholder-white/30 outline-none focus:border-mcz-ember/60"
          placeholder="Title — the track, the bars, the call"
          maxLength={160}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="w-full resize-none rounded-xl border border-white/[0.08] bg-black/40 p-3 text-sm text-white placeholder-white/30 outline-none focus:border-mcz-ember/60"
          rows={3}
          maxLength={charLimit ?? undefined}
          placeholder="Say more about it…"
          value={description}
          onChange={(e) => setDescription(cl.clamp(e.target.value))}
        />
        <div className="text-right text-[10px] text-white/50">
          {description.length.toLocaleString()} / {charLimit ? charLimit.toLocaleString() : "∞"}
        </div>

        {/* Show tier comparison when user is near or at character limit */}
        {charState === "near" && (
          <TierUpgradePrompt limit="char" current={description.length} userTier={user?.tier} onUpgrade={() => window.dispatchEvent(new CustomEvent("mcz-goto-tab", { detail: "membershipz" }))} />
        )}

        <MediaFields value={work} onChange={setWork} label="A recording, a video or lyrics" pictures={false} />
        {cost?.pictures_max && (
          <EntryAttachments key={draftId || "new"} value={pictures} onChange={setPictures} cap={cost.pictures_max} noun="post" what="pictures" onPlan={false} />
        )}
        {storage && <p className="text-xs text-white/60">{storageNote(storage)}</p>}
        {poll ? <PollEdit poll={poll} onChange={setPoll} rules={cost?.poll || { max: 6, option_max: 80, days: [7] }} />
          : cost?.poll && <button type="button" className="re-link py-1 text-sm" onClick={() => setPoll({ options: ["", ""], days: 7 })}>Add a poll · free</button>}

        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Genre" data-memo="own" className="neon-input !w-auto" value={genre} onChange={(e) => setGenre(e.target.value)}>
            {GENRE_GROUPS.map((grp) => (
              <optgroup key={grp.key} label={`${grp.emoji} ${grp.label}`}>
                {grp.genres.map(([name, emoji]) => (
                  <option key={name} value={name}>{name} {emoji}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <UsualHint field="postz.genre" value={genre} onUse={setGenre} />
          {!IN_SHELL && <GenreDetect file={work.audio_blob || work.video_blob} genre={genre} onDetect={setGenreQuiet} />}
          <span className="flex flex-wrap gap-1" role="group" aria-label="Who can see it">
            {[["public", "Everyone", "Anybody, with or without an account"], ["restricted", "Members", "Signed-in members only"], ["private", "Only me", "Nobody else, until you publish it"]].map(([value, label, tip]) => (
              <button key={value} type="button" onClick={() => setVisibility(value)} title={tip} aria-pressed={visibility === value}
                      className={`pill !text-xs ${visibility === value ? "!border-mcz-cyan !text-mcz-cyan" : "!text-white/70"}`}>{label}</button>
            ))}
          </span>
        </div>
        {visibility === "restricted" && <RangeGates requirements value={gates} onChange={setGates} title="Which members can join it" />}
        {derived && (
          <div className="rounded-xl border border-mcz-cyan/30 bg-black/30 p-2 text-xs text-white/75">
            {derived.kind === "cover" ? "🫴🏼 Cover" : "🔄 Remix"} of "{derived.title}", credited to the original on your post.{" "}
            {derivedTerms?.text || ""}{" "}
            <button type="button" className="text-mcz-cyan hover:underline" onClick={() => setDerived(null)}>Post as new work instead</button>
          </div>
        )}

        <button type="button" className="flex w-full items-center gap-2 py-1 text-left text-sm text-white/75 hover:text-white" aria-expanded={more} onClick={() => setMore(!more)}>
          <SlidersHorizontal size={14} /> Skills, moods and more
          <span className="text-xs text-white/55">{[skillsUsed.length && `${skillsUsed.length} skill${skillsUsed.length === 1 ? "" : "s"}`, songMoods.length && `${songMoods.length} mood${songMoods.length === 1 ? "" : "s"}`, freestyle && "freestyle", anonymous && "anonymous", notMine && "not my work"].filter(Boolean).join(" · ")}</span>
          <ChevronDown size={15} className={`ml-auto transition-transform ${more ? "rotate-180" : ""}`} />
        </button>
        {more && (
          <div className="space-y-3">
            {/* What makes a post findable by the people who have those skills. */}
            <SkillsUsed value={skillsUsed} onChange={setSkillsUsed} label="Skills used on this" />
            {moodCat && (
              <div className="space-y-1">
                <div className="text-xs text-white/60">
                  How it feels, up to {moodCat.song_max || 3} ({songMoods.length} picked). People can filter by it; it never changes a rating. <span className="text-emerald-300">Free</span>
                </div>
                <MoodPicker cat={moodCat} selected={songMoods} onPick={(k) => setSongMoods((cur) => toggleKey(cur, k, moodCat.song_max || 3))} />
              </div>
            )}
            {/* Any genre can be freestyled, so it sits beside the genre and never in its list. */}
            <label className="flex items-start gap-2 text-sm text-white/85" data-tour="post-freestyle">
              <input type="checkbox" checked={freestyle} onChange={(e) => setFreestyle(e.target.checked)} className="mt-1" />
              <span>🆓 Freestyle: off the top, unwritten. Works with any genre.</span>
            </label>
            {cost?.incognito && (
              <label className="flex items-start gap-2 text-sm text-white/85" data-tour="post-incognito">
                <input type="checkbox" checked={anonymous} disabled={!cost.incognito.allowed} onChange={(e) => setAnonymous(e.target.checked)} className="mt-1" />
                <span>🕶️ Post anonymously{!cost.incognito.allowed && <span className="text-mcz-gold"> (Premium)</span>}.{" "}
                  <span className="text-xs text-white/60">{cost.incognito.note} Free. You can't edit it afterwards, only delete it.</span></span>
              </label>
            )}
            <label className="flex items-start gap-2 text-sm text-white/85">
              <input type="checkbox" checked={notMine} onChange={(e) => setNotMine(e.target.checked)} className="mt-1" />
              <span>This isn't my work, I'm sharing it. <span className="text-xs text-white/60">The post says so, shows no score as yours,
                never counts toward your scores or earns you as its author. Free. You can change this later.</span></span>
            </label>
          </div>
        )}

        {cost && (
          <p className="text-[10px] leading-relaxed text-white/50">
            {cost.cost.amount > 0 ? (
              <>Posting costs <span className="text-mcz-ember">−{cost.cost.amount} {ENERGY}</span>
                {" — "}
                {cost.lines.filter((l) => l.cents > 0).map((l) => skillQuoteLine(l, labelForSkill(l.skill))).join(" + ")}.
                {!cost.affordable && (
                  <span className="text-mcz-ember">
                    {" "}You have {cost.energy} — we'll take what's there.
                  </span>
                )}
              </>
            ) : (
              <>Free. Price your skills in ProfileZ and posts that use them cost
                what they're worth.</>
            )}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button data-tour="post-submit" className="re-btn !w-auto px-6" onClick={createPost} disabled={posting || !title.trim()}>
            {posting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
            {posting && (hasBlobs(work) || pictures.some((p) => p.blob)) ? " Uploading…" : " Post now"}
            {/* The price on the control itself, before it is pressed. */}
            {cost?.cost?.amount > 0
              ? <span className="ml-1 text-mcz-ember">−{cost.cost.amount} {ENERGY}</span>
              : <span className="ml-1 text-emerald-300">Free</span>}
          </button>
          {drafts && !at && <button type="button" className="pill inline-flex items-center gap-1.5 whitespace-nowrap !px-3 !py-2 !text-sm" disabled={posting} onClick={() => setAt(firstTime())}><CalendarClock size={14} /> Post later</button>}
          {drafts && <button type="button" className="pill inline-flex items-center gap-1.5 whitespace-nowrap !px-3 !py-2 !text-sm" disabled={posting || !something} onClick={() => keep("")}>Save draft</button>}
          {draftId > 0 && <button type="button" className="re-link py-2 text-sm" onClick={clearComposer}>Close the draft</button>}
        </div>
        {drafts && at && (
          <div className="space-y-2 rounded-xl border border-mcz-cyan/30 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-sm text-white/80">Goes out{" "}
                <input type="datetime-local" className="neon-input !w-auto text-sm" value={at} min={toLocalInput(now + drafts.window.min_minutes * 60000)}
                       max={toLocalInput(now + drafts.window.max_days * 86400000)} onChange={(e) => setAt(e.target.value)} />
              </label>
              <button type="button" className="re-btn !w-auto px-4" disabled={posting || !title.trim() || !at} onClick={() => keep(at)}>Schedule it · free</button>
              <button type="button" className="re-link py-2 text-sm" onClick={() => setAt("")}>No time</button>
            </div>
            <p className="text-xs text-white/60">Your own time. {drafts.limit != null && `${drafts.used} of ${drafts.limit} waiting on your plan. `}{drafts.note}</p>
          </div>
        )}
        {something && !title.trim() && <p className="text-xs text-mcz-gold">It needs a title before it can go out.</p>}
        <p className="text-xs text-white/60">
          Other members can rate it 30 seconds after it's up and comment after 60.
          {rewardLine() && <> Raters earn <span className="text-emerald-300">{rewardLine()}</span>.</>}
        </p>
        <CharLimit cl={cl} value={description} />
        <TierCharTable current={cl.tier} />
      </div>

      {drafts && <PostDrafts data={drafts} onData={setDrafts} onOpen={openDraft} openId={draftId}
                             onPosted={(p) => { setPosts((cur) => [mapPost(p), ...(cur || [])]); flash("Posted."); }} />}

      <div className="flex flex-wrap items-center gap-2" data-tour="postz-find">
        <span className="flex gap-1" role="group" aria-label="Whose posts">
          {FEEDS.map(([k, label]) => (
            <button key={k || "all"} aria-pressed={feed === k} className={`pill ${feed === k ? "pill-on" : ""}`} onClick={() => setFeed(k)}>{label}</button>
          ))}
        </span>
        <label className="relative min-w-[12rem] flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50" aria-hidden />
          <input type="search" className="neon-input !pl-9" placeholder="Search posts, @name or #tag" aria-label="Search posts" value={typed} onChange={(e) => setTyped(e.target.value)} />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        {SORTS.map(([k, label]) => (
          <button key={k} className={`pill ${sort === k ? "pill-on" : ""}`} onClick={() => setSort(k)}>
            {label}
          </button>
        ))}
        {moodCat && (
          <select aria-label="Filter by mood" data-nomemo="true" className="neon-input !w-auto text-[12px]"
                  value={moodFilter} onChange={(e) => setMoodFilter(e.target.value)}>
            <option value="">Any mood</option>
            {moodCat.list.map((m) => <option key={m.key} value={m.key}>{m.emoji} {m.label}</option>)}
          </select>
        )}
      </div>

      {justPosted && <PushAsk />}
      {toast && (
        <div className="rounded-lg border border-mcz-ember/40 bg-mcz-ember/10 px-4 py-2 text-sm text-mcz-ember">{toast}</div>
      )}

      {loadErr && (
        <div className="re-card flex items-start gap-2 text-sm">
          <AlertCircle size={16} className="mt-0.5 shrink-0 text-mcz-ember" />
          <div>
            <p className="text-white/80">{loadErr}</p>
            <button className="re-link mt-1 text-xs" onClick={() => load()}>Try again</button>
          </div>
        </div>
      )}

      {posts?.length === 0 && !loadErr && (
        <div className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-6 text-center text-sm text-white/75">
          {q || moodFilter ? <p>No post matches that.</p>
            : feed === "following" ? <><p>Nobody you follow has posted yet.</p><button className="re-link py-1" onClick={() => setFeed("")}>See everyone's posts</button></>
              : feed === "saved" ? <p>Nothing saved yet. Press the bookmark on a post and it waits here. Only you can see it.</p>
                : <p>No posts yet. Yours can be the first.</p>}
        </div>
      )}

      <div data-tour="feed" className="space-y-3">
        {(posts || []).map((p) => (
          <PostCard key={p.id} post={p} now={now} charLimit={charLimit} onFlash={flash}
            onDerive={(d) => { setDerived(d); setTitle((t) => t || `${d.kind === "cover" ? "Cover" : "Remix"}: ${d.title}`.slice(0, 160)); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                    isOwner={isOwner} onChanged={replacePost} onTag={searchTag} />
        ))}
        {next && <button className="re-btn re-btn-gold !w-auto px-5" disabled={olderBusy} onClick={older}>{olderBusy && <Loader2 size={14} className="animate-spin" />} Show older posts</button>}
      </div>
      </div>

      {/* Leaderboards sidebar — shows this week's competition */}
      <div className="sticky top-5 h-fit">
        <LeaderboardZ period="week" />
      </div>
    </div>
  );
}

function PostCard({ post, now, charLimit, onFlash, isOwner, onChanged, onDerive, onTag }) {
  const talk = useSay();
  const { opening, openIn } = usePostDoors(post, onFlash);
  const { user } = useAuth();
  const seenRef = useInViewTracker(`post:${post.id}`);
  // Reactions, comments and my own rating live in the shared item space, keyed
  // `post:<id>` — the same space playlists and works use.
  const [social, setSocial] = useState(null);
  const [progression, setProgression] = useState(null);
  const [shared, setShared] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showOpen, setShowOpen] = useState(false);
  const openRef = useRef(null);
  // The title is a door to the same panel as "Open it in…", because the title
  // is the thing a member's eye is on. The panel sits below the action row, which
  // on a post with comments is off the screen, so opening it brings it into view.
  function toggleOptions() {
    setShowOpen((v) => !v);
    requestAnimationFrame(() => openRef.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" }));
  }
  const [eTitle, setETitle] = useState(post.title);
  const [eDesc, setEDesc] = useState(post.description || "");
  const [eWork, setEWork] = useState({});
  const [ratingVisibility, setRatingVisibility] = useState("restricted");
  // Why, in the listener's own words — optional. The performer reads it next to the AI's reasons.
  const [ratingReason, setRatingReason] = useState("");
  const item = `post:${post.id}`;

  // What the SERVER credited, never what the player counted — it clamps each
  // heartbeat to the wall clock, so an optimistic local total would promise an
  // unlock that never arrives.
  const onHeard = (r) => setSocial((cur) => (cur ? { ...cur, ...r } : cur));

  const loadSocial = () => api(`/api/economy/social/?item=${encodeURIComponent(item)}`)
    .then(setSocial).catch(() => setSocial(null));

  const loadProgression = () => api(`/api/economy/postz/${post.id}/progression/`)
    .then(setProgression).catch(() => setProgression(null));

  // Asked when the card is nearly on screen. Every card asking at once was two requests a post before anybody scrolled.
  const cardRef = useRef(null);
  useEffect(() => {
    const ask = () => { loadSocial(); loadProgression(); };
    if (typeof IntersectionObserver === "undefined") { ask(); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); ask(); } }, { rootMargin: "600px" });
    io.observe(cardRef.current);
    return () => io.disconnect();
    /* eslint-disable-next-line */
  }, [post.id]);

  async function savePost() {
    const want = !post.saved;
    try {
      const r = await api(`/api/economy/postz/${post.id}/save/`, { method: "POST", body: { saved: want } });
      onChanged(post.id, { ...post, age_sec: (Date.now() - post.localCreated) / 1000, saved: r.saved });
      onFlash(r.saved ? "Saved. It's under Saved, and only you can see that." : "Taken out of Saved.");
    } catch (e) { onFlash(e.message || "Couldn't save that."); }
  }
  const votePoll = (choice) => api(`/api/economy/postz/${post.id}/poll/`, { method: "POST", body: { choice } })
    .then((poll) => onChanged(post.id, { ...post, age_sec: (Date.now() - post.localCreated) / 1000, poll }))
    .catch((e) => onFlash(e.message || "That vote didn't go through."));

  const ageSec = Math.max(0, Math.floor((now - post.localCreated) / 1000));
  const rateLeft = Math.max(0, (post.rate_unlock_sec ?? 30) - ageSec);
  const commentLeft = Math.max(0, (post.comment_unlock_sec ?? 60) - ageSec);
  const canRate = rateLeft === 0 && !post.mine;
  const relTime = agoText(ageSec, now);

  // Share opens the sheet: who can open it (the author's visibility always
  // wins), the +5 ⚡ stated up front, and every way out. It used to copy a link
  // and record nothing, so the share reward could never pay.
  const mountedAt = useRef(Date.now());
  function share() { setShared((v) => !v); }

  // Editing is the author's inside the tier's window, and the owner's at any
  // age on any post. Media is the reason it matters: a post whose track never
  // uploaded used to need posting again, which threw away every rating on it.
  const canEdit = post.mine || isOwner;

  // What PUBLISHING this one would cost, quoted before the button rather than
  // discovered by pressing it — the same rule the composer's own price
  // follows. A post with no skills_used (every SoundCloud import, since a
  // track carries no priced skill) is free by construction and needs no
  // request to know that; the server's own math (post_cost_cents minus what
  // was already charged) is the same shortfall `postz._edit` charges.
  const [publishCost, setPublishCost] = useState(null);
  useEffect(() => {
    if (post.visibility !== "private" || !canEdit) return;
    if (!post.skills_used?.length) { setPublishCost(0); return; }
    api(`/api/economy/postz/cost/?skills=${encodeURIComponent(post.skills_used.join(","))}`)
      .then((d) => setPublishCost(Math.max(0, (d?.cost?.amount || 0) - (post.skill_cost_cents || 0))))
      .catch(() => setPublishCost(null));
  }, [post.visibility, post.skills_used, post.skill_cost_cents, canEdit]);

  // A track that is private on SoundCloud plays here through its secret link,
  // so publishing the post shares that link. Asked up front, before the
  // request — the server refuses without the confirmation anyway (409).
  const scPrivate = (post.embeds || []).some((e) => e?.private_on_sc);

  async function publish() {
    if (busy) return;
    if (scPrivate && !window.confirm(
      "This track is private on SoundCloud. Publishing shares its secret link with everyone who can see the post. Publish anyway?")) return;
    setBusy(true);
    try {
      const next = await api("/api/economy/postz/", {
        method: "POST",
        body: { edit_id: post.id, visibility: "public", ...(scPrivate ? { share_private_track: true } : {}) },
      });
      onChanged(post.id, next);
      onFlash("Published — it's live in the feed now.");
    } catch (e) {
      onFlash(e.message || "Couldn't publish that.");
    } finally { setBusy(false); }
  }

  async function saveEdit() {
    const t = eTitle.trim();
    if (!t || busy) return;
    setBusy(true);
    try {
      // Media only rides along when it was actually touched. Sending empty
      // slots on a text edit would wipe the attachments the post already has.
      const touched = Object.keys(eWork).length > 0;
      let media = {};
      if (touched) {
        if (hasBlobs(eWork)) onFlash("Uploading…");
        const { work: hosted } = await uploadWork(eWork);
        media = { ...primaryMedia(hosted), items: mediaItems(hosted, t) };
      }
      const next = await api("/api/economy/postz/", {
        method: "POST",
        body: { edit_id: post.id, title: t, description: eDesc.trim(), ...media },
      });
      onChanged(post.id, next);
      setEditing(false); setEWork({});
      onFlash(post.mine ? "Saved." : `Saved — @${post.author} was told you edited it.`);
    } catch (e) {
      // api() throws a plain Error whose message is the server's `detail`, so
      // the window refusal arrives as that string rather than a field.
      onFlash(/edit_window_passed/.test(e.message || "")
        ? "That post is past its edit window."
        : e.message || "Couldn't save that.");
    } finally { setBusy(false); }
  }

  async function remove() {
    const who = post.mine ? "your post" : `@${post.author}'s post`;
    if (!window.confirm(`Delete ${who} "${post.title}"? This can't be undone.`)) return;
    setBusy(true);
    try {
      await api(`/api/economy/postz/${post.id}/delete/`, { method: "DELETE" });
      onChanged(post.id, null);
      onFlash(post.mine ? "Deleted." : `Deleted — @${post.author} was told.`);
    } catch (e) {
      onFlash(e.message || "Couldn't delete that.");
      setBusy(false);
    }
  }

  async function rate(score) {
    try {
      setSocial(await api("/api/economy/social/rate/",
                          { method: "POST", body: { item, action: "rate", score, visibility: ratingVisibility, reason: ratingReason.trim() || undefined } }));
      setRatingReason("");
      const bonuses = [];
      if (ratingVisibility === "public") bonuses.push("public +25%");
      if (post.contributors?.length > 1) bonuses.push(`team +${10 * (post.contributors.length - 1)}%`);
      const bonus = bonuses.length ? ` (${bonuses.join(" + ")})` : "";
      onFlash(talk(P.postz_rated(score)) + bonus);
      celebrate("energy", 0, { label: "for rating" });
    } catch (e) {
      // The server owns the window — if it says no, believe it and re-read.
      onFlash(e.message || "Couldn't rate.");
      playSound("error");
      loadSocial();
    }
  }

  async function react(value) {
    try {
      setSocial(await api("/api/economy/social/react/",
                          { method: "POST", body: { item, value } }));
      playSound("like");
    } catch (e) { onFlash(e.message || "Couldn't react."); }
  }


  // How much more of it has to be played before rating opens. Zero for a post
  // with nothing to play, which is why the server gates only audio and video —
  // a listening test on lyrics would be a wall in front of nothing.
  const listenShort = (social?.listen_required_sec && !social?.listen_finished)
    ? Math.max(0, social.listen_required_sec - (social.listened_sec || 0))
    : 0;

  const myRating = social?.my_rating || 0;
  const rating = social?.rating ?? post.rating;

  return (
    <div ref={(el) => { seenRef.current = el; cardRef.current = el; }} className="re-card">
      {/* Wraps: on a phone your own post carries six controls here, and in one row they left the name a sliver. */}
      <div className="mb-3 flex flex-wrap items-center gap-3">
        {post.anonymous ? (
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/5 text-xl" aria-hidden="true">🕶️</span>
        ) : (
          <button onClick={() => openMember(post.author)} title={`View ${post.author}'s profile`}>
            <IconImg link={false} icon={post.mine ? "personaz.png" : "personaz_producer.png"} alt=""
                     className="h-10 w-10 rounded-lg object-cover" />
          </button>
        )}
        <div className="min-w-[10rem] flex-1">
          <div className="truncate text-sm font-bold">
            {post.anonymous ? <span>Anonymous</span> : <MemberName username={post.author} />}
            <ThoroughMark mark={post.author_mark} />
            {post.mine && post.author !== user?.username && <span className="ml-2 text-[10px] font-normal text-white/55">you</span>}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/55">
            <span>{relTime}</span>
            {post.genre && <span>· {genreLabel(post.genre)}</span>}
            {post.freestyle && <span className="text-mcz-gold">· 🆓 Freestyle</span>}
            {post.not_mine && <span className="pill !px-1.5 !py-0 !text-[9px] !text-mcz-gold" title={post.not_mine_note}>Not my work — shared, not made by the poster</span>}
            {post.visibility !== "public" && (
              <span className="pill !px-1.5 !py-0 !text-[9px]">{post.visibility}</span>
            )}
            {scPrivate && (
              <span className="pill !px-1.5 !py-0 !text-[9px] !border-mcz-gold/40 !text-mcz-gold"
                    title="Private on SoundCloud — publishing shares its secret link">🔒 private on SoundCloud</span>
            )}
            {/* Every imported SoundCloud track lands here — private, shown to
                nobody, until this is pressed. The cost sits ON the control,
                before it, same as the composer's own Post button: a price
                found out by pressing it is a bill, not a price. */}
            {canEdit && post.visibility === "private" && (
              <button onClick={publish} disabled={busy}
                      title="Make this post public"
                      className="pill !px-1.5 !py-0 !text-[9px] !border-emerald-300/50 !text-emerald-300 hover:!bg-emerald-300/10">
                Publish
                {publishCost > 0
                  ? <span className="ml-1 text-mcz-ember">−{publishCost} {ENERGY}</span>
                  : <span className="ml-1 text-emerald-300/70">Free</span>}
              </button>
            )}
            {/* Progression indicators */}
            {post.battle_eligible_at && (
              <span className="pill !px-1.5 !py-0 !text-[9px] !border-mcz-gold/40 !text-mcz-gold">🎯 BattleZ ready</span>
            )}
            {post.collab_eligible_at && (
              <span className="pill !px-1.5 !py-0 !text-[9px] !border-emerald-300/40 !text-emerald-300">🤝 CollabZ ready</span>
            )}
            {canEdit && <EditWindowCountdown post={post} now={now} canEdit={canEdit} />}
          </div>
          {/* Progression bars when not yet eligible */}
          {progression && (
            <div className="mt-2 space-y-2">
              {!progression.battle.eligible && progression.battle.progress_percent < 100 && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-white/60">🎯 BattleZ</span>
                    <span className="text-white/55">{progression.battle.current} of {progression.battle.needed}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-mcz-gold/60"
                         style={{ width: `${progression.battle.progress_percent}%` }} />
                  </div>
                </div>
              )}
              {!progression.collab.eligible && progression.collab.progress_percent < 100 && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-white/60">🤝 CollabZ</span>
                    <span className="text-white/55">{progression.collab.current.toFixed(1)} of {progression.collab.needed.toFixed(1)}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-emerald-300/60"
                         style={{ width: `${progression.collab.progress_percent}%` }} />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="ml-auto flex flex-wrap items-start justify-end gap-2">
          {canEdit && !post.anonymous && (
            <button onClick={() => setEditing((v) => !v)} disabled={busy}
                    title={post.mine ? "Edit this post" : "Edit as platform owner"}
                    className="rounded-lg p-1.5 text-white/55 hover:bg-white/[0.06] hover:text-mcz-cyan">
              {editing ? <XIcon size={15} /> : <Pencil size={15} />}
            </button>
          )}
          {post.boosted && (
            <span className="rounded-full border border-mcz-ember/40 px-2 py-0.5 text-[10px] text-mcz-ember"
                  title="Paid placement: a boosted post leads the feed. It does not change ratings or royalties.">
              🚀 Boosted
            </span>
          )}
          {post.mine && !post.anonymous && post.visibility === "public" && <BoostButton post={post} onChanged={onChanged} onFlash={onFlash} />}
          {post.mine && !post.anonymous && post.visibility === "public" && <PromoteButton post={post} onFlash={onFlash} />}
          {post.mine && !post.anonymous && post.visibility === "public" && <PinButton id={post.id} />}
          {canEdit && (
            <button onClick={remove} disabled={busy}
                    title={post.mine ? "Delete this post" : "Delete as platform owner"}
                    className="rounded-lg p-1.5 text-white/55 hover:bg-white/[0.06] hover:text-mcz-pink">
              <Trash2 size={15} />
            </button>
          )}
          <button onClick={savePost} title={post.saved ? "Take out of Saved" : "Save for later"} aria-pressed={!!post.saved}
                  className={`rounded-lg p-1.5 hover:bg-white/[0.06] ${post.saved ? "text-mcz-cyan" : "text-white/55 hover:text-mcz-cyan"}`}>
            {post.saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
          </button>
          <button onClick={share} title="Share this post"
                  className="rounded-lg p-1.5 text-white/55 hover:bg-white/[0.06] hover:text-mcz-ember">
            <Share2 size={15} className={shared ? "text-mcz-cyan" : ""} />
          </button>
          <div className="text-right">
            <div className="flex items-center justify-end gap-1 whitespace-nowrap text-sm font-bold text-mcz-ember">
              <Flame size={14} /> {rating != null ? rating : "—"}<span className="text-white/50">/10</span>
            </div>
            <div className="text-[10px] text-white/50">
              {social?.rating_count ?? 0} rating{(social?.rating_count ?? 0) !== 1 ? "s" : ""}
            </div>
          </div>
        </div>
      </div>

      {editing ? (
        <div className="mt-1 space-y-2 rounded-xl border border-mcz-cyan/25 bg-mcz-cyan/[0.04] p-3">
          <p className="text-[11px] uppercase tracking-widest text-mcz-cyan/80">
            {post.mine ? "Editing your post" : `Editing @${post.author}'s post as owner`}
          </p>
          {!post.mine && (
            <p className="text-[11px] text-white/60">
              This gets recorded on the post and @{post.author} is notified. Their
              name is on it, so the edit says yours is too.
            </p>
          )}
          <input value={eTitle} onChange={(e) => setETitle(e.target.value)} maxLength={160}
                 className="w-full rounded-xl border border-white/[0.08] bg-black/40 p-3 text-sm text-white placeholder-white/30 outline-none focus:border-mcz-ember/60"
                 placeholder="Title" />
          <textarea value={eDesc} onChange={(e) => setEDesc(e.target.value)} rows={4}
                    maxLength={charLimit ?? undefined}
                    className="w-full resize-none rounded-xl border border-white/[0.08] bg-black/40 p-3 text-sm text-white placeholder-white/30 outline-none focus:border-mcz-ember/60"
                    placeholder="Say more about it…" />
          {/* `cl` lives in the composer's scope, not this card's — the card
              is handed the resolved limit, so it counts against that. */}
          <div className="text-right text-[10px] text-white/50">
            {eDesc.length.toLocaleString()} / {charLimit ? charLimit.toLocaleString() : "∞"}
          </div>
          {/* The whole point of editing an old post: attach the take that
              never uploaded. Untouched, the media already on the post stays. */}
          <MediaFields value={eWork} onChange={setEWork}
                       label="Add or replace audio, video, image or lyrics" />
          <div className="flex items-center gap-2">
            <button className="re-btn !w-auto px-4" onClick={saveEdit} disabled={busy || !eTitle.trim()}>
              {busy ? <Loader2 size={14} className="animate-spin" /> : <CheckIcon size={14} />}
              {busy ? " Saving…" : " Save"}
            </button>
            <button className="pill !text-[11px]" onClick={() => { setEditing(false); setEWork({}); }}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          <button type="button" onClick={toggleOptions} aria-expanded={showOpen}
                  title={showOpen ? "Hide the options" : "Coach it, collab on it, playlist it, battle it…"}
                  className="group block max-w-full text-left text-sm font-semibold text-white hover:text-mcz-gold">
            <span className="break-words" data-ugc="true">{post.title}</span>
            <span className={`ml-1.5 text-[10px] font-normal ${showOpen ? "text-mcz-gold" : "text-white/50 group-hover:text-mcz-gold"}`}>
              {showOpen ? "▴ options" : "▾ options"}
            </span>
          </button>
          {post.derived?.kind === "shared" && (
            <p className="text-[11px] text-white/50">Track by @{post.derived.author}, from "{post.derived.title}"</p>
          )}
          {post.derived && post.derived.kind !== "shared" && (
            <p className="text-[11px] text-white/50">
              {post.derived.kind === "cover" ? "🫴🏼 Cover" : "🔄 Remix"} of "{post.derived.title}" by @{post.derived.author}
            </p>
          )}
          {onDerive && !post.mine && !post.anonymous && post.visibility !== "private" && post.visibility !== "restricted" && (
            <p className="mt-1 flex gap-3 text-[11px]">
              <button type="button" className="text-mcz-cyan hover:underline"
                onClick={() => onDerive({ id: post.id, kind: "cover", title: post.title })}>🫴🏼 Cover this</button>
              <button type="button" className="text-mcz-cyan hover:underline"
                onClick={() => onDerive({ id: post.id, kind: "remix", title: post.title })}>🔄 Remix this</button>
            </p>
          )}
          {/* No author to answer to, and the server looks posts up through the filtered manager. */}
          {!post.anonymous && <ChallengeButton post={post} />}
          <PromoLine promo={post.promo} />
          {post.description && (
            <p className="mt-1 whitespace-pre-wrap text-sm text-white/80"><MentionText text={post.description} onHashtag={onTag} /></p>
          )}
          <SkillsCredited skills={post.skills_used} author={post.anonymous ? "" : post.author} />
          {post.poll && <div className="mt-3"><PollView poll={post.poll} onVote={votePoll} /></div>}
        </>
      )}
      {/* An edit by anyone other than the author is said on the post itself.
          A post carries its author's name; an unmarked edit by somebody else
          is the platform putting words in their mouth. */}
      {post.edited_by && (
        <p className="mt-1 text-[11px] text-white/50">
          ✏️ Edited by @{post.edited_by}
        </p>
      )}
      {/* One of each: the server resolves the primary slot and the album
          entries into `media`, so every attachment renders instead of only the
          one that happened to be primary. Falls back to the old single-slot
          fields for a post made before the slots existed. */}
      {(() => {
        const m = post.media || (post.media_url
          ? { [post.media_type || "audio"]: post.media_url } : {});
        // `_upload_dict` hands out /api/economy/media/<id>/<filename> and that
        // is what gets stored, so the id is readable off the post without a
        // second request. Anything else (an old absolute URL, a blob) yields
        // null and the panel simply doesn't render.
        const uploadIdOf = (url) =>
          Number(String(url || "").match(/\/api\/economy\/media\/(\d+)\//)?.[1]) || null;
        const uploadId = uploadIdOf(m.audio || m.video);
        return (
          <>
            {m.audio && (
              <>
                <BarPlay src={m.audio} item={item} title={post.title} author={post.author}
                         url={`/p/${post.id}`} onProgress={onHeard} />
                <KeyBadge url={m.audio} className="mt-1.5" />
              </>
            )}
            {m.video && (
              <ListenedMedia kind="video" src={m.video} item={item}
                             className="mt-3 w-full rounded-lg" onProgress={onHeard} />
            )}
            {m.image && <img src={m.image} alt="" className="mt-3 w-full rounded-lg" />}
            {m.text && (
              <p className="mt-3 whitespace-pre-wrap rounded-xl border border-white/[0.06] bg-black/20 p-3 text-[13px] leading-relaxed text-white/70">
                {m.text}
              </p>
            )}
            {/* An album holds several of a kind and the slots above draw one of each: the rest are here. */}
            {post.is_album && <MediaGallery className="mt-3" items={albumExtras(post.items, m)} />}
            {uploadId && !post.take_missing && (
              <TakeAnalysisDisplay uploadId={uploadId} mine={post.mine} />
            )}
          </>
        );
      })()}

      <PostEmbeds post={post} canEdit={canEdit} />
      <PostParts post={post} />
      <BuyBar post={post} onChanged={onChanged} onFlash={onFlash} />

      <div className="mt-3 flex items-center gap-3 border-t border-white/[0.06] pt-3 text-xs">
        <button onClick={() => react(social?.my === 1 ? 0 : 1)}
                className={`flex items-center gap-1 ${social?.my === 1 ? "text-emerald-300" : "text-white/55 hover:text-white"}`}>
          <ThumbsUp size={13} /> {social?.up ?? 0}
        </button>
        <button onClick={() => react(social?.my === -1 ? 0 : -1)}
                className={`flex items-center gap-1 ${social?.my === -1 ? "text-mcz-ember" : "text-white/55 hover:text-white"}`}>
          <ThumbsDown size={13} /> {social?.down ?? 0}
        </button>

        {/* One door out of a post used to be hardcoded here — CollabZ, and
            nothing else. Every app that can do something with this post now
            lives in the panel below, from the server's own list. */}
        <button onClick={() => setShowOpen((v) => !v)}
                className={`ml-auto flex items-center gap-1 ${showOpen ? "text-mcz-gold" : "text-white/55 hover:text-mcz-gold"}`}
                title="Coach it, collab on it, put it in a playlist, enter it in a battle">
          <Handshake size={13} /> {showOpen ? "Close" : "Open it in…"}
        </button>
        {post.collab_count > 0 && (
          <button onClick={() => goToSpot("collabz", "collabz-deals")}
                  className="text-white/50 hover:text-mcz-gold"
                  title="Deals that grew out of this post">
            {post.collab_count} collab{post.collab_count === 1 ? "" : "s"}
          </button>
        )}
      </div>

      {shared && (
        <ShareSheet onClose={() => setShared(false)}
          item={{ kind: "post", postId: post.id, title: post.title, text: post.description,
                  mine: post.mine, visibility: post.visibility,
                  seenSeconds: Math.round((Date.now() - mountedAt.current) / 1000) }} />
      )}

      {showOpen && (
        <div ref={openRef}><OpenIn post={post} busy={!!opening} onGo={openIn} /></div>
      )}
      {showOpen && (
        <SendTo from="postz" kind="post" label="Any app…"
                item={{ kind: "post", post_id: post.id, title: post.title, text: post.description || "",
                        description: post.description || "",
                        ...(post.media_url ? { url: post.media_url } : {}) }} />
      )}

      {/* What the coach said, kept on the post that was coached — as much of it
          as THIS viewer may see. `post.coach` is the server's answer for the
          person looking (none / locked / shown); the card renders it and decides
          nothing. Folded to a headline on the feed so a column of coached posts
          is not a wall of text; the score's scope stays visible when folded.
          It lives in that instrument's own progress history too, so a member
          can open the coach that gave it. */}
      <CoachReadCard coach={post.coach} compact signedIn author={post.author}
                     onOpen={(app, target) => goToSpot(app, target)} />
      {/* The author's half: who sees the read, with the result of each choice
          written under it before it is pressed. */}
      <CoachReadSetting post={post} onChanged={onChanged} onFlash={onFlash} />

      <div className="mt-3 border-t border-white/[0.06] pt-3">
        {canRate && !skipped ? (
          <div className="space-y-2">
            <div className="re-label">Rate this track</div>
            <p className="text-[11px] text-white/55">
              It curates the ChartZ. The author is told who rated their post. Private (the default) pays the standard ⚡; Public pays +25% and counts toward the public leaderboards.{" "}
              {rewardLine() && <span className="text-emerald-300">{rewardLine()}</span>}
            </p>
            <div className="flex gap-1">
              {[
                { value: "public", label: "Public", bonus: "+25%", tip: "Your rating earns +25% ⚡ and counts toward the public leaderboards" },
                { value: "restricted", label: "Private", bonus: "1x", tip: "Standard ⚡ and not on the leaderboards. This is the default." },
              ].map(({ value, label, bonus, tip }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRatingVisibility(value)}
                  title={tip}
                  className={`pill text-[11px] ${
                    ratingVisibility === value
                      ? "!border-mcz-cyan !text-mcz-cyan"
                      : "!border-white/20 !text-white/50 hover:!border-white/40"
                  } transition`}
                >
                  {label} <span className={value === "public" ? "text-emerald-300" : "text-white/55"}>{bonus}</span>
                </button>
              ))}
            </div>
            {/* The condition beside the control, not inside the refusal. */}
            {listenShort > 0 && (
              <p className="text-[11px] text-mcz-ember">
                Give it a listen first — {listenShort}s to go.
              </p>
            )}
            <input className="neon-input w-full text-xs" maxLength={200} value={ratingReason}
                   onChange={(e) => setRatingReason(e.target.value)} aria-label="Why? (optional)"
                   placeholder="Why? One line, optional — only the performer sees it." />
            <div className="flex flex-wrap items-center gap-1">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <button key={n} onClick={() => rate(n)} disabled={listenShort > 0}
                        className={`re-scale ${n <= myRating ? "re-scale-on" : ""} ${listenShort > 0 ? "opacity-40" : ""}`}
                        title={listenShort > 0 ? `Listen ${listenShort}s more first` : `Rate ${n}/10`}>
                  {n}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between text-lg">
              <span>👎</span>
              <button className="re-link text-xs" onClick={() => setSkipped(true)}>Skip</button>
              <span>🔥</span>
            </div>
          </div>
        ) : (
          <div className="re-label flex items-center gap-1.5 !text-white/55">
            <Lock size={12} />
            {skipped ? "Rating skipped"
              : post.mine ? "You can't rate your own post"
              : <span>Rating opens in <span className="text-mcz-ember">{rateLeft}s</span></span>}
          </div>
        )}
      </div>

      <PostComments item={item} post={post} social={social} setSocial={setSocial} reload={loadSocial} now={now} commentLeft={commentLeft}
                    charLimit={charLimit} user={user} isOwner={isOwner} onFlash={onFlash} onTag={onTag} />
      <div className="mt-2 flex justify-end"><ViewCount target={`post:${post.id}`} /></div>
    </div>
  );
}


// Boost: spend ⚡ for a labelled day near the top of the feed. The price is ON the
// button; pressing it opens the server's own quote (what it buys, your balance) and
// nothing is charged until the second press.
function BoostButton({ post, onChanged, onFlash }) {
  const [q, setQ] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const cost = post.boost_cost_energy;
  if (!cost) return null;
  const show = async () => {
    setOpen(true);
    try { setQ(await api(`/api/economy/postz/${post.id}/boost/`)); } catch (e) { onFlash(e.message || "Couldn't check the boost."); setOpen(false); }
  };
  const go = async () => {
    setBusy(true);
    try {
      const r = await api(`/api/economy/postz/${post.id}/boost/`, { method: "POST", body: {} });
      onChanged(post.id, { ...post, boosted: true, boosted_until: r.boosted_until });
      onFlash(`Boosted — −${cost} ${ENERGY}. It leads the feed until it ends.`);
      setOpen(false);
    } catch (e) { onFlash(e.message || "Couldn't boost that."); }
    finally { setBusy(false); }
  };
  return (
    <span className="relative">
      <button onClick={open ? () => setOpen(false) : show} aria-expanded={open}
              title={`Boost this post: −${cost} ${ENERGY} for a day near the top of the feed`}
              className="flex items-center gap-1 rounded-lg p-1.5 text-[11px] text-white/60 hover:bg-white/[0.06] hover:text-mcz-ember">
        <Rocket size={14} /> <span className="text-mcz-ember">−{cost} {ENERGY}</span>
      </button>
      {open && (
        <div role="dialog" aria-label="Boost this post"
             className="absolute right-0 z-20 mt-1 w-64 space-y-2 rounded-xl border border-white/10 bg-black/90 p-3 text-xs text-white/70">
          {!q ? <p>Checking…</p> : (
            <>
              <p>{q.what_you_get}</p>
              <p>You hold {q.energy} {ENERGY}. Not boosted means not charged.</p>
              {q.allowed ? (
                <button className="neon-btn-primary !w-auto px-3 py-1 text-xs" onClick={go} disabled={busy || q.energy < cost}>
                  Boost for −{cost} {ENERGY}
                </button>
              ) : <p className="text-mcz-ember">{q.why_not}</p>}
              {q.allowed && q.energy < cost && <p className="text-mcz-ember">You are {cost - q.energy} {ENERGY} short.</p>}
            </>
          )}
        </div>
      )}
    </span>
  );
}

// Pin to profile — X/Instagram's "pinned post": your best work first on your
// card. Only on your own public posts, because that is all a profile shows.
function PinButton({ id }) {
  const pinned = usePinned() === id;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const toggle = async () => {
    setBusy(true); setErr("");
    try { await setPinned(pinned ? null : id); }
    catch (e) { setErr(e.message || "Couldn't pin it."); }
    finally { setBusy(false); }
  };
  return (
    <button onClick={toggle} disabled={busy}
            title={err || (pinned ? "Pinned to your profile — click to unpin" : "Pin to your profile")}
            aria-pressed={pinned}
            className={`rounded-lg p-1.5 hover:bg-white/[0.06] ${err ? "text-mcz-ember" : pinned ? "text-mcz-cyan" : "text-white/55 hover:text-mcz-cyan"}`}>
      <Pin size={15} fill={pinned ? "currentColor" : "none"} />
    </button>
  );
}


// Buy a post — real money (💵), paid to everyone credited on it. The price
// is on the button before it is pressed; the confirm step shows the balance,
// the platform fee and who gets paid, all the server's quote. The publisher
// sets the price here too. A free post from somebody else renders nothing.
const usd = (c) => `$${((c || 0) / 100).toFixed(2)}`;

function BuyBar({ post, onChanged, onFlash }) {
  const price = post.price_cents || 0;
  const [quote, setQuote] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [draft, setDraft] = useState(null);   // dollars string while editing

  const loadQuote = () => api(`/api/economy/postz/${post.id}/sale/`).then(setQuote)
    .catch((e) => setErr(e.message || "Couldn't load the price."));

  if (HIDE_PURCHASES()) return null;
  if (post.mine) {
    const savePrice = async () => {
      const cents = Math.round(parseFloat(draft || "0") * 100) || 0;
      setBusy(true); setErr("");
      try {
        const next = await api("/api/economy/postz/", { method: "POST",
          body: { edit_id: post.id, price_cents: cents } });
        onChanged(post.id, next); setDraft(null);
        onFlash(cents ? `Priced at ${usd(cents)} ${MONEY}.` : "It's free again.");
      } catch (e) { setErr(e.message || "Couldn't set that price."); }
      finally { setBusy(false); }
    };
    return (
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-white/55" data-tour="post-price">
        <span>{price ? <>For sale at <b className="text-white/80">{usd(price)} {MONEY}</b></> : "Free to everyone"}</span>
        {draft === null ? (
          <button onClick={() => setDraft(price ? (price / 100).toFixed(2) : "")}
                  className="rounded-lg border border-white/15 px-2 py-1 text-white/70 hover:text-mcz-cyan">
            {price ? "Change price" : "Sell it"}
          </button>
        ) : (
          <>
            <span>$</span>
            <input value={draft} onChange={(e) => setDraft(e.target.value.replace(/[^0-9.]/g, ""))}
                   inputMode="decimal" placeholder="0 = free" autoFocus
                   className="w-20 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-white" />
            <button onClick={savePrice} disabled={busy}
                    className="rounded-lg bg-mcz-cyan/20 px-2 py-1 text-mcz-cyan">{busy ? "Saving…" : "Save"}</button>
            <button onClick={() => setDraft(null)} className="text-white/55">Cancel</button>
            <span className="text-white/50">$1–$500, or 0 for free. Buyers pay everyone credited on it.</span>
          </>
        )}
        {err && <span className="text-mcz-ember">{err}</span>}
      </div>
    );
  }

  if (!price) return null;
  if (post.bought) {
    return <p className="mt-2 text-xs text-emerald-300">✓ You bought this — the creators were paid.</p>;
  }

  const buy = async () => {
    setBusy(true); setErr("");
    try {
      const r = await api(`/api/economy/postz/${post.id}/sale/`, { method: "POST" });
      onChanged(post.id, { ...post, bought: true });
      onFlash(r.message || "Bought.");
      setQuote(null);
    } catch (e) { setErr(e.message || "The purchase didn't go through. Nothing was charged."); }
    finally { setBusy(false); }
  };

  return (
    <div className="mt-2 rounded-xl border border-white/10 bg-white/[0.03] p-2 text-xs" data-tour="post-buy">
      {!quote ? (
        <button onClick={loadQuote}
                className="rounded-lg border border-white/15 px-3 py-1.5 text-white/80 hover:border-mcz-cyan">
          Buy <span className="text-mcz-ember">−{usd(price)} {MONEY}</span>
        </button>
      ) : (
        <div className="space-y-1.5">
          <p className="text-white/70">
            <span className="text-mcz-ember">−{usd(quote.price_cents)} {MONEY}</span> from your balance of {usd(quote.balance_cents)}.
          </p>
          <p className="text-white/50">
            Goes to {quote.paid_to?.length
              ? quote.paid_to.map((x) => `@${x.username} ${usd(x.cents)}`).join(", ")
              : "the creator"} · platform fee {usd(quote.fee_cents)}. A failed purchase charges nothing.
          </p>
          {quote.split_note && <p className="text-[11px] text-white/45">{quote.split_note}</p>}
          {quote.balance_cents < quote.price_cents ? (
            <div className="text-xs"><p className="text-mcz-ember">You're {usd(quote.price_cents - quote.balance_cents)} short.</p><AddMoney need={quote.price_cents - quote.balance_cents} back="post" /></div>
          ) : (
            <div className="flex gap-2">
              <button onClick={buy} disabled={busy}
                      className="rounded-lg bg-mcz-cyan/20 px-3 py-1.5 text-mcz-cyan">{busy ? "Buying…" : `Confirm — pay ${usd(quote.price_cents)}`}</button>
              <button onClick={() => setQuote(null)} className="text-white/55">Cancel</button>
            </div>
          )}
        </div>
      )}
      {err && <p role="alert" className="mt-1 text-mcz-ember">{err}</p>}
    </div>
  );
}
