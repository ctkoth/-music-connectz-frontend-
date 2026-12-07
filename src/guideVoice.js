// The member's App guides voice: which voice the "what is this app" cards speak in.
//
// It is the server's (`/api/economy/voicez/`, surface "guide"), so it follows the member to every device and shows in
// VoiceZ beside the coach's and the writer's. A failed read means Standard, the voice the card had before this existed.
//
// Two kinds of voice, and they cost differently:
//   the platform's characters (Corey, Lilith, Leemy, Polly) are written by hand: free, instant, every tier. A member
//     adds the ones they want to their voices in VoiceZ, and only those are offered.
//   a voice the member MADE (`custom:<id>`) has no hand-written lines, so one card at a time is reworded by AI when they
//     press the button: the price is beside it first, the result is kept and never paid for twice, and a card that fails
//     or would change what it says is not charged.
import { useEffect, useState } from "react";
import { api, tokenStore } from "./api.js";

export const GUIDE = "guide";
let cache = null;           // { choice, options, price }
let rewritesFor = {};       // "custom:7" -> { app: { source, text } }
let inflight = null;

// Corey is the voice until a member picks another: the server defaults the surface to him, and so does the screen before the
// server has answered, so a card never flashes Standard and then changes.
const keyOf = (choice) => String(choice || "preset:corey").replace(/^preset:/, "");

function broadcast(row) {
  cache = row;
  window.dispatchEvent(new CustomEvent("mcz-guide-voice", { detail: { row, at: Date.now() } }));
}

const rowOf = (d) => {
  const s = d?.surfaces?.find((x) => x.key === GUIDE);
  return s ? { choice: s.choice, options: s.options, canWrite: !!d.limits?.can_use_custom } : null;
};

async function loadRewrites(choice) {
  if (!String(choice).startsWith("custom:") || rewritesFor[choice]) return;
  try {
    const g = await api(`/api/economy/voicez/guide/?voice=${encodeURIComponent(choice)}`);
    rewritesFor = { ...rewritesFor, [choice]: { map: g.rewrites || {}, price: g } };
  } catch { rewritesFor = { ...rewritesFor, [choice]: { map: {}, price: null } }; }
  broadcast({ ...cache });
}

export function useGuideVoice() {
  const [, tick] = useState(0);
  useEffect(() => {
    const h = () => tick((n) => n + 1);
    window.addEventListener("mcz-guide-voice", h);
    if (!cache && tokenStore.get()) {
      inflight = inflight || api("/api/economy/voicez/").catch(() => null);
      inflight.then((d) => { inflight = null; const r = rowOf(d); if (r) { broadcast(r); loadRewrites(r.choice); } });
    }
    return () => window.removeEventListener("mcz-guide-voice", h);
  }, []);
  const row = cache;
  const choice = row?.choice || "preset:corey";
  const mineRewrites = rewritesFor[choice];
  return {
    guide: keyOf(choice),                       // "standard" | "corey" | … | "custom:7"
    options: row?.options || [],
    rewrites: mineRewrites?.map || {},
    price: mineRewrites?.price || null,
    voiceName: row?.options?.find((o) => o.choice === choice)?.label || "",
    // Optimistic: the card changes at once; a refusal puts the old one back and says why.
    async pick(next) {
      const before = cache;
      if (before) broadcast({ ...before, choice: next });
      try {
        const r = rowOf(await api("/api/economy/voicez/", { method: "PATCH", body: { surface_voices: { [GUIDE]: next } } }));
        if (r) { broadcast(r); loadRewrites(r.choice); }
      } catch (e) {
        if (before) broadcast(before);
        throw e;
      }
    },
    /** Write ONE card in the member's own voice. Only ever called by a press on a button that states the price. */
    async write(app, source) {
      const r = await api("/api/economy/voicez/guide/", { method: "POST", body: { voice: choice, app, source }, timeoutMs: 45000 });
      const cur = rewritesFor[choice] || { map: {}, price: null };
      rewritesFor = { ...rewritesFor, [choice]: { map: { ...cur.map, [app]: { source: r.source, text: r.text } }, price: cur.price } };
      // The price line changes (a free prompt was used), so ask for it again next time.
      delete rewritesFor[choice].price?.daily_remaining;
      broadcast({ ...cache });
      return r;
    },
  };
}

// The picker offers the platform's characters the member has added, then their own voices.
export const isOwn = (choice) => String(choice).startsWith("custom:");
