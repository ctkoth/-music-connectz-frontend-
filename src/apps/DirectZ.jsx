// DirectZ — collaborative video works, and the composer they never had.
//
// The backend has been complete since it was written: `DirectZWorksView`
// accepts a format, a video type, a genre, a duration and contributors, seeds
// an AI craft rating, and enforces a length band per format. This screen was
// twenty-six lines of header and never called it, so `genre` and `video_type`
// had never once been filled. Same shape as BugZ's 404'ing bounty and GameZ's
// empty tab: the endpoint was finished and the screen didn't use it.
//
// The vocabulary is all SERVED — formats, genres, video types and the length
// bands come from GET /api/economy/directz/. Nothing here is a second copy, so
// the picker and the validator cannot come apart.
//
// The one piece of real design: **the length band is stated in the option, and
// checked against the file before it is sent.** The server already answers "that
// doesn't fit MovieZ, it fits ReelZ" — but only after the upload, which is the
// right answer at the wrong moment when the thing uploaded is a three-hour film.
// The same answer arrives here first.
import SelectAllBar from "../components/SelectAllBar.jsx";
import AiEnergy from "../components/AiEnergy.jsx";
import CraftRatings from "../components/CraftRatings.jsx";
import { CRAFT_WAIT_MS } from "../craftRatings.js";
import { Price } from "../components/Price.jsx";
import { PROMPTZ } from "../resources.js";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Clapperboard, Loader2 } from "lucide-react";
import { api } from "../api.js";
import { useSay } from "../voice.js";
import { P } from "../phrases.js";
import { asList } from "../shape.js";
import MediaFields from "../MediaFields.jsx";
import { hasBlobs, primaryMedia, uploadWork } from "../uploadWork.js";
import SkillZPanel from "../skillz/SkillZPanel.jsx";
import TierUpgradePrompt from "../components/TierUpgradePrompt.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { goToTab } from "../goto.js";
import { IconImg } from "../IconImg.jsx";
import { takeDirectzPreset as takePreset } from "../directzPreset.js";
import { recall, remember } from "../remember.js";
import UsualHint from "../components/UsualHint.jsx";

// ReelZ, EpisodeZ and MovieZ — DirectZ's children by length (directzPreset.js).
const FMT_ICON = { reelz: "reelz.png", episodez: "episodez.png", moviez: "moviez.png" };

const mmss = (s) =>
  s >= 3600 ? `${Math.floor(s / 3600)}h${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}`
            : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

export default function DirectZ() {
  const { user } = useAuth();
  const talk = useSay();
  const [spec, setSpec] = useState(null);
  // The craft rating is OFF by default. It sends the video to a model that
  // watches it, which costs real money — so posting must not quietly become a
  // paid action. The member asks for it, having read the price first.
  const [form, setForm] = useState({ fmt: recall("directz.fmt") || "reelz", genre: recall("directz.genre") || "",
                                     video_type: recall("directz.video_type") || "",
                                     title: "", description: "",
                                     craft_rating: false, craft_extras: [] });
  const [work, setWork] = useState({});
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [showUploadLimitPrompt, setShowUploadLimitPrompt] = useState(false);
  const [mine, setMine] = useState([]);
  const [latest, setLatest] = useState(null);
  const probe = useRef(null);

  const load = () => {
    api("/api/economy/directz/").then(setSpec).catch(() => {});
    api("/api/economy/directz/?mine=1").then((d) => setMine(asList(d?.works))).catch(() => {});
  };
  useEffect(() => { load(); }, []);
  useEffect(() => {
    const p = takePreset();
    if (p) setForm((f) => ({ ...f, fmt: p }));
    const h = (e) => { takePreset(); setForm((f) => ({ ...f, fmt: e.detail })); };
    window.addEventListener("mcz-directz-fmt", h);
    return () => window.removeEventListener("mcz-directz-fmt", h);
  }, []);

  // Read the real duration off the file the member picked, so the band check
  // below is about their actual video rather than something they typed.
  //
  // `video_url` — MediaFields has never written a plain `video`. This read the
  // wrong key, so `seconds` was always 0, the length band it makes such a point
  // of checking never once ran, and `media_url` posted empty: no video has ever
  // been attached to a DirectZ work. The craft rating's "no video attached" was
  // not a member forgetting, it was this.
  useEffect(() => {
    const src = work.video_url;
    if (!src) return setSeconds(0);
    const el = document.createElement("video");
    el.preload = "metadata";
    el.onloadedmetadata = () => {
      setSeconds(Number.isFinite(el.duration) ? el.duration : 0);
      el.removeAttribute("src");
    };
    el.onerror = () => setSeconds(0);
    el.src = src;
    probe.current = el;
    return () => { if (probe.current) probe.current.onloadedmetadata = null; };
  }, [work.video_url]);

  const formats = asList(spec?.formats);
  const chosen = formats.find((f) => f.key === form.fmt);
  // Only a complaint when we actually know the length. A video whose metadata
  // wouldn't load is not a video we get to refuse.
  const fits = !chosen || !seconds ||
    (seconds >= chosen.min_sec && seconds <= chosen.max_sec);
  const shouldBe = seconds
    ? formats.find((f) => seconds >= f.min_sec && seconds <= f.max_sec)
    : null;

  // The rater's ceiling, against the file actually picked — the same thing the
  // length band does two lines up, which this screen somehow did for duration
  // and not for size. A video over it is a perfectly good POST; it is only the
  // rating that can't happen, so this greys the tickbox and never the button.
  const craftMax = spec?.craft?.max_mb || 0;
  const videoMb = (work.video_blob?.size || 0) / 1024 / 1024;
  const tooBigToRate = !!(craftMax && videoMb > craftMax);

  // Ticked, then a video too big for the rater arrives: untick it rather than
  // posting a request that can only come back as a note saying no.
  useEffect(() => {
    if (tooBigToRate && form.craft_rating) {
      setForm((f) => ({ ...f, craft_rating: false }));
    }
  }, [tooBigToRate]);   // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(e) {
    e.preventDefault();
    if (!form.title.trim()) return setMsg("Give it a title.");
    setBusy(true); setMsg("");
    try {
      // Host the recording before the work is written. DirectZ never did this,
      // so even once the key above was right it would have stored a `blob:`
      // URL — alive only in the tab that made it, and dead for everyone else.
      // Same fix, same helper, as PostZ / CollabZ / BattleZ.
      if (hasBlobs(work)) setMsg("Uploading the video…");
      const { work: hosted } = await uploadWork(work);
      if (form.craft_rating) setMsg("Posting, and the AI is watching your video. This can take a couple of minutes…");
      const posted = await api("/api/economy/directz/", {
        method: "POST",
        ...(form.craft_rating ? { timeoutMs: CRAFT_WAIT_MS } : {}),
        body: {
          ...form,
          duration_sec: Math.round(seconds),
          ...primaryMedia(hosted),
        },
      });
      setForm({ fmt: form.fmt, genre: "", video_type: "", title: "",
                description: "", craft_rating: false, craft_extras: [] });
      setWork({}); setSeconds(0);
      setShowUploadLimitPrompt(false);
      if (form.craft_rating) { setMine((m) => [posted, ...m]); setLatest(posted?.id); }
      setMsg(form.craft_rating
        ? `${talk(P.directz_posted)} ${posted?.craft?.score != null ? "Your craft rating is below." : "It has no craft rating: the reason is below."}`
        : talk(P.directz_posted));
      load();
    } catch (err) {
      const errMsg = err.message || "Couldn't post that one.";
      setMsg(errMsg);
      // Show tier upgrade prompt if error is about upload size limit
      if (errMsg.toLowerCase().includes("upload") || errMsg.toLowerCase().includes("size") || errMsg.toLowerCase().includes("mb")) {
        setShowUploadLimitPrompt(true);
      }
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-4">
        <img src="/icons/directz.png" alt="DirectZ" className="h-16 w-16 rounded-2xl shadow-neon" />
        <div className="flex-1">
          <h2 className="font-display text-3xl font-extrabold text-mcz-cyan drop-shadow-[0_0_12px_rgba(34,230,255,0.5)]">
            DirectZ
          </h2>
          <p className="text-sm text-white/60">
            Dynamic Scene Creation · Audio-Visual Harmony · Creative Collaborations.
          </p>
          <span className="pill mt-1 inline-block">Age-gated</span>
        </div>
        <img
          src="/icons/personaz_director.webp"
          alt="Director PersonaZ"
          className="hidden h-16 w-16 rounded-full border border-mcz-cyan/40 object-cover shadow-neon sm:block"
        />
      </header>

      {/* The three lengths, as the doors they are. Picking one sets the
          format below; the band under each name is the server's. */}
      {formats.length > 0 && (
        <div className="grid grid-cols-3 gap-2" data-tour="directz-formats">
          {formats.map((f) => (
            <button key={f.key} type="button" onClick={() => setForm({ ...form, fmt: f.key })}
              className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition ${
                form.fmt === f.key ? "border-mcz-cyan bg-mcz-cyan/10 shadow-neon" : "border-white/10 bg-black/30 hover:border-white/30"}`}>
              <IconImg icon={FMT_ICON[f.key] || "directz.png"} alt="" className="h-14 w-14 rounded-xl object-cover" />
              <span className="text-sm font-bold">{f.name}</span>
              <span className="text-[10px] text-white/50">{f.length}</span>
            </button>
          ))}
        </div>
      )}

      <form onSubmit={submit} className="neon-frame space-y-3 p-4" data-tour="directz-releases">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
          <Clapperboard size={14} /> Post a video
        </p>

        <div className="grid gap-2 sm:grid-cols-3">
          <label className="text-[11px] text-white/50">
            Format
            <select data-memo="own" className="neon-input !py-2 text-xs" value={form.fmt}
                    onChange={(e) => { remember("directz.fmt", e.target.value); setForm({ ...form, fmt: e.target.value }); }}>
              {/* The band is IN the option, so the rule is readable while
                  choosing rather than after uploading a three-hour film. */}
              {formats.map((f) => (
                <option key={f.key} value={f.key}>{f.name} · {f.length}</option>
              ))}
            </select>
<UsualHint field="directz.fmt" value={form.fmt} onUse={(v) => { remember("directz.fmt", v); setForm({ ...form, fmt: v }); }} />
          </label>
          <label className="text-[11px] text-white/50">
            Genre
            <select data-memo="own" className="neon-input !py-2 text-xs" value={form.genre}
                    onChange={(e) => { remember("directz.genre", e.target.value); setForm({ ...form, genre: e.target.value }); }}>
              <option value="">— pick a genre —</option>
              {asList(spec?.genres).map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
<UsualHint field="directz.genre" value={form.genre} onUse={(v) => { remember("directz.genre", v); setForm({ ...form, genre: v }); }} />
          </label>
          <label className="text-[11px] text-white/50">
            What it's for
            <select data-memo="own" className="neon-input !py-2 text-xs" value={form.video_type}
                    onChange={(e) => { remember("directz.video_type", e.target.value); setForm({ ...form, video_type: e.target.value }); }}>
              <option value="">— optional —</option>
              {asList(spec?.video_types).map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
<UsualHint field="directz.video_type" value={form.video_type} onUse={(v) => { remember("directz.video_type", v); setForm({ ...form, video_type: v }); }} />
          </label>
        </div>

        <input className="neon-input" placeholder="Title" value={form.title}
               onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <textarea className="neon-input" rows={2} placeholder="What is it?"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })} />

        <MediaFields value={work} onChange={setWork} label="The video" />

        {seconds > 0 && (
          <p className={`text-[11px] ${fits ? "text-white/60" : "text-mcz-ember"}`}>
            {fits
              ? `${mmss(seconds)} — fits ${chosen?.name}.`
              : `${mmss(seconds)} doesn't fit ${chosen?.name} (${chosen?.length}). `
                + (shouldBe ? `It fits ${shouldBe.name}.`
                            : "It's outside every DirectZ length band.")}
          </p>
        )}

        {/* The price, on the control that spends it. This shipped free and
            silent, which is unbounded spend on the platform's Gemini key and
            the cost/gain rule broken by the app that enforces it. */}
        {spec?.craft?.configured && (
          <label className="flex items-start gap-2 text-[11px] text-white/60">
            <input type="checkbox" className="mt-0.5" checked={form.craft_rating}
                   disabled={!spec.craft.affordable || tooBigToRate}
                   onChange={(e) => setForm({ ...form, craft_rating: e.target.checked })} />
            <span>
              Get a craft rating{" "}
              {/* NOT "+1 🏷️". Nothing arrives — a rating SPENDS one of the
                  day's free PromptZ. A green plus on something that costs you
                  is the paradigm pointing the wrong way. */}
              {spec.craft.free_today
                ? <span className="text-emerald-300">
                    Free today <span className="text-white/60">
                      — uses 1 of the {spec.craft.daily_prompts_left} 🏷️ you have left
                    </span>
                  </span>
                : <span className="text-mcz-ember">−{spec.craft.cost_cents} 🏷️</span>} <AiEnergy />
              <span className="block text-white/50">
                {spec.craft.note}
                {!spec.craft.affordable && " You're out of prompts and balance for today."}
                {spec.craft.max_mb > 0 && !tooBigToRate
                  && ` The rater watches up to ${spec.craft.max_mb}MB in one go.`}
              </span>
              {/* The ceiling, on the control, against the file they picked —
                  not as a note on the finished work an hour later. */}
              {tooBigToRate && (
                <span className="mt-1 block text-mcz-ember">
                  This video is {videoMb.toFixed(0)}MB and the rater watches up to{" "}
                  {craftMax}MB in one request. {spec.craft.max_mb_why
                    || "It isn't your tier's upload limit — the post keeps the full video."}
                  {" "}Post it anyway; only the rating needs a shorter cut.
                </span>
              )}
            </span>
          </label>
        )}
        {spec?.craft?.configured && form.craft_rating && Object.keys(spec.craft.extras || {}).length > 0 && (
          // Options, not part of the rating: each sits beside the score and never moves it, at no extra price.
          <fieldset className="ml-6 space-y-1 text-[11px] text-white/60">
            <legend className="text-white/70">Add to the rating <span className="text-white/50">(optional, same price)</span></legend>
            <SelectAllBar all={Object.keys(spec.craft.extras)} picked={form.craft_extras}
                          onChange={(next) => setForm({ ...form, craft_extras: next })} />
            {Object.entries(spec.craft.extras).map(([k, label]) => (
              <label key={k} className="flex items-center gap-2">
                <input type="checkbox" checked={form.craft_extras.includes(k)}
                       onChange={(e) => setForm({ ...form, craft_extras: e.target.checked
                         ? [...form.craft_extras, k] : form.craft_extras.filter((x) => x !== k) })} />
                <span>{label}{k === "mainstream" ? " — reach, not quality" : ""}</span>
              </label>
            ))}
          </fieldset>
        )}

        {msg && (
          <p className="flex items-start gap-2 text-[11px] text-mcz-gold">
            <AlertTriangle size={13} className="mt-0.5 shrink-0" /> {msg}
          </p>
        )}

        {showUploadLimitPrompt && (
          <TierUpgradePrompt
            limit="upload_mb"
            current={0}
            userTier={user?.tier || "free"}
            onUpgrade={() => {
              setShowUploadLimitPrompt(false);
              goToTab("membershipz");
            }}
          />
        )}

        <button className="neon-btn-primary" disabled={busy || !fits}>
          {busy ? <Loader2 className="animate-spin" size={16} /> : <Clapperboard size={16} />}
          Post to DirectZ
          {/* The craft rating is what this press spends, so its price rides on the
              button as well as on the box that turns it on. */}
          {form.craft_rating && spec?.craft && (
            <span className="ml-2 text-[12px]">
              <Price amount={spec.craft.cost_cents} emoji={PROMPTZ} freeToday={!!spec.craft.free_today} />
            </span>
          )}
        </button>
      </form>

      <CraftRatings works={mine} latest={latest} />

      <SkillZPanel basePath="/api/directz" accent="#22e6ff" />
    </div>
  );
}
