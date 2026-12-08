import { useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { moderateBody, reasonOk } from "../ownerTools.js";

// Owner-only controls on one comment: edit or remove it at any age. Mounted only for the owner; the server is the lock,
// requires a reason, tells the comment's author what happened and why, and keeps the original in the history.
export default function OwnerCommentFix({ id, body, onDone }) {
  const [mode, setMode] = useState(null);
  const [text, setText] = useState(body);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    setBusy(true); setErr("");
    try {
      await api("/api/economy/owner/moderate/", { method: "POST", body: moderateBody(`comment:${id}`, mode, mode === "edit" ? { text, reason } : { reason }) });
      setMode(null); setReason(""); onDone?.();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  if (!mode) {
    return (
      <span className="inline-flex gap-2 text-[11px]" data-tour="owner-comment">
        <button className="text-white/55 hover:text-mcz-cyan" onClick={() => setMode("edit")}>Edit as owner</button>
        <button className="text-white/55 hover:text-mcz-ember" onClick={() => setMode("delete")}>Remove as owner</button>
      </span>
    );
  }
  const FIELD = "w-full rounded-lg border border-white/[0.08] bg-black/40 px-2 py-1.5 text-sm text-white outline-none focus:border-mcz-ember/60";
  return (
    <div className="mt-1.5 w-full space-y-1.5 rounded-lg border border-mcz-ember/30 p-2">
      {mode === "edit" && <textarea rows={2} className={FIELD} value={text} onChange={(e) => setText(e.target.value)} aria-label="Replacement text" />}
      <input className={FIELD} value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} placeholder="Why (the author is told)" aria-label="Reason" />
      <div className="flex items-center gap-2 text-[11px]">
        <button className="re-btn !w-auto px-3 text-[12px]" disabled={busy || !reasonOk(reason) || (mode === "edit" && !text.trim())} onClick={go}>
          {busy ? <Loader2 size={13} className="animate-spin" /> : mode === "edit" ? "Save the edit" : "Remove it"}
        </button>
        <button className="pill text-[11px]" onClick={() => { setMode(null); setErr(""); }}>Cancel</button>
      </div>
      {err && <p className="text-[11px] text-mcz-ember" role="alert">{err}</p>}
    </div>
  );
}
