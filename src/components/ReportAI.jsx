// "Report this" under anything the AI made. Google Play and the Microsoft Store both ask for it inside the app.
// The report carries the words on the screen (reportAi.js), because most answers are never stored; it says so before the
// button that sends it. It lands in the owner's queue (ModerationQueue.jsx).
import { useId, useState } from "react";
import { Flag } from "lucide-react";
import { api } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { aiExcerpt, aiRef } from "../reportAi.js";

const LINK = "inline-flex min-h-[32px] items-center gap-1 text-[11px] text-white/60 hover:text-white";

export default function ReportAI({ app, id, said, media }) {
  const excerpt = aiExcerpt(said, media);
  const item = aiRef(app, id, excerpt);
  // Keyed, so a new answer never shows the last one's "Reported".
  return <Form key={item} item={item} excerpt={excerpt} hasFile={!!media} />;
}

function Form({ item, excerpt, hasFile }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("other");
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const field = useId();
  // A visitor has no account to report from, so they get the support page, which takes it by email.
  if (!user) return <p><a className={LINK} href="https://www.musicconnectz.net/support.html" target="_blank" rel="noopener noreferrer"><Flag size={11} aria-hidden="true" /> Report this AI answer</a></p>;
  if (done) return <p role="status" className="text-[11px] text-emerald-300">Reported. The owner will see it.</p>;
  if (!open) return <p><button type="button" className={LINK} onClick={() => setOpen(true)}><Flag size={11} aria-hidden="true" /> Report this AI answer</button></p>;
  const send = async () => {
    setErr(""); setBusy(true);
    try {
      await api("/api/economy/report/", { method: "POST", body: { item, reason, note, excerpt } });
      setDone(true);
    } catch (e) { setErr(e.message || "That didn't send."); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-2 rounded-lg border border-white/10 bg-black/40 p-3 text-left text-xs text-white">
      <p className="text-white/70">This sends the owner your username and what the AI {hasFile ? "made, with a link to it" : "said here"}. Free.</p>
      <label className="block text-white/70" htmlFor={field}>What is wrong with it?</label>
      <select data-nomemo="true" id={field} className="neon-input" value={reason} onChange={(e) => setReason(e.target.value)}>
        <option value="harassment">Harassment</option>
        <option value="hate">Hate or abuse</option>
        <option value="nsfw">Adult content</option>
        <option value="stolen">Copied from someone</option>
        <option value="other">Wrong, unsafe or something else</option>
      </select>
      <input className="neon-input w-full" maxLength={280} placeholder="Anything we should know (optional)" aria-label="Anything we should know (optional)"
             value={note} onChange={(e) => setNote(e.target.value)} />
      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
      <div className="flex gap-3">
        <button type="button" className="re-btn !w-auto px-3" onClick={send} disabled={busy}>{busy ? "Sending…" : "Send report"}</button>
        <button type="button" className="text-white/60 hover:text-white" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  );
}
