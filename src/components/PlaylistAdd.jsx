import { useEffect, useState } from "react";
import { Check, Loader2, Plus, Search } from "lucide-react";
import { api } from "../api.js";
import { asList } from "../shape.js";
import { addedLine, canHear, cantAdd, linksFrom } from "../playlists.js";

const FROM = [["", "Everyone"], ["mine=1", "Mine"], ["feed=saved", "Saved posts"], ["feed=following", "People I follow"]];

/** Add tracks: anything on Music ConnectZ, or links from anywhere, as many at a time as were pasted. Free. */
export default function PlaylistAdd({ pl, onAdded }) {
  const [mode, setMode] = useState("find");
  const [from, setFrom] = useState("");
  const [q, setQ] = useState("");
  const [posts, setPosts] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [twice, setTwice] = useState(null);         // a post that is already in here
  const has = new Set((pl.items || []).map((i) => i.post_id).filter(Boolean));
  const put = (body) => api(`/api/economy/playlistz/${pl.id}/items/`, { method: "POST", body });

  useEffect(() => {
    if (mode !== "find") return undefined;
    let live = true;
    const wait = setTimeout(() => {
      api(`/api/economy/postz/?sort=new&${from}&q=${encodeURIComponent(q.trim())}`)
        .then((d) => { if (live) { setPosts(asList(d?.posts).filter(canHear).slice(0, 40)); setMsg(""); } })
        .catch((e) => { if (live) { setPosts([]); setMsg(e.message); } });
    }, 300);
    return () => { live = false; clearTimeout(wait); };
  }, [mode, from, q]);

  async function addPost(p, again = false) {
    setBusy(p.id); setMsg(""); setTwice(null);
    try { await put({ kind: "post", post_id: p.id, ...(again ? { again } : {}) }); await onAdded(); }
    catch (e) { setMsg(e.message); if (e.data?.duplicate) setTwice(p); }
    setBusy("");
  }

  const { links, bad } = linksFrom(text);
  async function addLinks() {
    setBusy("links"); setMsg("");
    const done = { added: 0, twice: 0, refused: [] }, left = [];
    for (const l of links) {
      try { await put({ kind: "link", ...l }); done.added += 1; }        // one at a time, so they land in the order pasted
      catch (e) { if (e.data?.duplicate) done.twice += 1; else { done.refused.push(e.message); left.push(l.title ? `${l.title} | ${l.url}` : l.url); } }
    }
    setText([...left, ...bad].join("\n"));
    setMsg(addedLine(done));
    if (done.added) await onAdded();
    setBusy("");
  }

  const tab = (k, label) => <button type="button" role="tab" aria-selected={mode === k} className={`pill !py-1.5 ${mode === k ? "!border-mcz-ember !text-white" : ""}`} onClick={() => { setMode(k); setMsg(""); setTwice(null); }}>{label}</button>;
  return (
    <section className="re-card space-y-3" data-tour="playlistz-add-tracks">
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Where the track is">
        <h4 className="mr-1 font-display text-base font-bold text-white">Add tracks <span className="text-xs font-normal text-emerald-300">free</span></h4>
        {tab("find", "On Music ConnectZ")}{tab("link", "Paste links")}
      </div>
      {mode === "find" ? (
        <>
          <label className="relative block">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/50" />
            <input className="neon-input !py-2.5 !pl-9 text-sm" aria-label="Search tracks" placeholder="A song, a genre or @someone" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {FROM.map(([k, label]) => <button key={label} type="button" aria-pressed={from === k} className={`pill ${from === k ? "!border-mcz-cyan !text-white" : ""}`} onClick={() => setFrom(k)}>{label}</button>)}
          </div>
          {!posts ? <p className="flex items-center gap-2 text-sm text-white/60"><Loader2 size={14} className="animate-spin" /> Looking…</p>
            : !posts.length ? <p className="text-sm text-white/60">{q.trim() ? "No track matches that." : "No tracks here yet."}</p>
            : <ul className="max-h-72 space-y-1 overflow-y-auto">
                {posts.map((p) => {
                  const no = cantAdd(p), inIt = has.has(p.id);
                  return (
                    <li key={p.id} className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-2.5 py-1.5">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] text-white/90">{p.title || "Untitled"}</span>
                        <span className="block truncate text-[12px] text-white/60">{no || [p.author && `@${p.author}`, p.genre, p.rating != null && `${p.rating}/10`].filter(Boolean).join(" · ")}</span>
                      </span>
                      <button type="button" className="re-btn !w-auto shrink-0 px-3 py-1.5 text-xs" disabled={!!no || inIt || !!busy} aria-label={inIt ? `${p.title} is in this playlist` : `Add ${p.title}`} onClick={() => addPost(p)}>
                        {busy === p.id ? <Loader2 size={13} className="animate-spin" /> : inIt ? <><Check size={13} /> In it</> : <><Plus size={13} /> Add</>}
                      </button>
                    </li>
                  );
                })}
              </ul>}
        </>
      ) : (
        <>
          <textarea rows={4} aria-label="Links to add" value={text} onChange={(e) => setText(e.target.value)} placeholder={"https://open.spotify.com/track/…\nhttps://youtu.be/…"}
                    className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-mcz-ember/60" />
          <p className="text-[12px] text-white/60">One link a line, from Spotify, YouTube, SoundCloud, Apple Music, Bandcamp or anywhere else. Spotify, YouTube and SoundCloud links name themselves; for the rest write “Name | link”. Clicks count toward your reach.</p>
          {bad.length > 0 && <p className="text-[12px] text-mcz-gold">Not a link: {bad[0].slice(0, 60)}{bad.length > 1 ? ` and ${bad.length - 1} more` : ""}</p>}
          <button type="button" className="neon-btn-primary !w-auto px-5 py-2" onClick={addLinks} disabled={!links.length || !!busy}>
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Add {links.length > 1 ? `${links.length} links` : "it"}
          </button>
        </>
      )}
      {msg && <p role="status" className="text-[13px] text-mcz-gold">{msg} {twice && <button type="button" className="re-link" onClick={() => addPost(twice, true)}>Add it again</button>}</p>}
    </section>
  );
}
