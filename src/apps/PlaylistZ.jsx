// PlaylistZ — one running order across Music ConnectZ and every distributor, that plays.
//
// A member's catalogue is scattered. Some of it is a post here; the rest is on
// Spotify, YouTube, SoundCloud, Bandcamp. Every other way to share "the set"
// makes you pick one platform and abandon the rest. This mixes them.
//
// Nothing in a list is a dead end: tapping a track plays from there in the bar at the bottom (nowPlaying.js), and every
// track opens where it lives. Who may do what, and every refusal, are the server's (playlistz.py, playlistplay.py).
import LoadGate from "../components/LoadGate.jsx";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft, Bookmark, BookmarkCheck, Check, Copy, CopyPlus, Eye, EyeOff, ImagePlus, Loader2,
  LogOut, Plus, Search, Trash2, UserPlus, Users, X,
} from "lucide-react";
import { api } from "../api.js";
import { asList } from "../shape.js";
import { openMember } from "../goto.js";
import { useCharLimit } from "../limits.js";
import CharLimit from "../CharLimit.jsx";
import { playlistEditPayload, titleKeptNote } from "../editing.js";
import { onHandoff } from "../handoff.js";
import { uploadBlob } from "../uploadWork.js";
import { IconImg } from "../IconImg.jsx";
import SocialBar from "../components/SocialBar.jsx";
import PlaylistAdd from "../components/PlaylistAdd.jsx";
import PlaylistCover from "../components/PlaylistCover.jsx";
import PlaylistTracks, { PlayAll } from "../components/PlaylistTracks.jsx";
import { SORTS, TABS, VISIBILITIES, keptLine, openFrom, tracksLine } from "../playlists.js";

const BASE = "/api/economy/playlistz/";
const fileId = (url) => Number((String(url).match(/\/media\/(\d+)\//) || [])[1]);

function Collaborators({ pl, onChanged }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const path = `/api/economy/playlistz/${pl.id}/collaborators/`;
  const mates = asList(pl.collaborators);

  async function invite() {
    if (!name.trim()) return;
    setBusy(true); setMsg("");
    try {
      await api(path, { method: "POST", body: { username: name.trim() } });
      setName("");
      onChanged();
    } catch (e) { setMsg(e.message || "Couldn't add them."); }
    finally { setBusy(false); }
  }

  async function remove(username) {
    try {
      await api(`${path}${username ? `?username=${encodeURIComponent(username)}` : ""}`, { method: "DELETE" });
      setMsg("");
    } catch (e) { setMsg(e.message || "Couldn't remove them."); }
    onChanged();
  }

  // A collaborator sees who else is on it and a way off. Being stuck on
  // somebody else's list with no exit is not a feature.
  if (!pl.mine) {
    if (!pl.can_add) return null;
    return (
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/60">
        <Users size={12} /> You're a collaborator here — add tracks, and{" "}
        <button className="hover:underline" onClick={() => openMember(pl.owner)}>@{pl.owner}</button> sets the order.
        <button className="pill !text-mcz-ember" onClick={() => remove("")}>
          <LogOut size={11} className="inline" /> Leave
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-white/60">
        <Users size={12} /> Collaborators
      </p>
      {mates.length === 0 ? (
        <p className="text-[11px] text-white/50">
          Just you. Invite someone and they can add tracks — you still set the running order.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {mates.map((u) => (
            <li key={u} className="pill flex items-center gap-1">
              <button className="hover:underline" onClick={() => openMember(u)}>@{u}</button>
              <button onClick={() => remove(u)} className="text-white/30 hover:text-mcz-ember" title="Remove collaborator">
                <X size={10} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input className="neon-input !w-auto flex-1 !py-1.5 text-[11px]" placeholder="Username to invite"
               value={name} onChange={(e) => setName(e.target.value)}
               onKeyDown={(e) => e.key === "Enter" && invite()} />
        <button className="re-btn !w-auto px-3 text-xs" onClick={invite} disabled={busy || !name.trim()}>
          {busy ? <Loader2 className="animate-spin" size={13} /> : <UserPlus size={13} />} Invite
        </button>
      </div>
      {msg && <p className="text-[11px] text-mcz-ember">{msg}</p>}
    </div>
  );
}

function Detail({ id, onBack, onOpen }) {
  const [pl, setPl] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState("");
  const [copied, setCopied] = useState(false);
  // The description cap is the server's (tier char limit via useCharLimit). The title has no limit the
  // server serves, so none is typed here: what the server kept is reported.
  const cl = useCharLimit();
  const [draft, setDraft] = useState(null);          // {title, description} while it is being edited
  const cover = useRef(null);
  const load = useCallback(() => api(`${BASE}${id}/`).then((d) => { setPl(d); setLoadErr(""); })
    .catch((e) => setLoadErr(e.message || "That playlist didn't load.")), [id]);
  useEffect(() => { load(); }, [load]);
  // Land on the playlist, not on the account strip above it: on a phone Play was a screen further down.
  const top = useRef(null), ready = !!pl;
  useEffect(() => { if (ready) top.current?.scrollIntoView({ block: "start" }); }, [ready]);

  if (!pl) return (
    <div className="space-y-3">
      <button className="re-btn !w-auto px-3 text-xs" onClick={onBack}><ArrowLeft size={13} /> All playlists</button>
      <LoadGate error={loadErr} what="the playlist" onRetry={() => { setLoadErr(""); load(); }} />
    </div>
  );

  // A refused write says why, in the server's own sentence, and what is on screen goes back to what the server holds.
  async function act(name, fn) {
    setBusy(name); setMsg("");
    try { return (await fn()) ?? true; } catch (e) { setMsg(e.message || "That didn't go through."); return false; }
    finally { setBusy(""); }
  }
  const patch = (body, name = "save") => act(name, async () => { const d = await api(`${BASE}${id}/`, { method: "PATCH", body }); setPl(d); return d; });

  async function saveMeta() {
    const r = playlistEditPayload(draft, { title: pl.title, description: pl.description || "" });
    if (r.error) return setMsg(r.error);
    if (!Object.keys(r.body).length) return setDraft(null);
    const saved = await patch(r.body);
    // The server answers 200 with what it kept — a title it cut is reported from that, not from what was typed.
    if (saved) { setMsg(titleKeptNote(draft.title, saved.title) || ""); setDraft(null); }
    return undefined;
  }
  async function move(next) {
    setPl({ ...pl, items: next.map((it, i) => ({ ...it, position: i + 1 })) });
    if (!await act("order", async () => setPl(await api(`${BASE}${id}/reorder/`, { method: "POST", body: { order: next.map((i) => i.id) } })))) load();
  }
  const takeOut = async (it) => { await act("out", () => api(`${BASE}${id}/items/${it.id}/`, { method: "DELETE" })); load(); };
  const name = async (it, d) => { const ok = await act("name", () => api(`${BASE}${id}/items/${it.id}/`, { method: "PATCH", body: d })); if (ok) await load(); return ok; };
  const keep = () => act("keep", async () => { const r = await api(`${BASE}${id}/save/`, { method: "POST", body: { saved: !pl.saved } }); setPl({ ...pl, saved: r.saved, kept: r.kept }); });
  const copy = () => act("copy", async () => {
    const r = await api(`${BASE}${id}/copy/`, { method: "POST" });
    onOpen(r.id, `Your own copy, only you can see it. ${r.left_out ? `${r.left_out} left out: their authors keep them out of other people's playlists, or they're gone.` : ""}`.trim());
  });
  const pickCover = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) act("cover", async () => { const up = await uploadBlob(f, "image"); setPl(await api(`${BASE}${id}/`, { method: "PATCH", body: { cover_upload_id: fileId(up.url) } })); });
  };
  const remove = async () => {
    if (!window.confirm(`Delete “${pl.title}”? The tracks themselves stay where they are. Its link, ratings and comments stop working, and this can't be undone.`)) return;
    if (await act("delete", () => api(`${BASE}${id}/`, { method: "DELETE" }))) onBack(`“${pl.title}” is deleted.`);
  };
  const share = () => navigator.clipboard?.writeText(`${window.location.origin}/pl/${id}`)
    .then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }, () => setMsg(`Copy it by hand: ${window.location.origin}/pl/${id}`));

  const facts = [tracksLine(pl.count), keptLine(pl.kept), pl.rating != null && `${pl.rating}/10`].filter(Boolean).join(" · ");
  return (
    <div ref={top} className="scroll-mt-32 space-y-5" data-tour="playlistz-open">
      <button className="re-btn !w-auto px-3 text-xs" onClick={() => onBack()}><ArrowLeft size={13} /> All playlists</button>

      <div className="flex flex-wrap items-start gap-4">
        <PlaylistCover pl={pl} className="h-28 w-28 !rounded-2xl" />
        <div className="min-w-[12rem] flex-1 space-y-1">
          <h3 className="break-words font-display text-2xl font-extrabold text-white">{pl.title}</h3>
          <p className="text-sm text-white/65">by <button className="hover:underline" onClick={() => openMember(pl.owner)}>@{pl.owner}</button> · {facts}</p>
          {pl.description && <p className="whitespace-pre-wrap break-words text-sm text-white/75">{pl.description}</p>}
          {pl.mine && !draft && (
            <p className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-[12px]">
              <button className="re-link" onClick={() => setDraft({ title: pl.title || "", description: pl.description || "" })}>Edit name and words</button>
              <button className="re-link inline-flex items-center gap-1" disabled={busy === "cover"} title="It goes to your FileZ and counts toward your storage" onClick={() => cover.current?.click()}>
                {busy === "cover" ? <Loader2 size={12} className="animate-spin" /> : <ImagePlus size={12} />} {pl.cover_url ? "Change cover" : "Add a cover"}</button>
              {pl.cover_url && <button className="re-link" onClick={() => patch({ cover_upload_id: null })}>Take cover off</button>}
              <button className="text-mcz-ember hover:underline" onClick={remove} disabled={busy === "delete"}>Delete playlist</button>
              <input ref={cover} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" aria-label="Cover picture" onChange={pickCover} />
            </p>
          )}
        </div>
      </div>

      {draft && (
        <div className="re-card space-y-2">
          <input className="neon-input" aria-label="Playlist title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          <textarea rows={3} aria-label="Playlist description" placeholder="What's it for?"
                    className="w-full resize-none rounded-lg border border-white/[0.08] bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-mcz-ember/60"
                    maxLength={cl.unlimited ? undefined : cl.limit} value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: cl.clamp(e.target.value) })} />
          <CharLimit cl={cl} value={draft.description} />
          <div className="flex flex-wrap items-center gap-3">
            <button className="re-btn !w-auto px-4 text-sm" onClick={saveMeta} disabled={!!busy}>{busy === "save" && <Loader2 className="animate-spin" size={13} />} Save · free</button>
            <button className="re-link text-sm" onClick={() => { setDraft(null); setMsg(""); }}>Cancel</button>
          </div>
        </div>
      )}

      {pl.count > 0 && <PlayAll pl={pl} />}

      <div className="flex flex-wrap items-center gap-2">
        {!pl.mine && (
          <button className={`re-btn !w-auto px-4 text-sm ${pl.saved ? "!border-mcz-ember" : ""}`} aria-pressed={!!pl.saved} title="Free. Only you see what you keep." onClick={keep} disabled={busy === "keep"}>
            {pl.saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />} {pl.saved ? "Kept" : "Keep"}</button>
        )}
        <button className="re-btn !w-auto px-4 text-sm" title="Free. A private copy of your own to change." onClick={copy} disabled={busy === "copy" || !pl.count}><CopyPlus size={15} /> {pl.mine ? "Duplicate" : "Make my own copy"}</button>
        {pl.visibility === "public" && <button className="re-btn !w-auto px-4 text-sm" onClick={share}>{copied ? <Check size={15} /> : <Copy size={15} />} {copied ? "Link copied" : "Copy link"}</button>}
        {pl.mine && (
          <select aria-label="Who can open this playlist" data-nomemo="true" className="neon-input !w-auto min-w-0 max-w-full !py-2 text-sm" value={pl.visibility} onChange={(e) => patch({ visibility: e.target.value })}>
            {VISIBILITIES.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
          </select>
        )}
      </div>
      {msg && <p role="status" className="text-sm text-mcz-gold">{msg}</p>}

      <PlaylistTracks pl={pl} onMove={move} onRemove={takeOut} onName={name} />
      {/* can_add, not `mine` — a collaborator contributes to a list they don't own. */}
      {pl.can_add && <PlaylistAdd pl={pl} onAdded={load} />}
      {pl.visibility !== "private" && <SocialBar item={`playlist:${pl.id}`} canRate={!pl.mine} compact />}
      <Collaborators pl={pl} onChanged={load} />
    </div>
  );
}

// Where my own work has been picked up by other people.
//
// The consent model here is opt-out, not an approval queue: a public post is
// already public, anyone refused could paste its /p/ link back in as an outside
// link anyway, and a pending-approval inbox nobody drains just leaves holes in
// other people's running orders. So the author gets levers instead of a
// gatekeeper — and this panel is where they're aimed.
function Appearances({ onOpen }) {
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState("");

  const load = () => api("/api/economy/playlistz/appearances/")
    .then((d) => setRows(asList(d?.appearances)))
    .catch(() => setRows([]));
  useEffect(() => { load(); }, []);

  const [msg, setMsg] = useState("");
  async function pull(row) {
    setBusy(`i${row.item_id}`);
    try {
      await api(`/api/economy/playlistz/${row.playlist_id}/items/${row.item_id}/`, { method: "DELETE" });
      setMsg("");
    } catch (e) { setMsg(e.message || "Couldn't take it out of that playlist."); }
    setBusy(""); load();
  }

  async function setAllowed(row, allowed) {
    setBusy(`p${row.post_id}`);
    try {
      await api("/api/economy/postz/", {
        method: "POST", body: { edit_id: row.post_id, allow_in_playlists: allowed },
      });
      setMsg("");
    } catch (e) { setMsg(e.message || "Couldn't change that."); }
    setBusy(""); load();
  }

  if (rows === null) {
    return <p className="flex items-center gap-2 text-[11px] text-white/55">
      <Loader2 className="animate-spin" size={12} /> Checking…
    </p>;
  }
  if (!rows.length) {
    return <p className="text-[11px] text-white/50">
      None of your work is in anyone else's set yet. When it is, it shows up here —
      with a way to pull it back out.
    </p>;
  }

  return (
    <>
    {msg && <p className="text-[11px] text-mcz-ember">{msg}</p>}
    <ul className="space-y-1.5">
      {rows.map((r) => (
        <li key={r.item_id}
            className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] text-white/85">{r.post}</span>
            <span className="block truncate text-[10px] text-white/50">
              in <button className="hover:underline" onClick={() => onOpen(r.playlist_id)}>“{r.playlist}”</button> by <button className="hover:underline" onClick={() => openMember(r.owner)}>@{r.owner}</button>
              {r.added_by && r.added_by !== r.owner && (
                <> · added by <button className="hover:underline" onClick={() => openMember(r.added_by)}>@{r.added_by}</button></>
              )}
              {" · "}{r.visibility}
            </span>
          </span>
          <button
            className={`pill !px-2 !py-0.5 !text-[10px] ${r.allow_in_playlists ? "" : "!text-mcz-ember"}`}
            onClick={() => setAllowed(r, !r.allow_in_playlists)}
            disabled={busy === `p${r.post_id}`}
            title={r.allow_in_playlists
              ? "Others may add this track — click to stop future adds"
              : "Others can't add this track — click to allow again"}
          >
            {r.allow_in_playlists ? <Eye size={10} className="inline" /> : <EyeOff size={10} className="inline" />}
            {r.allow_in_playlists ? " open" : " closed"}
          </button>
          <button className="shrink-0 text-white/25 hover:text-mcz-ember"
                  onClick={() => pull(r)} disabled={busy === `i${r.item_id}`}
                  title="Take it out of this playlist">
            {busy === `i${r.item_id}` ? <Loader2 className="animate-spin" size={13} /> : <Trash2 size={13} />}
          </button>
        </li>
      ))}
    </ul>
    </>
  );
}

/** A post handed over from another app, waiting for a playlist to go into. */
function PendingPost({ post, lists, onAdded, onDrop }) {
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [twice, setTwice] = useState(false);

  async function add(again = false) {
    setBusy(true); setMsg(""); setTwice(false);
    try {
      let to = pick;
      if (pick === "new") to = (await api(BASE, { method: "POST", body: { title: post.title || "My playlist", visibility: "private" } })).id;
      setPick(String(to));
      await api(`${BASE}${to}/items/`, { method: "POST", body: { kind: "post", post_id: post.post_id, ...(again ? { again } : {}) } });
      onAdded(Number(to));
    } catch (e) {
      // The real error, never a cheerful lie — a set that silently didn't take
      // the track is the worst bug class in this app.
      setMsg(e.message || "That playlist wouldn't take it."); setTwice(!!e.data?.duplicate);
    } finally { setBusy(false); }
  }

  return (
    <div className="re-card space-y-2 border-mcz-gold/30" data-tour="playlistz-add">
      <p className="text-xs uppercase tracking-widest text-mcz-gold/90">🎧 Add this to a playlist</p>
      <p className="text-sm font-semibold text-white">{post.title}</p>
      {post.author && <p className="text-xs text-white/60">by <button className="hover:underline" onClick={() => openMember(post.author)}>@{post.author}</button>{post.genre ? ` · ${post.genre}` : ""}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Playlist" className="neon-input !w-auto min-w-0 max-w-full !py-2 text-sm" value={pick} onChange={(e) => setPick(e.target.value)}>
          <option value="">Which playlist?</option>
          {asList(lists).filter((l) => l.can_add).map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
          <option value="new">＋ A new one</option>
        </select>
        <button className="neon-btn-primary !w-auto px-4" onClick={() => add()} disabled={!pick || busy}>
          {busy ? <Loader2 className="animate-spin" size={14} /> : <Plus size={14} />} Add it <span className="text-emerald-300">Free</span>
        </button>
        <button className="re-link text-xs" onClick={onDrop}>Not now</button>
      </div>
      {msg && <p role="status" className="text-xs text-mcz-gold">{msg} {twice && <button className="re-link" onClick={() => add(true)}>Add it again</button>}</p>}
    </div>
  );
}

function Lists({ lists, onOpen }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {lists.map((pl) => (
        <li key={pl.id}>
          <button className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-left hover:border-mcz-ember/40" onClick={() => onOpen(pl.id)}>
            <PlaylistCover pl={pl} className="h-14 w-14" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold text-white/90">{pl.title}</span>
              <span className="block truncate text-xs text-white/60">
                {[!pl.mine && `@${pl.owner}`, tracksLine(pl.count), pl.rating != null && `${pl.rating}/10`, keptLine(pl.kept)].filter(Boolean).join(" · ")}
              </span>
              <span className="block truncate text-xs text-white/50">
                {[pl.visibility === "private" ? "Private" : pl.visibility === "restricted" ? "Members only" : "", !pl.mine && pl.can_add && "you can add",
                  pl.collaborators?.length > 0 && `shared with ${pl.collaborators.length}`].filter(Boolean).join(" · ")}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Find({ onOpen }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("new");
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const ask = (offset = 0) => api(`${BASE}?feed=find&sort=${sort}&offset=${offset}&q=${encodeURIComponent(q.trim())}`);
  useEffect(() => {
    let live = true;
    const wait = setTimeout(() => ask().then((r) => { if (live) { setD(r); setErr(""); } }).catch((e) => live && setErr(e.message)), 300);
    return () => { live = false; clearTimeout(wait); };
  }, [q, sort]); // eslint-disable-line react-hooks/exhaustive-deps
  const more = async () => {
    setBusy(true);
    try {
      const r = await ask(d.next), seen = new Set(d.playlists.map((p) => p.id));
      setD({ ...r, playlists: [...d.playlists, ...asList(r.playlists).filter((p) => !seen.has(p.id))] });
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  return (
    <div className="space-y-3">
      <label className="relative block">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/50" />
        <input className="neon-input !py-2.5 !pl-9 text-sm" aria-label="Search playlists" placeholder="A playlist, a song in it, or @someone" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <div className="flex flex-wrap gap-1.5">{SORTS.map(([k, label]) => <button key={k} type="button" aria-pressed={sort === k} className={`pill !py-1.5 ${sort === k ? "!border-mcz-cyan !text-white" : ""}`} onClick={() => setSort(k)}>{label}</button>)}</div>
      {err && <p role="alert" className="text-sm text-mcz-gold">{err}</p>}
      {!d ? !err && <p className="flex items-center gap-2 text-white/60"><Loader2 className="animate-spin" size={16} /> Looking…</p>
        : asList(d.playlists).length ? <Lists lists={d.playlists} onOpen={onOpen} />
        : <p className="text-sm text-white/60">{q.trim() ? "Nothing matches that." : "Nobody else has shared a playlist with tracks in it yet."}</p>}
      {d?.next != null && <button className="re-btn !w-auto px-5" onClick={more} disabled={busy}>{busy && <Loader2 size={14} className="animate-spin" />} Show more</button>}
    </div>
  );
}

export default function PlaylistZ() {
  const [view, setView] = useState("mine");
  const [lists, setLists] = useState({});           // {mine, saved}
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [title, setTitle] = useState("");
  const [who, setWho] = useState("public");
  const [busy, setBusy] = useState(false);
  const [post, setPost] = useState(null);
  // The address is the playlist's while it is open, so it can be copied and Back in the browser leaves it.
  // Beside another app (PaneZ) the address is that app's, and is left alone.
  const at = useLocation(), navigate = useNavigate();
  const home = () => window.location.pathname === "/playlist";
  const [open, setOpen] = useState(() => (home() ? openFrom(window.location.search) : null));
  useEffect(() => { if (home()) setOpen(openFrom(at.search)); }, [at.search]);
  const show = (id, note = "") => { setMsg(note); setOpen(id); if (home()) navigate(`/playlist?pl=${id}`); };
  const close = (note = "") => { setMsg(typeof note === "string" ? note : ""); setOpen(null); if (home() && window.location.search) navigate("/playlist"); };

  const load = useCallback((feed) => api(`${BASE}?feed=${feed}`).then((d) => { setLists((l) => ({ ...l, [feed]: asList(d?.playlists) })); setErr(""); })
    .catch((e) => setErr(e.message || "Your playlists didn't load.")), []);
  useEffect(() => { if (!open && (view === "mine" || view === "saved")) load(view); }, [view, open, load]);
  // A post to put in one, or a playlist to open (a notice, the player, a pasted link).
  useEffect(() => onHandoff("playlistz", (h) => {
    if (h?.playlist) { setOpen(h.playlist); setTimeout(() => show(h.playlist), 0); }       // after the jump here has put its own address up
    else if (h?.kind === "post" && h.post_id) { setPost(h); close(); setView("mine"); load("mine"); }
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  async function create() {
    if (!title.trim() || busy) return;
    setBusy(true); setErr("");
    try { const pl = await api(BASE, { method: "POST", body: { title: title.trim(), visibility: who } }); setTitle(""); show(pl.id); }
    catch (e) { setErr(e.message || "That playlist wasn't made."); }
    finally { setBusy(false); }
  }

  const list = lists[view];
  return (
    <div className="space-y-5">
      <header className="flex items-center gap-3">
        <IconImg icon="playlistz.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24" />
        <div className="min-w-0">
          <h2 className="sr-only">PlaylistZ</h2>
          <p className="text-sm text-white/70">Songs from here, Spotify, YouTube and SoundCloud in one list that plays. Free.</p>
        </div>
      </header>
      {msg && <p role="status" className="text-sm text-mcz-gold">{msg}</p>}

      {open ? <Detail key={open} id={open} onBack={close} onOpen={show} /> : (
        <>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Playlists">
            {TABS.map(([k, label]) => <button key={k} type="button" role="tab" aria-selected={view === k} className={`pill !px-3.5 !py-1.5 !text-[13px] ${view === k ? "!border-mcz-ember !text-white" : ""}`} onClick={() => { setView(k); setMsg(""); }}>{label}</button>)}
          </div>
          {err && <p role="alert" className="text-sm text-mcz-gold">{err}</p>}
          {post && <PendingPost key={post.post_id} post={post} lists={lists.mine} onAdded={(id) => { setPost(null); show(id, "Added."); }} onDrop={() => setPost(null)} />}

          {view === "find" ? <Find onOpen={show} /> : view === "appearances" ? <Appearances onOpen={show} /> : (
            <>
              {view === "mine" && (
                <div className="re-card flex flex-wrap items-center gap-2" data-tour="playlistz-new">
                  <input className="neon-input flex-1 !py-2.5 text-sm" aria-label="Name a new playlist" placeholder="Name a new playlist" value={title}
                         onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && create()} />
                  <select aria-label="Who can open the new playlist" data-nomemo="true" className="neon-input !w-auto min-w-0 max-w-full !py-2.5 text-sm" value={who} onChange={(e) => setWho(e.target.value)}>
                    {VISIBILITIES.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
                  </select>
                  <button className="neon-btn-primary !w-auto px-5" onClick={create} disabled={busy || !title.trim()}>{busy ? <Loader2 className="animate-spin" size={14} /> : <Plus size={14} />} Make it · free</button>
                </div>
              )}
              {!list ? !err && <p className="flex items-center gap-2 text-white/60"><Loader2 className="animate-spin" size={16} /> Loading…</p>
                : list.length ? <Lists lists={list} onOpen={show} />
                : <p className="text-sm text-white/65">{view === "mine" ? "No playlists yet. Name one above and start dropping tracks in." : "Nothing kept yet."}{" "}
                    <button className="re-link" onClick={() => setView("find")}>See what others made</button></p>}
            </>
          )}
        </>
      )}
    </div>
  );
}
