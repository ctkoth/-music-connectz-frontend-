// "Import one of my posts" for every coach. The post list and each post's door come from the server
// (`/postz/?mine=1` → `destinations`), so this decides nothing: it lists what the server says can be coached here,
// says why the rest cannot, and hands the pick over exactly as PostZ's "Coach it" door does.
import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { api } from "../api.js";
import { handoffOf, importRows } from "../coachImport.js";

export default function ImportPost({ appKey, disabled, onPick }) {
  const [open, setOpen] = useState(false);
  const [posts, setPosts] = useState(null);   // null = not asked yet
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && posts === null) {
      try {
        const r = await api("/api/economy/postz/?mine=1");
        setPosts(Array.isArray(r) ? r : r?.posts || []);
      } catch (e) { setErr(e.message || "Couldn't load your posts."); setPosts([]); }
    }
  }

  const rows = posts ? importRows(posts, appKey, q).slice(0, 40) : [];
  return (
    <div className="space-y-2" data-tour="bosstake-import">
      <button type="button" className="neon-btn-ghost !w-auto px-4 py-2 text-xs inline-flex items-center gap-1.5"
              disabled={disabled} aria-expanded={open} onClick={toggle}>
        <Download size={13} /> {open ? "Close" : "Import one of my posts"}
      </button>
      {open && (
        <div className="space-y-2 rounded-lg border border-white/10 p-3">
          {posts === null && <p className="text-[11px] text-white/60"><Loader2 className="inline animate-spin" size={12} /> Loading your posts…</p>}
          {err && <p className="text-[11px] text-mcz-ember">{err}</p>}
          {posts && posts.length > 0 && (
            <input className="neon-input !py-1.5 w-full text-xs" placeholder="Search title or genre" value={q} onChange={(e) => setQ(e.target.value)} />
          )}
          {posts && rows.length === 0 && !err && (
            <p className="text-[11px] text-white/60">No posts of yours to coach here yet. Post a recording in PostZ and it shows up.</p>
          )}
          <ul className="max-h-64 space-y-1 overflow-y-auto">
            {rows.map(({ post, door, state, why }) => (
              <li key={post.id}>
                <button type="button" disabled={state !== "ready"}
                        className={`w-full rounded-md px-3 py-2 text-left text-xs ${state === "ready" ? "bg-white/5 hover:bg-white/10" : "bg-white/[0.02] opacity-70"}`}
                        onClick={() => { onPick(handoffOf(door)); setOpen(false); }}>
                  <span className="font-semibold text-white">{post.title}</span>
                  {post.genre ? <span className="text-white/60"> · {post.genre}</span> : null}
                  {state !== "ready" && why ? <span className="mt-0.5 block text-[11px] text-mcz-gold">{why}</span> : null}
                </button>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-white/55">Nothing is uploaded again. The price shows on the send button, same as from PostZ.</p>
        </div>
      )}
    </div>
  );
}
