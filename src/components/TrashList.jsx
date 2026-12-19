// SentenceZ's Trash: what was moved there, for 30 days. Opened on demand; restoring puts a note back in the list.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { foreverConfirm, foreverUrl, goneLine, restoreUrl, trashUrl, when } from "../noteTrash.js";

export default function TrashList({ onChanged }) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState("");
  const load = () => api(trashUrl()).then((d) => { setRows(d.works || []); setErr(""); }).catch((e) => setErr(e.message || "Couldn't open the Trash."));
  useEffect(() => { if (open) load(); }, [open]);   // eslint-disable-line react-hooks/exhaustive-deps

  const restore = async (n) => {
    try { await api(restoreUrl(n.wid), { method: "POST" }); await load(); onChanged?.(); } catch (e) { setErr(e.message || "Couldn't restore it."); }
  };
  const forever = async (n) => {
    if (!window.confirm(foreverConfirm(n.name || "Untitled"))) return;
    try {
      await api(foreverUrl(n.wid), { method: "DELETE" });
      try { localStorage.removeItem(`mcz_work:sentencez:${n.wid}`); } catch { /* blocked */ }
      await load();
    } catch (e) { setErr(e.message || "Couldn't delete it."); }
  };

  return (
    <details className="rounded-lg border border-white/10 bg-white/5 p-3" data-tour="sentencez-trash" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-xs font-semibold text-white/85">🗑 Trash{rows ? ` (${rows.length})` : ""} · free</summary>
      <div className="mt-2 space-y-2">
        <p className="text-[11px] text-white/55">Notes you move to the Trash stay here for 30 days, then they are gone. Restoring puts one back in your list as it was.</p>
        {err && <p role="alert" className="text-xs text-mcz-ember">{err}</p>}
        {rows && !rows.length && <p className="text-xs text-white/50">The Trash is empty.</p>}
        {(rows || []).map((n) => (
          <div key={n.wid} className="flex flex-wrap items-center gap-2 rounded border border-white/10 p-2 text-xs">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-white">{n.name || "Untitled"}</span>
              <span className="text-white/50">Moved {when(n.trashed)} · {goneLine(n.purge_at)}</span>
            </span>
            <button type="button" className="underline text-mcz-cyan" onClick={() => restore(n)}>Restore · free</button>
            <button type="button" className="underline text-white/55" onClick={() => forever(n)}>Delete for good</button>
          </div>
        ))}
      </div>
    </details>
  );
}
