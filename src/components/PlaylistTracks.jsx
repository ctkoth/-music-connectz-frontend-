import { useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Loader2, Pause, Pencil, Play, Shuffle, Trash2 } from "lucide-react";
import { openMember } from "../goto.js";
import { moveItem } from "../dragReorder.js";
import { DragGrip, useDragReorder } from "../useDragReorder.jsx";
import { playQueue, useNowPlaying } from "../nowPlaying.js";
import { tracksOf } from "../playQueue.js";
import { PROVIDER_LABEL, silentLine } from "../playlists.js";

const ICON = "p-1.5 text-white/50 hover:text-white";

/** Play and Shuffle for a whole playlist: in the app, and on the page anybody can open. */
export function PlayAll({ pl }) {
  const tracks = tracksOf(pl);
  const quiet = silentLine(pl.items);
  return (
    <div className="space-y-1.5" data-tour="playlistz-play">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="neon-btn-primary !w-auto px-6 py-2.5" disabled={!tracks.length} onClick={() => playQueue(tracks, null, false)}><Play size={16} /> Play</button>
        <button type="button" className="re-btn !w-auto px-4 py-2.5" disabled={!tracks.length} onClick={() => playQueue(tracks, null, true)}><Shuffle size={15} /> Shuffle</button>
      </div>
      {(quiet || !tracks.length) && <p className="text-[12px] text-white/60">{tracks.length ? quiet : "Nothing in here plays on this page. Open a track on its own site."}</p>}
    </div>
  );
}

function Name({ item, onSave, onClose }) {
  const [d, setD] = useState({ title: item.title, artist: item.artist });
  const [busy, setBusy] = useState(false);
  const save = async (e) => { e.preventDefault(); setBusy(true); if (await onSave(d)) onClose(); else setBusy(false); };
  return (
    <form onSubmit={save} className="mt-2 flex flex-wrap items-center gap-2">
      <input className="neon-input flex-1 !py-2 text-sm" aria-label="Track name" placeholder="Track name" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
      <input className="neon-input flex-1 !py-2 text-sm" aria-label="Artist" placeholder="Artist" value={d.artist} onChange={(e) => setD({ ...d, artist: e.target.value })} />
      <button className="re-btn !w-auto px-4 text-xs" disabled={busy}>{busy && <Loader2 size={13} className="animate-spin" />} Save · free</button>
      <button type="button" className="re-link text-xs" onClick={onClose}>Cancel</button>
    </form>
  );
}

/** The running order. Tapping a track plays from there; the arrow beside it opens where the track lives. */
export default function PlaylistTracks({ pl, onMove, onRemove, onName }) {
  const np = useNowPlaying();
  const [naming, setNaming] = useState(null);
  const items = pl.items || [], tracks = tracksOf(pl);
  const dnd = useDragReorder("playlist", (a, b) => onMove?.(moveItem(items, a, b)));
  const order = !!(onMove && pl.can_reorder);
  const step = (i, d) => { if (i + d >= 0 && i + d < items.length) onMove(moveItem(items, i, i + d)); };
  if (!items.length) return <p className="text-sm text-white/60">Nothing in here yet.</p>;
  return (
    <ol className="space-y-1.5" data-tour="playlistz-tracks">
      {items.map((it, i) => {
        const at = tracks.findIndex((t) => t.row === it.id);
        const isOn = np.track?.from?.id === pl.id && np.track?.row === it.id;
        const name = it.title || it.url || (it.available === false ? "A post that was deleted" : "Untitled");
        const from = it.kind === "post" ? "" : PROVIDER_LABEL[it.provider] || it.provider || "Another site";
        return (
          <li key={it.id} {...(order ? dnd.row(i) : {})}
              className={`rounded-lg border px-2 py-1.5 ${isOn ? "border-mcz-ember/60 bg-mcz-ember/10" : "border-white/10 bg-white/[0.03]"} ${order ? dnd.rowClass(i) : ""}`}>
            <div className="flex items-center gap-1.5">
              {order && <DragGrip size={14} {...dnd.grip(i)} />}
              <button type="button" disabled={at < 0} aria-label={`${isOn && np.playing ? "Pause" : "Play"} ${name}`}
                      onClick={() => (isOn ? window.dispatchEvent(new Event("mcz-player-toggle")) : playQueue(tracks, at, false))}
                      className="flex min-w-0 flex-1 items-center gap-2 py-1 text-left disabled:cursor-default">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-white/[0.06] text-white/70">
                  {isOn && np.playing ? <Pause size={14} className="text-mcz-ember" /> : at >= 0 ? <Play size={14} /> : <span className="text-[11px] text-white/40">{i + 1}</span>}
                </span>
                <span className="min-w-0">
                  <span className={`block truncate text-[14px] ${isOn ? "font-semibold text-white" : "text-white/90"}`}>{name}</span>
                  <span className="block truncate text-[12px] text-white/60">
                    {[it.artist, from, it.rating != null && `${it.rating}/10`, it.clicks > 0 && `${it.clicks} clicks`].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </button>
              {it.url && <a href={it.url} target="_blank" rel="noreferrer noopener" className={ICON} aria-label={`Open ${name}`}
                            title={it.kind === "post" ? "Open the post in a new tab: rate it, comment on it" : `Open on ${from || "its site"}`}><ExternalLink size={15} /></a>}
              {onName && it.can_name && <button type="button" className={ICON} aria-label={`Rename ${name}`} title="Fix its name" onClick={() => setNaming(naming === it.id ? null : it.id)}><Pencil size={14} /></button>}
              {order && <span className="hidden sm:flex">
                <button type="button" onClick={() => step(i, -1)} disabled={i === 0} className={`${ICON} disabled:opacity-20`} aria-label={`Move ${name} up`}><ArrowUp size={14} /></button>
                <button type="button" onClick={() => step(i, 1)} disabled={i === items.length - 1} className={`${ICON} disabled:opacity-20`} aria-label={`Move ${name} down`}><ArrowDown size={14} /></button>
              </span>}
              {/* The server decides this, not the client: the owner may remove
                  anything, a collaborator only what they put in. */}
              {onRemove && it.can_remove && <button type="button" onClick={() => onRemove(it)} className={`${ICON} hover:!text-mcz-ember`} aria-label={`Take out ${name}`}><Trash2 size={14} /></button>}
            </div>
            {pl.collaborators?.length > 0 && it.added_by && onRemove && (
              <p className="pl-10 text-[11px] text-white/55">added by <button type="button" className="hover:underline" onClick={() => openMember(it.added_by)}>@{it.added_by}</button></p>
            )}
            {naming === it.id && <Name item={it} onSave={(d) => onName(it, d)} onClose={() => setNaming(null)} />}
          </li>
        );
      })}
    </ol>
  );
}
