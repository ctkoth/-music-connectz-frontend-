import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { api } from "../api.js";
import { openMember } from "../goto.js";
import MemberName from "../MemberName.jsx";

// The one members list. The homepage's "👥 N members" pill and the header's
// member counter both open THIS, so the two can never show different people
// (or one of them quietly stop opening anything, which the header did).
// It fetches when opened, not on mount: a header that asked for 1,000 names
// on every page load would spend that on a list almost nobody opens.
// It is PORTALED to <body>: the header it is opened from has a backdrop blur,
// and a `backdrop-filter` makes its element the containing block of every
// `position: fixed` descendant, so the overlay was laid out inside the header's
// own box (clipped, off-centre, the page showing through) instead of the screen.
// `online` is the usernames the stats poll already holds — shown first when
// given, because "who is here right now" is the other thing the counter says.
export default function MembersModal({ open, onClose, online = [] }) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    let on = true;
    setLoading(true); setFailed(false);
    api("/api/auth/stats/all/")
      .then((r) => { if (on) setMembers(r.members || []); })
      .catch(() => { if (on) setFailed(true); })
      .finally(() => { if (on) setLoading(false); });
    return () => { on = false; };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);

  if (!open) return null;
  const pick = (u) => { openMember(u); onClose(); };
  const here = new Set(online);
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-label="Members" className="neon-frame max-h-[70vh] w-full max-w-md overflow-y-auto p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-2">
          <h3 className="font-display text-lg font-extrabold">Members{members.length ? ` (${members.length})` : ""}</h3>
          <button onClick={onClose} aria-label="Close" className="rounded-lg px-2 text-white/60 hover:bg-white/10">✕</button>
        </div>
        {online.length > 0 && (
          <div className="mb-4">
            <p className="mb-2 text-[11px] uppercase tracking-wide text-emerald-300">Online now ({online.length})</p>
            <div className="flex flex-wrap gap-2">
              {online.map((u) => (
                <button key={u} onClick={() => pick(u)} title={`View ${u}'s profile`}
                        className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs text-emerald-200 transition hover:border-emerald-400/60 hover:bg-emerald-400/20 active:scale-95">
                  ● {u}
                </button>
              ))}
            </div>
          </div>
        )}
        {loading ? (
          <p className="flex items-center gap-2 text-white/50"><span className="animate-spin">⟳</span> Loading...</p>
        ) : failed ? (
          <p className="text-sm text-mcz-ember">Couldn't load the members list. Try again in a moment.</p>
        ) : members.length > 0 ? (
          <div className="space-y-2">
            {members.map((username) => (
              <div key={username} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm transition hover:border-mcz-cyan/40 hover:bg-mcz-cyan/10">
                <MemberName username={username} onOpen={pick} />
                {here.has(username) && <span className="text-[10px] text-emerald-300">● online</span>}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-white/50">No members found.</p>
        )}
      </div>
    </div>,
    document.body
  );
}
