import { useEffect, useState } from "react";
import { api } from "../api.js";
import { shareLink } from "../shareText.js";
import { canIncludeTrack, readPostBody, readPostUrl, readPreviewUrl, sourceLine } from "../readPost.js";
import { uploadWork } from "../uploadWork.js";

// "Post this read": the coach's read of somebody else's track as a post. The server built the text from a token minted
// when the read was made, and shows it here first — what the post will say is what it says. Free; one of the day's
// submissions, with the real numbers. It says in the post that it is an AI read of somebody else's work and not the
// member's own performance. The track itself rides with it only when ticked, and an attached file only with their OK.
export default function PostRead({ appKey, token, file = null, onClose }) {
  const [include, setInclude] = useState(false);
  const [permission, setPermission] = useState(false);
  const [info, setInfo] = useState(null);
  const [err, setErr] = useState("");
  const [vis, setVis] = useState("public");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [msg, setMsg] = useState("");

  useEffect(() => { api(readPreviewUrl(appKey, token)).then(setInfo).catch((e) => setErr(e.message || "Couldn't load that.")); }, [appKey, token]);

  async function post() {
    setBusy(true); setErr("");
    try {
      let mediaUrl = "";
      if (include && info.track?.kind === "file") {
        const slot = file.type?.startsWith("video/") ? "video" : "audio";
        const { work } = await uploadWork({ [`${slot}_blob`]: file });
        mediaUrl = work[`${slot}_url`];
      }
      setDone(await api(readPostUrl(appKey), { method: "POST", body: readPostBody(token, vis, { include, mediaUrl, permission }) }));
    }
    catch (e) { setErr(e.message || "Couldn't post it."); }
    finally { setBusy(false); }
  }
  async function share() {
    const how = await shareLink({ text: info?.title || "The coach's read", url: done.link });
    setMsg(how === "shared" ? "Shared." : how === "copied" ? "Link copied — paste it anywhere." : "");
  }

  if (err && !info) return <p className="basis-full text-[11px] text-mcz-ember">{err}</p>;
  if (!info) return null;
  if (done) {
    return (
      <div className="basis-full space-y-1.5 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.04] p-2.5">
        <p className="text-[12px] font-semibold text-emerald-300">Posted.</p>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <a href={done.url} target="_blank" rel="noreferrer" className="text-mcz-cyan underline">Open the post</a>
          <button type="button" onClick={share} className="rounded-md bg-mcz-cyan/10 px-2 py-1 text-mcz-cyan hover:bg-mcz-cyan/20">Share the link</button>
          {msg && <span className="text-emerald-300">{msg}</span>}
          <button type="button" onClick={onClose} className="text-white/60 underline">Close</button>
        </div>
      </div>
    );
  }
  const s = info.submissions || {};
  return (
    <div className="basis-full space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
      <p className="text-[11px] text-white/55">A read of {sourceLine(info.source)} — this is exactly what the post will say:</p>
      <p className="text-[12px] font-semibold text-white/85">{info.title}</p>
      <p className="whitespace-pre-wrap rounded-lg bg-black/30 p-2 text-[12px] leading-relaxed text-white/75">{info.description}</p>
      <label className="flex items-center gap-2 text-[12px] text-white/60">
        Who sees it
        <select data-nomemo="true" aria-label="Who sees this post" value={vis} onChange={(e) => setVis(e.target.value)} className="neon-input !w-auto !py-1 text-[11px]">
          <option value="public">Anyone with the link</option>
          <option value="restricted">Members only</option>
        </select>
      </label>
      {vis === "restricted" && info.join_reward_spinaz > 0 && (
        <p className="text-[11px] text-white/55"><span className="font-semibold text-emerald-300">+{info.join_reward_spinaz} 🍥</span> to you for each member who joins it.</p>
      )}
      {info.track && (
        <div className="space-y-1" data-read-track>
          {canIncludeTrack(info.track, file) && (
            <label className="flex items-start gap-2 text-[12px] text-white/80">
              <input type="checkbox" className="mt-0.5" checked={include} onChange={(e) => setInclude(e.target.checked)} />
              Include the track
            </label>
          )}
          <p className="text-[11px] leading-relaxed text-white/55">{info.track.note}</p>
          {include && info.track.needs_permission && (
            <label className="flex items-start gap-2 text-[12px] text-white/80">
              <input type="checkbox" className="mt-0.5" checked={permission} onChange={(e) => setPermission(e.target.checked)} />
              {info.track.permission_label}
            </label>
          )}
        </div>
      )}
      <p className="text-[11px] text-white/55">
        Free · one of today's submissions ({s.used ?? 0} of {s.cap ?? "—"} used). {info.note}
      </p>
      {err && <p role="alert" className="text-[11px] text-mcz-ember">{err}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="neon-btn !w-auto px-4 text-xs" disabled={busy || (include && info.track?.needs_permission && !permission)} onClick={post}>{busy ? "Posting…" : "Post it"}</button>
        <button type="button" className="text-[11px] text-white/60 underline" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
