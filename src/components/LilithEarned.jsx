// A popup when Lilith ticked a task for the member (they did the thing, whether or not Lilith was open). It says WHAT they did and
// what it earned, and opens Lilith if pressed. The words are the server's. A failed fetch shows nothing: the member did not ask for it.
import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { goToSpot } from "../goto.js";
import { pickNew } from "../lilithEarned.js";

const EVERY = 60_000;

export default function LilithEarned() {
  const [items, setItems] = useState([]);
  const seen = useRef([]);

  useEffect(() => {
    let live = true;
    const look = () => {
      if (document.hidden) return;
      api("/api/economy/notifications/").then((r) => {
        if (!live) return;
        const fresh = pickNew(r?.notifications, seen.current);
        if (fresh.length) { seen.current = [...seen.current, ...fresh.map((n) => n.id)]; setItems((cur) => [...cur, ...fresh]); }
      }).catch(() => {});
    };
    look();
    const t = setInterval(look, EVERY);
    document.addEventListener("visibilitychange", look);
    return () => { live = false; clearInterval(t); document.removeEventListener("visibilitychange", look); };
  }, []);

  const close = (id) => { setItems((c) => c.filter((n) => n.id !== id)); api("/api/economy/notifications/", { method: "POST", body: { id } }).catch(() => {}); };
  if (!items.length) return null;
  const n = items[0];
  return (
    <div className="fixed inset-x-3 bottom-[136px] sm:bottom-24 z-50 mx-auto max-w-sm rounded-xl border border-emerald-300/40 bg-neutral-900/95 p-3 shadow-xl" role="status" aria-live="polite" data-tour="lilith-earned">
      <p className="text-sm font-semibold text-white">🌙 Lilith rewarded you{items.length > 1 ? ` (+${items.length - 1} more)` : ""}</p>
      <p className="mt-1 whitespace-pre-line text-[13px] text-white/80">{n.text}</p>
      <div className="mt-2 flex gap-2">
        <button type="button" className="neon-btn-primary !w-auto px-4 !py-1.5 text-sm" onClick={() => { close(n.id); goToSpot("lilith"); }}>Open Lilith</button>
        <button type="button" className="re-link text-sm" onClick={() => close(n.id)}>Got it</button>
      </div>
    </div>
  );
}
