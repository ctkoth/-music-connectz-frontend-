// The APK has no address bar, so this draws one across the top: the page's link as selectable text, a copy button,
// and Share where the app has a share sheet. Its height is published as --mcz-addr so sticky and fixed things at the
// top of a page sit under it rather than behind it.
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Check, Copy, Share2 } from "lucide-react";
import { appShell } from "../externalAuth.js";
import { copyText } from "../copyText.js";

export default function AppAddressBar() {
  const { pathname } = useLocation();
  const shell = appShell();
  const inApk = shell === "android" || shell === "android-old";
  const [said, setSaid] = useState("");   // "" | "done" | "hand"
  const bar = useRef(null);
  const field = useRef(null);

  useEffect(() => {
    const el = bar.current;
    if (!el) return undefined;
    const root = document.documentElement;
    const measure = () => root.style.setProperty("--mcz-addr", `${el.offsetHeight}px`);
    measure();
    const watch = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    watch?.observe(el);
    return () => { watch?.disconnect(); root.style.removeProperty("--mcz-addr"); };
  }, [inApk]);

  useEffect(() => { setSaid(""); }, [pathname]);

  if (!inApk) return null;
  // Path only: a query string can carry a one-time token, which is not for passing round.
  const url = `${window.location.origin}${pathname}`;

  async function copy() {
    if (await copyText(url)) {
      setSaid("done");
      setTimeout(() => setSaid(""), 2500);
      return;
    }
    // Both copy methods refused: leave the link selected, so holding it offers Copy.
    field.current?.select();
    setSaid("hand");
  }

  // Fixed, with a spacer the same height in the page. Sticky let go after one screen of scrolling, because it can't leave the
  // page's root box and that is one screen tall, so the bar slid up under the phone's clock and left a gap.
  return (
    <>
    <div aria-hidden="true" style={{ height: "var(--mcz-addr, 0px)" }} />
    <div ref={bar} data-notranslate="true" className="fixed inset-x-0 top-0 z-[60] border-b border-white/10 bg-mcz-bg px-2 py-1">
      <div className="mx-auto flex max-w-4xl items-center gap-1 rounded-full border border-white/15 bg-black/40 pl-3 pr-1">
        <input ref={field} readOnly value={url} aria-label="This page's link" onFocus={(e) => e.target.select()}
               className="min-w-0 flex-1 bg-transparent py-1 text-[12px] text-white/70 outline-none" />
        <button type="button" onClick={copy} aria-label="Copy link" title="Copy link"
                className="shrink-0 rounded-full p-1.5 text-white/70 hover:bg-white/10">
          {said === "done" ? <Check size={15} className="text-emerald-300" /> : <Copy size={15} />}
        </button>
        {typeof navigator.share === "function" && (
          <button type="button" aria-label="Share link" title="Share link"
                  onClick={async () => { try { await navigator.share({ title: "Music ConnectZ", url }); } catch { /* cancelled */ } }}
                  className="shrink-0 rounded-full p-1.5 text-white/70 hover:bg-white/10"><Share2 size={15} /></button>
        )}
      </div>
      {said && <p role="status" className="text-center text-[11px] text-white/60">{said === "done" ? "Link copied" : "Hold the link to copy it"}</p>}
    </div>
    </>
  );
}
