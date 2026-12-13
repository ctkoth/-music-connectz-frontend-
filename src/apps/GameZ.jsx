// GameZ — the games you built in OCC, and the ones you can actually play.
//
// The backend for this has been finished for a while: ten endpoints, a build
// that runs in the sandbox, a bundle served in a sandboxed frame, assets that
// count against the storage quota a member already pays for. There was no
// screen, so it was 650 lines nobody could reach — the same shape as RoyaltieZ
// before it got one.
//
// Two things this screen has to get right, and both come from the server
// rather than being decided here:
//
//   * WHAT A BUILD COSTS. It is Energy per second of build time, so the price
//     is not a fixed number and cannot be printed as one — the endpoint says
//     the rate and what you hold, and this states both before the button. A
//     build that never starts costs nothing, and it says that too.
//   * WHETHER THERE IS ANYTHING TO PLAY. `playable` is computed from the
//     bundle, never from the status field, because a Play button offered on a
//     status with no file behind it is a button that lies.
import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Play, Hammer, Upload, AlertTriangle, ArrowRight, X } from "lucide-react";

import { api } from "../api.js";
import { asList } from "../shape.js";
import { ENERGY } from "../resources.js";
import { goToTab } from "../goto.js";
import { playSound } from "../sound.js";
import { useUploadLimit } from "../limits.js";
import MentionText from "../MentionParser.jsx";
import { inCategory, tally } from "../gamezCategories.js";
import TierUpgradePrompt from "../components/TierUpgradePrompt.jsx";
import { useAuth } from "../auth/AuthContext.jsx";

// The wire from OCC to GameZ. OCC writes the project's files; this makes the game
// out of them. Says what it will hold before anything is pressed. Making a game is
// free, and a game with no build step is free to build too.
function FromOccCard({ proj, title, setTitle, busy, err, onMake }) {
  if (!proj) return null;
  const existing = proj.existing_game;
  return (
    <div className="re-card space-y-2">
      <p className="font-display text-sm font-extrabold">Your OCC project · {proj.project}</p>
      {existing ? (
        <p className="text-[13px] text-white/70">
          Already in GameZ as <span className="font-semibold text-white">{existing.title}</span>.
          Build and play it from the list below.
        </p>
      ) : (
        <p className="text-[13px] text-white/60">{proj.detail}</p>
      )}
      {!existing && proj.can_make && (
        <div className="flex flex-wrap items-center gap-2">
          <input className="neon-input min-w-0 flex-1" value={title} maxLength={160}
            placeholder="Game title" onChange={(e) => setTitle(e.target.value)} aria-label="Game title" />
          <button className="re-btn re-btn-cyan !w-auto px-4" disabled={busy} onClick={onMake}>
            {busy && <Loader2 size={14} className="animate-spin" />} Make it a game · free
          </button>
        </div>
      )}
      {!existing && !proj.can_make && (
        <button className="re-btn !w-auto px-4" onClick={() => goToTab("occ")}>
          Build it in OCC <ArrowRight size={14} />
        </button>
      )}
      {err && <p className="text-[12px] text-mcz-ember">{err}</p>}
    </div>
  );
}

const STATUS_TONE = {
  playable: "text-emerald-300",
  building: "text-mcz-cyan",
  failed: "text-mcz-ember",
  draft: "text-white/60",
};

export default function GameZ() {
  // The member's own per-upload cap, from the server — one number, not a
  // ladder retyped in the client.
  const uploadLimit = useUploadLimit();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [playing, setPlaying] = useState(null);   // the game in the frame
  const [playLink, setPlayLink] = useState(null);  // { id, url } the frame opens, once asked for
  const [playErr, setPlayErr] = useState("");
  const [cat, setCat] = useState({ genre: "", sub: "" });   // the category being browsed
  const [quote, setQuote] = useState({});          // id -> build cost
  const [showUploadLimitPrompt, setShowUploadLimitPrompt] = useState(false);
  const pollRef = useRef(null);
  // A frame cannot send the login header, so the game's link is asked for first:
  // free, for this game only, good for two hours. The frame opens that address.
  const openGame = async (g) => {
    playSound("game_start");
    setPlaying(g);
    setPlayLink(null);
    setPlayErr("");
    try {
      const r = await api(`/api/economy/gamez/${g.id}/play-link/`, { method: "POST", body: {} });
      setPlayLink({ id: g.id, url: r.url });
    } catch (e) {
      setPlayErr(e.message || "Couldn't open the game. Try again.");
    }
  };
  // The OCC project this member would make a game from (GET states it, POST makes it).
  const [proj, setProj] = useState(null);
  const [projTitle, setProjTitle] = useState("My OCC game");
  const [projBusy, setProjBusy] = useState(false);
  const [projErr, setProjErr] = useState("");
  const loadProject = useCallback(() =>
    api("/api/economy/gamez/from-project/").then(setProj).catch(() => setProj(null)), []);
  useEffect(() => { loadProject(); }, [loadProject]);
  const makeGame = async () => {
    setProjBusy(true); setProjErr("");
    try {
      await api("/api/economy/gamez/from-project/", { method: "POST", body: { title: projTitle.trim() } });
      load();
      loadProject();
    } catch (e) {
      setProjErr(e.message || "Couldn't make the game from that project.");
      loadProject();
    } finally { setProjBusy(false); }
  };

  const load = useCallback(() =>
    api("/api/economy/gamez/")
      .then((d) => { setData(d); setErr(""); return d; })
      .catch((e) => { setErr(e.message || "Couldn't load GameZ."); }), []);

  useEffect(() => { load(); }, [load]);

  // While anything is building, poll — a build is the one thing here that
  // finishes without the member doing something, so the screen has to notice.
  useEffect(() => {
    const building = asList(data?.games).some((g) => g.status === "building");
    clearInterval(pollRef.current);
    if (building) pollRef.current = setInterval(load, 4000);
    return () => clearInterval(pollRef.current);
  }, [data, load]);

  async function getQuote(game) {
    try {
      const q = await api(`/api/economy/gamez/${game.id}/build/`);
      setQuote((prev) => ({ ...prev, [game.id]: q }));
    } catch (e) {
      setQuote((prev) => ({ ...prev, [game.id]: false }));
      setMsg(e.message || "Couldn't read the build cost.");
    }
  }

  // Every game's build price is asked for as the list loads, so the Build button carries
  // it before anything is pressed. It used to sit behind a "What does a build cost?"
  // press, a price you had to ask for.
  useEffect(() => {
    for (const g of asList(data?.games)) {
      if (quote[g.id] === undefined) getQuote(g);
    }
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  async function build(game) {
    setBusy(true); setMsg("");
    playSound("build_start");
    try {
      const r = await api(`/api/economy/gamez/${game.id}/build/`, { method: "POST", body: {} });
      const g = r.game || {};
      if (g.status === "playable") { playSound("build_done"); setMsg("Built — it's playable."); }
      else { playSound("build_fail"); setMsg(g.build_detail || "The build didn't produce a bundle."); }
      load();
    } catch (e) {
      playSound("build_fail");
      setMsg(e.message || "That build didn't run.");
    } finally {
      setBusy(false);
    }
  }

  async function attach(game, file) {
    if (!file) return;
    // Checked here rather than left to the 413. The recovery below (the tier
    // prompt) is good, but it fires AFTER the upload — which on a big asset
    // is a long wait to be told a number we already knew.
    const problem = uploadLimit.check(file);
    if (problem) {
      playSound("error");
      setMsg(problem.msg);
      // The fast, pre-flight path used to skip straight past the tier
      // comparison panel below — it only ever showed up on the SLOW path,
      // after a wasted upload came back with a 413. A tier-limited file is
      // exactly the case that panel exists for.
      if (problem.tierLimited) setShowUploadLimitPrompt(true);
      return;
    }
    setBusy(true); setMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("path", `assets/${file.name}`);
      await api(`/api/economy/gamez/${game.id}/assets/`, { method: "POST", body: fd });
      playSound((file.type || "").startsWith("audio/") ? "upload_audio"
        : (file.type || "").startsWith("video/") ? "upload_video" : "upload_image");
      setShowUploadLimitPrompt(false);
      load();
    } catch (e) {
      playSound("error");
      const errMsg = e.message || "Couldn't attach that.";
      setMsg(errMsg);
      // Show tier upgrade prompt if error is about upload size limit
      if (errMsg.toLowerCase().includes("upload") || errMsg.toLowerCase().includes("size") || errMsg.toLowerCase().includes("mb")) {
        setShowUploadLimitPrompt(true);
      }
    } finally {
      setBusy(false);
    }
  }

  if (err) {
    return <p className="re-card flex items-start gap-2 text-sm text-mcz-ember">
      <AlertTriangle size={15} className="mt-0.5 shrink-0" /> {err}
    </p>;
  }
  if (!data) {
    return <p className="flex items-center gap-2 text-sm text-white/50">
      <Loader2 className="animate-spin" size={15} /> Loading GameZ…
    </p>;
  }

  const games = asList(data.games);
  const genres = asList(data.genres);
  const counts = tally(games);
  const shown = inCategory(games, cat.genre, cat.sub);
  const openGenre = genres.find((x) => x.key === cat.genre);
  // Filing a game under a genre/subgenre is the member's call; the server validates against the taxonomy.
  async function fileUnder(game, genre, subgenre) {
    try { await api(`/api/economy/gamez/${game.id}/`, { method: "PATCH", body: { genre, subgenre } }); load(); }
    catch (e) { setMsg(e.message || "Couldn't change the category."); }
  }

  return (
    <div className="space-y-4">
      {playing && (
        <div className="re-card space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-base font-extrabold">{playing.title}</p>
            <button className="re-btn re-btn-red !w-auto px-3 !py-2"
                    onClick={() => { playSound("game_over"); setPlaying(null); }}>
              <X size={14} /> Close
            </button>
          </div>
          {/* Sandboxed, and the sandbox is the server's (see gamez_build.py's
              CSP) — this attribute is the belt to that braces. allow-scripts
              without allow-same-origin means the game runs but cannot reach
              the member's session. */}
          {playLink?.id === playing.id ? (
            <iframe
              title={playing.title}
              src={playLink.url}
              sandbox="allow-scripts allow-pointer-lock"
              className="h-[70vh] w-full rounded-lg border border-white/10 bg-black"
            />
          ) : (
            <p className="flex h-[70vh] items-center justify-center text-center text-[12px] text-white/60">
              {playErr || <><Loader2 size={14} className="mr-1.5 animate-spin" /> Opening the game…</>}
            </p>
          )}
        </div>
      )}

      <div className="re-card space-y-1">
        <p className="re-label">Storage</p>
        <p className="text-[13px] text-white/75">
          {data.storage_used_mb} / {data.storage_mb} MB used
        </p>
        <p className="text-[11px] text-white/55">
          Game assets count against the same storage your tier already gives
          you — there's no second quota to keep track of.
        </p>
      </div>

      {games.length > 0 && (
        <div className="space-y-2" data-tour="gamez-categories">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Genre">
            <button role="tab" aria-selected={!cat.genre} onClick={() => setCat({ genre: "", sub: "" })}
              className={`rounded-full border px-3 py-1 text-[12px] ${!cat.genre ? "border-violet-400 bg-violet-500/20 text-violet-200" : "border-white/10 text-white/65"}`}>All ({games.length})</button>
            {genres.map((x) => {
              const n = counts.genre[x.key] || 0;
              return (
                <button key={x.key} role="tab" aria-selected={cat.genre === x.key} onClick={() => setCat({ genre: x.key, sub: "" })}
                  className={`rounded-full border px-3 py-1 text-[12px] ${cat.genre === x.key ? "border-violet-400 bg-violet-500/20 text-violet-200" : n ? "border-white/20 text-white/80" : "border-white/5 text-white/35"}`}>
                  {x.emoji} {x.name} ({n})
                </button>
              );
            })}
            {counts.none > 0 && (
              <button role="tab" aria-selected={cat.genre === "none"} onClick={() => setCat({ genre: "none", sub: "" })}
                className={`rounded-full border px-3 py-1 text-[12px] ${cat.genre === "none" ? "border-violet-400 bg-violet-500/20 text-violet-200" : "border-white/20 text-white/80"}`}>Uncategorised ({counts.none})</button>
            )}
          </div>
          {openGenre && (
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Subgenre">
              <button role="tab" aria-selected={!cat.sub} onClick={() => setCat({ genre: cat.genre, sub: "" })}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] ${!cat.sub ? "border-fuchsia-400 text-fuchsia-200" : "border-white/10 text-white/60"}`}>All {openGenre.name}</button>
              {openGenre.subgenres.map((name) => (
                <button key={name} role="tab" aria-selected={cat.sub === name} onClick={() => setCat({ genre: cat.genre, sub: name })}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] ${cat.sub === name ? "border-fuchsia-400 text-fuchsia-200" : counts.sub[name] ? "border-white/20 text-white/80" : "border-white/5 text-white/35"}`}>
                  {name} ({counts.sub[name] || 0})
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <FromOccCard proj={proj} title={projTitle} setTitle={setProjTitle} busy={projBusy}
        err={projErr} onMake={makeGame} />

      {games.length === 0 ? (
        <div className="re-card space-y-2">
          <p className="font-display text-base font-extrabold">No games yet</p>
          <p className="text-[13px] text-white/60">
            A game is an OCC project that builds to web. Build it in OCC, then make it
            a game above and it shows up here to build and play.
          </p>
          <button className="re-btn re-btn-cyan !w-auto px-4" onClick={() => goToTab("occ")}>
            Open OCC <ArrowRight size={14} />
          </button>
        </div>
      ) : (
        <ul className="space-y-2">
          {shown.length === 0 && <li className="text-sm text-white/60">No games in this category yet.</li>}
          {shown.map((g) => {
            const q = quote[g.id];
            return (
              <li key={g.id} className="re-card space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-display text-sm font-extrabold">{g.title}</span>
                  <span className={`text-[11px] ${STATUS_TONE[g.status] || "text-white/60"}`}>
                    {g.status}{g.plays ? ` · ${g.plays} plays` : ""}
                  </span>
                </div>
                {g.description && (
                  <p className="text-[12px] text-white/55"><MentionText text={g.description} /></p>
                )}
                <p className="text-[11px] text-white/50">
                  {g.files} file{g.files === 1 ? "" : "s"}
                  {g.bundle_mb ? ` · ${g.bundle_mb} MB built` : ""}
                  {g.genre ? ` · ${genres.find((x) => x.key === g.genre)?.name || g.genre}` : ""}{g.subgenre ? ` / ${g.subgenre}` : ""}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/60">
                  <label className="flex items-center gap-1">Genre
                    <select data-nomemo="true" value={g.genre || ""} onChange={(e) => fileUnder(g, e.target.value, "")} className="neon-input !w-auto !py-1 text-[11px]">
                      <option value="">Uncategorised</option>
                      {genres.map((x) => <option key={x.key} value={x.key}>{x.emoji} {x.name}</option>)}
                    </select>
                  </label>
                  {g.genre && (
                    <label className="flex items-center gap-1">Subgenre
                      <select data-nomemo="true" value={g.subgenre || ""} onChange={(e) => fileUnder(g, g.genre, e.target.value)} className="neon-input !w-auto !py-1 text-[11px]">
                        <option value="">Any</option>
                        {(genres.find((x) => x.key === g.genre)?.subgenres || []).map((n) => <option key={n}>{n}</option>)}
                      </select>
                    </label>
                  )}
                </div>
                {g.build_detail && g.status === "failed" && (
                  <p className="break-words rounded bg-black/40 px-2 py-1 font-mono text-[10px] text-mcz-ember">
                    {g.build_detail}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {/* Playable is computed from the bundle, so this button is
                      never offered with nothing behind it. */}
                  {g.playable && (
                    <button className="neon-btn-primary !w-auto px-4"
                            onClick={() => openGame(g)}>
                      <Play size={15} /> Play
                    </button>
                  )}
                  {q ? (
                    <button className="re-btn re-btn-cyan !w-auto px-4"
                            disabled={busy || !q.allowed || g.status === "building"}
                            onClick={() => build(g)} title={q.billing_note || ""}>
                      <Hammer size={15} /> Build ·{" "}
                      {/* No cost from the server means no build command: packaging is free. */}
                      {q.cost?.per_second > 0
                        ? <span className="text-mcz-ember">−{q.cost.per_second} {ENERGY}/sec</span>
                        : <span className="text-emerald-300">Free</span>}
                    </button>
                  ) : q === false ? (
                    <button className="re-btn !w-auto px-4" onClick={() => getQuote(g)}>
                      <Hammer size={15} /> Build — couldn't read the price, try again
                    </button>
                  ) : (
                    <button className="re-btn !w-auto px-4" disabled>
                      <Loader2 size={15} className="animate-spin" /> Reading the build price…
                    </button>
                  )}
                  {q?.cost?.per_second > 0 && q.billing_note && (
                    <span className="basis-full text-[11px] text-white/55">{q.billing_note}</span>
                  )}
                  <label className="re-btn re-btn-emerald !w-auto cursor-pointer px-4">
                    <Upload size={15} /> Add asset
                    {/* `accept` was missing entirely, so the picker offered
                        every file on the device for a game asset. It is a
                        filter and not a guarantee — a member can still pick
                        anything — which is why `attach` checks the size too. */}
                    <input type="file" className="hidden" disabled={busy}
                           accept="image/*,audio/*,video/*,.json,.txt,.glb,.gltf"
                           onChange={(e) => {
                             const f = e.target.files?.[0];
                             e.target.value = "";
                             attach(g, f);
                           }} />
                  </label>
                </div>

                {q && (
                  // The rate, the balance and the two caveats, before the
                  // button is pressed — the price here is per second, so a
                  // single number would have been a guess.
                  <p className="text-[11px] leading-relaxed text-white/60">
                    {q.cost?.per_second} {ENERGY} per second of build time. You have{" "}
                    <b className="text-white/70">{q.energy} {ENERGY}</b>. {q.billing_note}
                    {!q.allowed && q.reason ? ` — ${q.reason}` : ""}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {msg && <p className="re-card text-[13px] text-white/80">{msg}</p>}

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
    </div>
  );
}
