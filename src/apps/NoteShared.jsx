// /n/<token> — a SentenceZ note somebody shared as a link. Public, so it reads with no account: the copy as it was when they shared it.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import ReportNote from "../components/ReportNote.jsx";

export default function NoteShared() {
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [gone, setGone] = useState(false);
  useEffect(() => { api(`/api/economy/notes/s/${encodeURIComponent(token)}/`, { auth: false }).then(setD).catch(() => setGone(true)); }, [token]);
  if (gone) return <div className="mx-auto max-w-2xl p-4"><div className="re-card space-y-2"><h1 className="font-display text-xl font-bold">This note isn't shared any more</h1><p className="text-sm text-white/70">The link was taken down, or the note was deleted.</p><Link className="re-link" to="/">Music ConnectZ →</Link></div></div>;
  if (!d) return <div className="mx-auto max-w-2xl p-4 text-sm text-white/60">Loading…</div>;
  return (
    <div className="mx-auto max-w-2xl space-y-3 p-4">
      <article className="re-card space-y-3">
        <h1 className="font-display text-2xl font-extrabold [overflow-wrap:anywhere]">{d.title || "Untitled"}</h1>
        <p className="text-xs text-white/55">by <b className="text-white/80">@{d.by}</b> · shared {new Date(d.shared_at).toLocaleDateString()}</p>
        <div className="whitespace-pre-wrap text-[15px] leading-relaxed text-white/90 [overflow-wrap:anywhere]">{d.text}</div>
      </article>
      <ReportNote token={token} />
      <p className="text-center text-xs text-white/55">Written in SentenceZ on <Link className="re-link" to={`/?ref=${encodeURIComponent(d.by)}`}>Music ConnectZ</Link>.</p>
    </div>
  );
}
