import { useEffect, useRef, useState } from "react";
import { Copy, Check } from "lucide-react";
import { copyText } from "../copyText.js";

// One copy control for anything a member may want to paste somewhere else. It is an icon at the top right, the way
// Grok puts its code copy there, and the words sit in a tooltip: on hover and keyboard focus, and on any device for the
// moment after a press, because a phone has no hover. Free, on the device, nothing is sent, and the tooltip says so.
// It reports the real outcome: "Copied" only when it did, and a sentence to select by hand when the browser would not.
const TIP = "Copy this text · free, nothing is sent";
const EMPTY = "Nothing to copy yet";
const FAILED = "This browser wouldn't copy — select the text and copy it by hand.";

export default function CopyButton({ text, title = TIP, size = 16 }) {
  const [state, setState] = useState("idle"); // idle | ok | failed
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const empty = !(typeof text === "function" ? true : String(text || "").trim());
  const tip = empty ? EMPTY : title;
  const press = async (e) => {
    e?.stopPropagation?.();
    const ok = await copyText(typeof text === "function" ? text() : text);
    setState(ok ? "ok" : "failed");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), ok ? 1500 : 4000);
  };
  const pinned = state !== "idle";
  const bubble = state === "ok" ? "Copied" : state === "failed" ? FAILED : tip;
  return (
    <span className="relative inline-flex">
      <button type="button" onClick={press} disabled={empty} aria-label={tip}
              className="peer inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mcz-cyan/70 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-white/60">
        {state === "ok"
          ? <Check size={size} className="text-emerald-300" aria-hidden="true" />
          : <Copy size={size} aria-hidden="true" />}
      </button>
      <span aria-hidden="true"
            className={`pointer-events-none absolute bottom-full right-0 z-20 mb-1.5 w-max max-w-[15rem] rounded-lg border border-white/25 bg-black/90 px-2.5 py-1.5 text-left text-xs leading-snug text-white shadow-lg transition-opacity ${pinned ? "opacity-100" : "opacity-0 peer-hover:opacity-100 peer-focus-visible:opacity-100"}`}>
        {bubble}
      </span>
      <span role="status" className="sr-only">{state === "ok" ? "Copied" : state === "failed" ? FAILED : ""}</span>
    </span>
  );
}

// A block of text with its Copy at the top right. Every block of Sentence ConnectZ text wears one, so the member never
// hunts for it. The icon is 32px and sits 8px from the top, so a block reserves `pt-10` and the words never sit under it.
export function CopyBlock({ text, className = "", children, title }) {
  return (
    <div className={`relative ${className}`}>
      <div className="absolute right-2 top-2 z-10">
        <CopyButton text={text} title={title} />
      </div>
      {children}
    </div>
  );
}
