import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { ENERGY } from "../resources.js";
import { shareLink } from "../shareText.js";

// "Post it": one of the member's takes as a PostZ post that plays, with its score and the
// coach's feedback. Everything it says comes from the server (`/api/<key>/take/<id>/post/`) —
// whether there is a recording to play, what the day's submissions are, and the note. The member
// ticks what goes in; nothing is included they did not choose, and the server builds the post from
// what it stored, so no number here can be one the coach did not give.
export default function PostTake({ appKey, take, onClose }) {
  const url = `/api/${appKey}/take/${take.id}/post/`;
  const [info, setInfo] = useState(null);
  const [err, setErr] = useState("");
  const [score, setScore] = useState(true);
  const [feedback, setFeedback] = useState(true);
  const [recording, setRecording] = useState(true);
  const [vis, setVis] = useState("public");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [msg, setMsg] = useState("");
  const [subs, setSubs] = useState(null);          // today's posts left, and what more costs (same numbers the composer uses)
  const [buyBusy, setBuyBusy] = useState(false);
  const box = useRef(null);

  useEffect(() => { api(url).then(setInfo).catch((e) => setErr(e.message || "Couldn't load that.")); }, [url]);
  useEffect(() => { let on = true; api("/api/economy/submissions/").then((d) => on && setSubs(d)).catch(() => {}); return () => { on = false; }; }, [url]);
  // The panel opens at the bottom of a long list, under the floating dock; bring it to the middle so the button is reachable.
  useEffect(() => { if (info) box.current?.scrollIntoView?.({ block: "center", behavior: "smooth" }); }, [!!info]);
  async function buyMore() {
    setBuyBusy(true); setErr("");
    try { setSubs(await api("/api/economy/submissions/", { method: "POST", body: {} })); }
    catch (e) { setErr(e.message || "Couldn't add more. Nothing was charged."); }
    finally { setBuyBusy(false); }
  }

  const kept = !!info?.file?.kept;
  // A score (or the coach's read, which carries numbers) goes up only with the recording that earned it; the server
  // enforces the same rule, so this only says so before the button is pressed.
  const needsRecording = score || feedback;
  const blocked = needsRecording && !kept;
  async function post() {
    setBusy(true); setErr("");
    try { setDone(await api(url, { method: "POST", body: { score, feedback, recording: (recording || needsRecording) && kept, visibility: vis } })); }
    catch (e) { setErr(e.message || "Couldn't post it."); }
    finally { setBusy(false); }
  }
  async function share() {
    const how = await shareLink({ text: `${info?.title || "My take"} — listen`, url: done.link });
    setMsg(how === "shared" ? "Shared." : how === "copied" ? "Link copied — paste it anywhere." : "");
  }

  if (err && !info) return <p className="basis-full text-[11px] text-mcz-ember">{err}</p>;
  if (!info) return null;
  if (done) {
    return (
      <div className="basis-full space-y-1.5 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.04] p-2.5">
        <p className="text-[12px] font-semibold text-emerald-300">Posted.{done.playable ? " Anyone with the link can play it." : ""}</p>
        <p className="text-[11px] text-white/60">
          In it: {[done.included.score && "the score", done.included.feedback && "the feedback", done.included.card && "the coach's read card", done.included.recording && "the recording"].filter(Boolean).join(", ") || "the title"}.
        </p>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <a href={done.url} target="_blank" rel="noreferrer" className="text-mcz-cyan underline">Open the post</a>
          <button type="button" onClick={share} className="rounded-md bg-mcz-cyan/10 px-2 py-1 text-mcz-cyan hover:bg-mcz-cyan/20">Share the link</button>
          {msg && <span className="text-emerald-300">{msg}</span>}
          <button type="button" onClick={onClose} className="text-white/60 underline">Close</button>
        </div>
      </div>
    );
  }
  const s = subs ? { used: subs.used, cap: subs.cap } : (info.submissions || {});
  const slotsOut = s.cap != null && s.used >= s.cap;
  const buy = subs?.buy;
  return (
    <div ref={box} className="basis-full scroll-mb-40 space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5 pb-24 sm:pb-2.5">
      <p className="text-[11px] font-semibold text-white/80">{info.title}</p>
      {info.not_mine && info.not_mine_note && <p className="text-[11px] text-mcz-gold">{info.not_mine_note}</p>}
      <label className="flex items-center gap-2 text-[12px] text-white/75"><input type="checkbox" checked={score} onChange={(e) => setScore(e.target.checked)} /> The score</label>
      <label className="flex items-center gap-2 text-[12px] text-white/75"><input type="checkbox" checked={feedback} onChange={(e) => setFeedback(e.target.checked)} /> The coach's feedback</label>
      <label className={`flex items-center gap-2 text-[12px] ${kept ? "text-white/75" : "text-white/30"}`}>
        <input type="checkbox" checked={(recording || needsRecording) && kept} disabled={!kept || needsRecording} onChange={(e) => setRecording(e.target.checked)} />
        The recording — {kept ? (needsRecording ? "always goes with the score, so it plays on the post" : "so it plays on the post") : "not kept, so there is nothing to play"}
      </label>
      {!kept && info.file?.why && <p className="text-[11px] text-white/55">{info.file.why}</p>}
      {!kept && <p className="text-[11px] text-mcz-gold" data-post-keep-hint>To let people HEAR what was scored, tick “Keep this take” before you send the next one to the coach (free, counts toward your storage). A score is posted only with the recording that earned it, so this take can't post its score or read — untick both to post just the title.</p>}
      <label className="flex items-center gap-2 text-[12px] text-white/60">
        Who sees it
        <select data-nomemo="true" aria-label="Who sees this post" value={vis} onChange={(e) => setVis(e.target.value)} className="neon-input !w-auto !py-1 text-[11px]">
          <option value="public">Anyone with the link</option>
          <option value="restricted">Members only</option>
        </select>
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={post} disabled={busy || slotsOut || blocked} className="re-btn !w-auto px-3 text-[12px]">{busy ? "Posting…" : "Post it"}</button>
        {slotsOut
          ? <span className="text-[11px] text-mcz-ember">Today's {s.cap} posts are used — nothing was posted or charged. They renew tomorrow{buy?.packs_left > 0 ? ", or add more for today:" : "."}</span>
          : <span className="text-[11px] text-emerald-300">Free <span className="text-white/60">— counts as 1 of today's {s.cap} submissions ({s.used} used)</span></span>}
        {slotsOut && buy?.packs_left > 0 && (
          <button type="button" onClick={buyMore} disabled={buyBusy || buy.energy < buy.cost_energy} className="re-btn !w-auto px-3 text-[12px]">
            +{buy.pack} posts today <span className="text-mcz-ember">−{buy.cost_energy} {ENERGY}</span>
            <span className="ml-1 text-white/60">(you hold {buy.energy})</span>
          </button>
        )}
        <button type="button" onClick={onClose} className="text-[11px] text-white/60 underline">Cancel</button>
      </div>
      {err && <p role="alert" className="text-[11px] text-mcz-ember">{err}</p>}
    </div>
  );
}
