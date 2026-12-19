// SentenceZ's folders, tags and pin: chips to narrow the list and a small editor on each note. It decides nothing: which notes match,
// the plan's number of folders and every refusal are the server's (apps/economy/worksaves.py).
import { useState } from "react";
import { api } from "../api.js";
import { foldersFull, foldersLine, metaBody, metaUrl, tagsFromText } from "../noteOrganise.js";

const chip = (on) => `rounded-full border px-2.5 py-1 text-[11px] ${on ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/15 text-white/70"}`;

export function Shelves({ info, view, setView }) {
  const folders = info?.folders || [];
  const tags = info?.tags || [];
  const pinned = (info?.works || []).some((n) => n.pinned);
  if (!folders.length && !tags.length && !pinned && !view.pinned && view.folder === "all" && !view.tag) return null;
  const set = (k, v) => setView({ ...view, [k]: view[k] === v ? (k === "folder" ? "all" : k === "pinned" ? false : "") : v });
  return (
    <div className="space-y-1.5" data-tour="sentencez-folders">
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className={chip(view.folder === "all" && !view.pinned)} onClick={() => setView({ ...view, folder: "all", pinned: false })}>All</button>
        <button type="button" className={chip(view.pinned)} onClick={() => set("pinned", true)}>★ Pinned</button>
        {folders.length > 0 && <button type="button" className={chip(view.folder === "none")} onClick={() => set("folder", "none")}>No folder</button>}
        {folders.map((f) => (
          <button key={f.name} type="button" className={chip(view.folder === f.name)} onClick={() => set("folder", f.name)}>📁 {f.name} · {f.count}</button>
        ))}
      </div>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <button key={t.name} type="button" className={chip(view.tag === t.name)} onClick={() => set("tag", t.name)}>#{t.name} · {t.count}</button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Organise({ note, info, onChanged }) {
  const [folder, setFolder] = useState(note.folder || "");
  const [tags, setTags] = useState((note.tags || []).join(", "));
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const held = (info?.folders || []).length;
  const limit = info?.folder_limit ?? null;
  const isNew = folder.trim() && !(info?.folders || []).some((f) => f.name.toLowerCase() === folder.trim().toLowerCase());
  const full = isNew && foldersFull(held, limit);

  async function save() {
    const body = metaBody(note, { folder: folder.trim(), tags: tagsFromText(tags) });
    if (!Object.keys(body).length) { setMsg("Nothing changed."); return; }
    setBusy(true); setMsg("");
    try { await api(metaUrl(note.wid), { method: "PATCH", body }); setMsg("Saved."); onChanged?.(); }
    catch (e) { setMsg(e.message || "That didn't save."); }
    finally { setBusy(false); }
  }
  return (
    <div className="space-y-2 rounded-lg border border-white/10 bg-white/5 p-3 text-xs">
      <label className="block">
        <span className="text-white/70">Folder</span>
        <input className="neon-input !py-1.5 text-sm" list="note-folders" maxLength={40} value={folder} onChange={(e) => setFolder(e.target.value)} placeholder="No folder" data-nomemo="true" />
        <datalist id="note-folders">{(info?.folders || []).map((f) => <option key={f.name} value={f.name} />)}</datalist>
      </label>
      <p className="text-[11px] text-white/55">
        {foldersLine(held, limit)} · Free. {isNew && !full && "This makes a new folder."}
        {full && <span className="text-mcz-ember"> At your number: every folder you have stays, a new one is held. Pick one you already have.</span>}
        {info?.folder_note ? ` ${info.folder_note}` : ""}
      </p>
      <label className="block">
        <span className="text-white/70">Tags (up to {info?.tags_per_note ?? 6}, separated by commas)</span>
        <input className="neon-input !py-1.5 text-sm" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="hook, verse 2, bridge" data-nomemo="true" />
      </label>
      <div className="flex items-center gap-3">
        <button type="button" className="re-btn !w-auto px-3" disabled={busy || full} onClick={save}>Save · free</button>
        {msg && <span role="status" className="text-white/70">{msg}</span>}
      </div>
    </div>
  );
}
