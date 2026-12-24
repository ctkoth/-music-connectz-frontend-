import { useEffect, useState } from "react";
import { api } from "../api.js";
import { goneLine, foreverConfirm, rowLabel } from "../journalTrash.js";

// Deleted entries wait here for a month. The window, the cap and every sentence are the server's; this lists, restores and
// removes for good. Closed until opened, and fetched only then. Rows are plain text beside real buttons — never a button in a button.
export default function JournalTrash({ count, onChanged, flash }) {
  const [open, setOpen] = useState(false);
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(0);

  const load = () => api("/api/economy/journalz/trash/").then((r) => { setD(r); setErr(""); })
    .catch((e) => setErr(e.message || "Couldn't load the Trash."));
  useEffect(() => { if (open) load(); }, [open, count]); // eslint-disable-line react-hooks/exhaustive-deps

  async function act(id, fn, done) {
    setBusy(id || -1);
    try { const r = await fn(); flash?.(done(r)); await load(); onChanged?.(); }
    catch (x) { flash?.(x.message); }
    finally { setBusy(0); }
  }
  const restore = (e) => act(e.id, () => api(`/api/economy/journalz/trash/${e.id}/`, { method: "POST" }),
    (r) => r.note || "Restored.");
  const forever = (e) => window.confirm(foreverConfirm(1)) && act(e.id,
    () => api(`/api/economy/journalz/trash/${e.id}/`, { method: "DELETE" }), () => "Deleted for good.");
  const empty = () => window.confirm(foreverConfirm(d.count)) && act(0,
    () => api("/api/economy/journalz/trash/", { method: "DELETE" }), (r) => `Emptied: ${r.removed} deleted for good.`);

  return (
    <details className="re-card text-xs" data-tour="journalz-trash" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer font-semibold text-white">
        🗑 Trash ({count}) <span className="text-emerald-300">· restoring is free</span>
      </summary>
      <div className="mt-2 space-y-2">
        {err && <p className="text-mcz-ember">{err}</p>}
        {d && <p className="text-[11px] text-white/55">{d.note}</p>}
        {d && d.entries.length === 0 && <p className="text-white/60">Nothing in the Trash.</p>}
        {d?.entries.map((e) => (
          <div key={e.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-white/10 p-2">
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold text-white">{rowLabel(e)}</div>
              <div className="text-[11px] text-white/55">
                {e.day}{e.journal ? ` · ${e.journal}` : ""} · {goneLine(e.purge_at)}
              </div>
              {e.snippet && e.title && <div className="truncate text-[11px] text-white/45">{e.snippet}</div>}
            </div>
            <button className="neon-btn" disabled={busy === e.id} onClick={() => restore(e)}>Restore · free</button>
            <button className="text-white/40 hover:text-mcz-ember" disabled={busy === e.id}
                    onClick={() => forever(e)} title="Delete for good">Delete for good</button>
          </div>
        ))}
        {d && d.entries.length > 1 && (
          <button className="text-mcz-ember hover:underline" disabled={busy === -1} onClick={empty}>
            Empty the Trash — delete {d.count} for good
          </button>
        )}
      </div>
    </details>
  );
}
