// Report a shared SentenceZ note from its public page. Signed-in members report (one per member per note, the endpoint's own rule); a visitor is
// asked to sign in first, because a report from nobody cannot be told apart from spam. The owner reads the words and may take the link down.
import { useState } from "react";
import { Link } from "react-router-dom";
import { Flag } from "lucide-react";
import { api } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";

export default function ReportNote({ token }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("other");
  const [note, setNote] = useState("");
  const [done, setDone] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  if (done) return <p role="status" className="text-center text-xs text-emerald-300">{done}</p>;
  if (!user) return <p className="text-center text-xs text-white/55"><Link className="re-link" to="/login">Sign in</Link> to report this note.</p>;
  if (!open) {
    return (
      <p className="text-center"><button type="button" className="inline-flex items-center gap-1 text-xs text-white/60 underline" onClick={() => setOpen(true)}>
        <Flag size={11} aria-hidden="true" /> Report this note</button></p>
    );
  }
  const send = async () => {
    setErr(""); setBusy(true);
    try {
      await api("/api/economy/report/", { method: "POST", body: { item: `note:${token}`, reason, note } });
      setDone("Reported. The owner can read it and take the link down. The writer is not told who reported.");
    } catch (e) { setErr(e.message || "That didn't send."); } finally { setBusy(false); }
  };
  return (
    <div className="mx-auto max-w-md space-y-2 rounded-lg border border-white/10 p-3 text-xs">
      <p className="text-white/60">Reporting sends this note's address to the owner, who can read its words. Taking it down removes the public link; the note stays the writer's. Free.</p>
      <label className="block text-white/60" htmlFor="rep-note">What is wrong with it?</label>
      <select data-nomemo="true" id="rep-note" className="neon-input" value={reason} onChange={(e) => setReason(e.target.value)}>
        <option value="harassment">Harassment</option><option value="hate">Hate or abuse</option><option value="nsfw">Adult content</option>
        <option value="spam">Spam</option><option value="other">Something else</option>
      </select>
      <textarea className="neon-input" rows={2} maxLength={280} placeholder="Anything the owner should know (optional)" aria-label="Note for the owner" value={note} onChange={(e) => setNote(e.target.value)} />
      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
      <div className="flex gap-2">
        <button type="button" className="re-btn !w-auto px-3" disabled={busy} onClick={send}>{busy ? "Sending…" : "Send report · free"}</button>
        <button type="button" className="px-2 text-white/60 underline" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  );
}
