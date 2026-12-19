// SentenceZ: earlier versions of one note. Free, and the plan only sets how many are kept (the server's number, stated before
// anything is pressed). A restore keeps what was there as a version first, so it can be undone.
import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import { countLine, excerpt, restoreConfirm, sizeLine, versionName, versionRestoreUrl, versionUrl, versionsUrl, when } from "../noteTrash.js";

export default function NoteVersions({ wid, onRestore }) {
  const [open, setOpen] = useState(false);
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [said, setSaid] = useState("");
  const [label, setLabel] = useState("");
  const [look, setLook] = useState(null);     // { id, text } being previewed
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api(versionsUrl(wid)).then((r) => { setD(r); setErr(""); })
    .catch((e) => { setD(null); setErr(e.status === 404 ? "" : (e.message || "Couldn't load the versions.")); }), [wid]);
  useEffect(() => { if (open) load(); }, [open, load]);

  const save = async () => {
    setBusy(true); setSaid(""); setErr("");
    try {
      const r = await api(versionsUrl(wid), { method: "POST", body: { label } });
      setSaid(r.saved === false ? (r.detail || "That is already the newest version.") : "Saved a version.");
      setLabel(""); await load();
    } catch (e) { setErr(e.message || "That didn't save."); } finally { setBusy(false); }
  };
  const peek = async (v) => {
    if (look?.id === v.id) { setLook(null); return; }
    try { const r = await api(versionUrl(wid, v.id)); setLook({ id: v.id, text: excerpt(r.data) || "(nothing written in this version)" }); }
    catch (e) { setErr(e.message || "Couldn't open that version."); }
  };
  const restore = async (v) => {
    if (!window.confirm(restoreConfirm(`the version from ${when(v.at)}`))) return;
    setBusy(true); setSaid(""); setErr("");
    try {
      const r = await api(versionRestoreUrl(wid, v.id), { method: "POST" });
      onRestore(r);
      setSaid(r.kept_before ? "Restored. What was there is kept as a version, so you can go back." : "Restored.");
      setLook(null); await load();
    } catch (e) { setErr(e.message || "Couldn't restore it."); } finally { setBusy(false); }
  };
  const drop = async (v) => {
    if (!window.confirm("Delete this version? The note itself is not touched.")) return;
    try { await api(versionUrl(wid, v.id), { method: "DELETE" }); await load(); } catch (e) { setErr(e.message || "Couldn't delete it."); }
  };

  return (
    <details className="rounded-lg border border-white/10 bg-white/5 p-3" data-tour="sentencez-versions" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-xs font-semibold text-white/85">🕘 Earlier versions · free</summary>
      <div className="mt-3 space-y-2">
        {err && <p role="alert" className="text-xs text-mcz-ember">{err}</p>}
        {said && <p role="status" className="text-xs text-emerald-300">{said}</p>}
        {d && (
          <>
            <p className="text-[11px] text-white/55">{d.note}</p>
            <p className="text-[11px] text-white/70">{countLine(d.versions.length, d.limit)}{d.next ? ` · ${d.next}` : ""}</p>
            <div className="flex flex-wrap items-center gap-2">
              <input className="neon-input flex-1 !py-1 text-sm" maxLength={60} placeholder="Name this version (optional)" aria-label="Version name" value={label} onChange={(e) => setLabel(e.target.value)} />
              <button type="button" className="re-btn !w-auto px-3 py-1 text-xs" disabled={busy} onClick={save}>Save a version now · free</button>
            </div>
            {!d.versions.length && <p className="text-xs text-white/50">No earlier versions yet. One is made by itself as you write, a little while after the last.</p>}
            {d.versions.map((v) => (
              <div key={v.id} className="space-y-1 rounded border border-white/10 p-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-white">{versionName(v)}</span>
                  <span className="text-white/55">{when(v.at)} · {sizeLine(v.bytes)}</span>
                  <span className="ml-auto flex gap-2">
                    <button type="button" className="underline text-white/80" onClick={() => peek(v)}>{look?.id === v.id ? "Hide" : "Look"}</button>
                    <button type="button" className="underline text-mcz-cyan" disabled={busy} onClick={() => restore(v)}>Restore</button>
                    <button type="button" className="underline text-white/55" onClick={() => drop(v)}>Delete</button>
                  </span>
                </div>
                {look?.id === v.id && <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded bg-black/30 p-2 text-xs text-white/80">{look.text}</pre>}
              </div>
            ))}
          </>
        )}
      </div>
    </details>
  );
}
