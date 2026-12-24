// "Send to PostZ", right under the score. The doors are the server's (`exports` on the result): `post_take` for the
// member's own take, `post_read` for a read of somebody else's track. The panel it opens and the sentence under the
// button (what goes up, whether it plays) are the same ones those doors always had.
import { useState } from "react";
import { Send } from "lucide-react";
import { shellHas } from "../standalone.js";
import { readDoorUsable } from "../readPost.js";
import PostTake from "./PostTake.jsx";
import PostRead from "./PostRead.jsx";

export default function SendToPost({ doors, appKey, file = null }) {
  const [open, setOpen] = useState(false);
  const door = (Array.isArray(doors) ? doors : []).find((d) => d?.tab && shellHas(d.tab) && appKey
    && ((d.kind === "post_take" && d.id) || (d.kind === "post_read" && readDoorUsable(d, appKey))));
  if (!door) return null;
  return (
    <div className="space-y-1.5" data-send-to-post>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
              className="re-btn !w-full justify-center gap-2">
        <Send size={15} aria-hidden="true" /> Send to PostZ <span className="font-semibold text-emerald-300">· free</span>
      </button>
      {door.note && <p className="text-[11px] leading-relaxed text-white/55">{door.note}</p>}
      {open && (door.kind === "post_take"
        ? <PostTake appKey={appKey} take={{ id: door.id }} onClose={() => setOpen(false)} />
        : <PostRead appKey={appKey} token={door.token} file={file} onClose={() => setOpen(false)} />)}
    </div>
  );
}
