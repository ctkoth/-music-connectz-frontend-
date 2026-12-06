// Share a score card: the card as a picture, one big button, and the places it can go.
//
// The picture is the server's (apps/economy/cardimage.py draws it from the stored score, never from anything sent
// here), so what the member previews is what lands in somebody's feed: the real score, the real breakdown, their
// BadgeZ rank, one line of what worked and what to fix, and a way to try it free. Pressing the button hands the
// picture and the link to the device's own share sheet when the device can take a file (that is how a phone reaches
// TikTok, Instagram, Snapchat and the rest), and otherwise shares the link alone.
//
// What it does not do: post to a video app from a web page. No such thing exists, and an icon that implied it would be
// a dead button (shareLinks.js says so, and so does the line under the buttons). Every link goes out tagged with the
// channel it left on, so FunnelZ can show which one brought people who scored and joined.
//
// Cost and gain are stated BEFORE the press: it is free, and the two sides of the invite reward (the server's numbers).
// A cancelled share sheet is not a share and counts as nothing. The "I made this myself" and "let people hear it"
// choices are sent when they are ticked, not when the button is pressed, so the picture previewed already says them
// and nothing has to be waited on between the tap and the share sheet (a phone drops the sheet if it is slow to open).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Download, Link2, Share2 } from "lucide-react";
import { api, apiBlob } from "../api.js";
import { SPINAZ } from "../resources.js";
import { rankText, shareLink, shareText } from "../shareText.js";
import {
  CARD_FILE, VIDEO_APPS, VIDEO_NOTE, canShareFiles, cardPath, channelLinks, sharePayload, taggedUrl,
} from "../shareLinks.js";
import DeclareHuman, { PlayOnCard, declareHuman, playOnCard, tokenOf } from "./DeclareHuman.jsx";

const PILL = "inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-[12px] font-semibold text-white/80 transition hover:border-mcz-cyan/50 hover:text-white disabled:opacity-50";

/** The picture as a File the share sheet can take, or null when it cannot be had (the link is then shared alone). */
async function pictureFile(token, format) {
  try {
    const blob = await apiBlob(cardPath(token, format));
    return new File([blob], CARD_FILE[format], { type: blob.type || "image/png" });
  } catch {
    return null;
  }
}

function saveFile(file) {
  const href = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = href;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 4000);
}

export default function ShareScoreCard({ url, score, exact, extras, tier = null, kept = false }) {
  const token = tokenOf(url);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const [join, setJoin] = useState(null);       // the invite reward, the server's numbers
  const [human, setHuman] = useState(false);
  const [play, setPlay] = useState(false);
  const [rev, setRev] = useState(0);            // bumps when the card changes, so the preview is re-drawn
  const [noPreview, setNoPreview] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const files = useRef({});                     // pictures fetched ahead of the press, by format
  const pending = useRef(Promise.resolve());   // the last choice being saved: a share waits for it, never races it

  useEffect(() => {
    api("/api/economy/tiers/", { auth: false }).then((t) => setJoin(t?.join || null)).catch(() => {});
  }, []);

  // The square is fetched ahead of the press: by then only a resolved promise is left to wait for, so the device's
  // share sheet opens inside the tap that asked for it.
  useEffect(() => {
    if (!token) return;
    let live = true;
    files.current = {};
    pictureFile(token, "square").then((f) => { if (live && f) files.current.square = f; });
    return () => { live = false; };
  }, [token, rev]);

  const warm = useCallback((format) => {
    if (!token || files.current[format]) return;
    pictureFile(token, format).then((f) => { if (f) files.current[format] = f; });
  }, [token]);

  const text = shareText({ score, exact, extras, tier });
  const links = useMemo(() => channelLinks({ url, text, origin }), [url, text, origin]);
  const shown = exact != null ? (Number.isInteger(Number(exact)) ? String(exact) : Number(exact).toFixed(1)) : score;

  // A choice is saved the moment it is made, and the preview is drawn again so it says it.
  const choose = (setter, save) => (value) => {
    setter(value);
    pending.current = pending.current
      .then(() => save(value))
      .then(() => setRev((r) => r + 1))
      .catch((e) => setMsg(e?.message || "That choice was not saved, so the card will not show it."));
  };
  const onHuman = choose(setHuman, (v) => declareHuman(url, v));
  const onPlay = choose(setPlay, (v) => playOnCard(url, v));

  // Hand the picture and the link to the device. A cancelled sheet is not a share and says nothing.
  const send = async (format) => {
    if (busy || !token) return;
    setBusy(true);
    setMsg("");
    try {
      await pending.current;
      const link = taggedUrl(url, "share_sheet", origin);
      const file = files.current[format] || await pictureFile(token, format);
      if (file) files.current[format] = file;
      if (file && canShareFiles(navigator, [file])) {
        try {
          await navigator.share(sharePayload({ text, url: link, files: [file] }));
          setMsg("Shared.");
          return;
        } catch (e) {
          if (e?.name === "AbortError") return;          // backed out of the sheet: nothing was shared
          // anything else (a target that refused a file): the link alone still goes
        }
      }
      const how = await shareLink({ text, url: link });
      if (how === "shared") setMsg("Shared.");
      else if (how === "copied") setMsg("Copied — paste it anywhere.");
    } finally {
      setBusy(false);
    }
  };

  const save = async (format) => {
    setMsg("");
    const file = files.current[format] || await pictureFile(token, format);
    if (file) { files.current[format] = file; saveFile(file); setMsg("Saved to your device."); }
    else window.open(cardPath(token, format), "_blank", "noopener,noreferrer");
  };

  const copy = async () => {
    const link = taggedUrl(url, "share_copy", origin);
    try { await navigator.clipboard.writeText(link); setMsg("Link copied."); }
    catch { setMsg(`Copy this link: ${link}`); }
  };

  if (!token) return null;
  return (
    <div className="space-y-3 rounded-2xl border border-white/10 bg-black/25 p-3" data-share-score-card>
      {!noPreview && (
        <img src={`${cardPath(token, "square")}&v=${rev}`} alt={`Your score card: ${shown} out of 10${tier?.name ? `, ${rankText(tier)}` : ""}`}
             onError={() => setNoPreview(true)} loading="lazy"
             className="mx-auto aspect-square w-full max-w-[320px] rounded-2xl border border-white/10 object-cover shadow-neon" />
      )}

      <div className="space-y-1.5">
        <DeclareHuman checked={human} onChange={onHuman} />
        {kept && <PlayOnCard checked={play} onChange={onPlay} />}
      </div>

      <div className="space-y-1.5">
        <button type="button" onClick={() => send("square")} disabled={busy}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-500 via-violet-500 to-cyan-400 px-4 py-3 text-[15px] font-extrabold text-white shadow-neon transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
                data-share-main>
          <Share2 size={18} /> Share Score Card
        </button>
        <p className="text-center text-[11px] leading-relaxed text-white/60">
          Free.
          {join?.referrer_spinaz > 0 && (
            <> Anyone who joins from your link: <span className="font-semibold text-emerald-300">+{join.referrer_spinaz} {SPINAZ}</span> for you
              {join.joinee_spinaz > 0 && <>, <span className="font-semibold text-emerald-300">+{join.joinee_spinaz} {SPINAZ}</span> for them</>}.</>
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button type="button" className={PILL} onClick={() => send("story")} disabled={busy}
                onPointerEnter={() => warm("story")} onFocus={() => warm("story")} onTouchStart={() => warm("story")}>
          🎬 Story card · {VIDEO_APPS[0]} / Reels / Shorts
        </button>
        <button type="button" className={PILL} onClick={() => save("square")}><Download size={13} /> Save picture</button>
        <button type="button" className={PILL} onClick={copy}><Link2 size={13} /> Copy link</button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Share on">
        {links.map((l) => (
          <a key={l.key} href={l.href} target="_blank" rel="noopener noreferrer" className={PILL}>{l.label}</a>
        ))}
      </div>

      <p className="text-center text-[11px] leading-relaxed text-white/45">{VIDEO_NOTE}</p>
      {msg && <p className="text-center text-[11px] text-emerald-300" role="status">{msg}</p>}
      <p className="text-center">
        <a href={url} target="_blank" rel="noreferrer" className="text-[11px] text-white/60 underline">See the card as others do</a>
      </p>
    </div>
  );
}
