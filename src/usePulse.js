import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api.js";
import { typingSay, waitFor } from "./chatLive.js";

/** Ask the server's one small question (has anything in my chats changed?) and call `onNews` when it has.
 *  `where` is the open chat ({user} or {chat}), or null for the list. Returns who is typing there, and `typed(text)` to say we are. */
export default function usePulse(where, onNews) {
  const [typing, setTyping] = useState([]);
  const news = useRef(onNews), live = useRef({ active: Date.now(), lastKey: 0, lastSaid: 0, text: "" }), poke = useRef(() => {});
  useEffect(() => { news.current = onNews; });
  const user = where?.user || "", chat = where?.chat || 0;
  useEffect(() => {
    let on = true, timer = null, seen = null, failed = 0, busy = false;
    const s = live.current;
    s.active = Date.now(); s.lastKey = s.lastSaid = 0; s.text = "";
    const next = () => { clearTimeout(timer); const w = waitFor({ hidden: document.hidden, quietFor: Date.now() - s.active, open: !!(user || chat), failed }); if (on && w !== null) timer = setTimeout(ask, w); };
    const ask = async () => {
      if (busy || !on) return;
      busy = true;
      const now = Date.now(), say = user || chat ? typingSay({ now, ...s }) : undefined;
      if (say === true) s.lastSaid = now; else if (say === false) s.lastSaid = 0;
      try {
        const r = await api("/api/economy/messages/pulse/", { method: "POST", body: { ...(chat ? { chat } : user ? { with: user } : {}), ...(say === undefined ? {} : { typing: say }) } });
        if (!on) return;
        failed = 0;
        setTyping((t) => (t.join() === r.typing.join() ? t : r.typing));
        if (r.typing.length) s.active = Date.now();
        if (seen !== null && r.n !== seen) { s.active = Date.now(); news.current(); }
        seen = r.n;
      } catch { failed += 1; } finally { busy = false; next(); }
    };
    poke.current = () => { s.active = Date.now(); next(); };
    const shown = () => { if (document.hidden) clearTimeout(timer); else { s.active = Date.now(); news.current(); ask(); } };
    document.addEventListener("visibilitychange", shown);
    ask();
    return () => { on = false; clearTimeout(timer); document.removeEventListener("visibilitychange", shown); };
  }, [user, chat]);
  const typed = useCallback((text) => { const s = live.current; s.text = text; if (text) s.lastKey = Date.now(); poke.current(); }, []);
  return { typing, typed };
}
