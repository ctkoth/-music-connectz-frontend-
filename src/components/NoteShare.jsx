// SentenceZ: share the open note as a link or post it to PostZ. Free. Every number, limit and refusal is the server's (notes_share.py).
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { goToSpot } from "../goto.js";
import CopyButton from "./CopyButton.jsx";
import { countLine, shareUrl } from "../noteShare.js";

const B = "h-8 rounded px-3 text-xs text-white/85 bg-white/5 hover:bg-white/10 disabled:opacity-40";

export default function NoteShare({ wid, text = "" }) {
  const [st, setSt] = useState(null);
  const [err, setErr] = useState("");
  const [said, setSaid] = useState("");
  const [vis, setVis] = useState("public");
  const [busy, setBusy] = useState(false);
  const base = `/api/economy/works/sentencez/${wid}/`;

  const load = () => { setErr(""); api(`${base}share/`).then(setSt).catch((e) => setErr(e.message || "Sharing didn't load.")); };
  const act = async (fn, ok) => {
    setBusy(true); setSaid(""); setErr("");
    try { const r = await fn(); if (r) setSt(r); if (ok) setSaid(ok); }
    catch (e) { setErr(e.message || "That didn't go through. Nothing was changed."); }
    finally { setBusy(false); }
  };
  // The server reads the autosaved copy, so re-ask a moment after the words stop changing (only once it has been opened).
  useEffect(() => {
    if (!st) return undefined;
    const t = setTimeout(() => api(`${base}share/`).then(setSt).catch(() => {}), 2500);
    return () => clearTimeout(t);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  const link = st?.link;
  const url = shareUrl(window.location.origin, link);

  return (
    <details className="rounded-lg border border-white/10 p-2" data-tour="sentencez-share" onToggle={(e) => { if (e.currentTarget.open) load(); }}>
      <summary className="cursor-pointer text-sm text-white/85">📤 Share this note — as a link or a post · free</summary>
      <div className="mt-2 space-y-3">
        {err && <p role="alert" className="text-xs text-mcz-ember">{err}</p>}
        {!st && !err && <p className="text-xs text-white/55">Loading…</p>}
        {st && (
          <>
            <div className="space-y-1.5">
              <p className="re-label">As a link</p>
              <p className="text-xs text-white/60">{st.note}</p>
              {link ? (
                <>
                  <div className="relative break-all rounded bg-black/30 p-2 pr-10 text-xs text-cyan-200">{url}<span className="absolute right-1 top-1"><CopyButton text={url} /></span></div>
                  <p className="text-xs text-white/55">Opened {link.views} {link.views === 1 ? "time" : "times"}.{st.stale ? " You have changed the note since; the link still shows the older words." : ""}</p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={B} disabled={busy || !st.stale} onClick={() => act(() => api(`${base}share/`, { method: "POST" }), "Updated. The link now shows these words.")}>Update the link{st.stale ? "" : " (up to date)"}</button>
                    <button type="button" className={B} disabled={busy} onClick={() => act(async () => { await api(`${base}share/`, { method: "DELETE" }); return api(`${base}share/`); }, "Link taken down. Nobody can open it now.")}>Take it down</button>
                  </div>
                </>
              ) : (
                <button type="button" className={B} disabled={busy || !st.has_words || st.left === 0} onClick={() => act(() => api(`${base}share/`, { method: "POST" }), "Link made. Copy it and send it anywhere.")}>🔗 Make a link · free</button>
              )}
              <p className="text-[11px] text-white/50">{countLine(st)}{st.left === 0 && !link ? ". Take one down to share this one; every one you have stays up." : ""}</p>
            </div>
            <div className="space-y-1.5">
              <p className="re-label">As a PostZ post</p>
              <div className="flex flex-wrap items-center gap-2">
                <select aria-label="Who can see the post" data-nomemo="true" className="neon-input !w-auto !py-1 text-sm" value={vis} onChange={(e) => setVis(e.target.value)}>
                  <option value="public">Everyone</option><option value="restricted">Members</option><option value="private">Only me</option>
                </select>
                <button type="button" className={B} disabled={busy || !st.post.ok}
                        onClick={() => act(async () => { const r = await api(`${base}post/`, { method: "POST", body: { visibility: vis } }); setSaid(`Posted (${r.visibility === "public" ? "everyone" : r.visibility === "private" ? "only you" : "members"}).`); return null; })}>📝 Post the words · free</button>
                <button type="button" className="re-link text-xs" onClick={() => goToSpot("postz")}>Open PostZ →</button>
              </div>
              <p className="text-[11px] text-white/50">{st.post.ok ? `The title and the words, ${st.post.chars.toLocaleString()} of ${st.post.max.toLocaleString()} characters a post holds. Not one of your day's media submissions.` : st.post.why}</p>
            </div>
            <p className="text-[11px] text-white/50">To have it coached, use the writing coach below: it reads this note's words. Fixing what it finds is Sentence ConnectZ, priced on its own button.</p>
          </>
        )}
        {said && <p role="status" className="text-xs text-emerald-300">{said}</p>}
      </div>
    </details>
  );
}
