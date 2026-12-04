import { useEffect, useRef, useState } from "react";
import { Copy, Check } from "lucide-react";
import { copyText } from "../copyText.js";

// One copy control for anything a member may want to paste somewhere else. Free, on the
// device, nothing is sent. It reports the real outcome: "Copied" only when it did, and
// a sentence to select by hand when the browser would not allow it.
export default function CopyButton({ text, label = "Copy", className = "re-btn !w-auto px-4", size = 14, title }) {
  const [state, setState] = useState("idle"); // idle | ok | failed
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const press = async (e) => {
    e?.stopPropagation?.();
    const ok = await copyText(typeof text === "function" ? text() : text);
    setState(ok ? "ok" : "failed");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), ok ? 1500 : 4000);
  };
  const empty = !(typeof text === "function" ? true : String(text || "").trim());
  return (
    <>
      <button type="button" className={className} onClick={press} disabled={empty}
              title={title || "Copy this text · free, nothing is sent"} aria-live="polite">
        {state === "ok" ? <Check size={size} /> : <Copy size={size} />}{" "}
        {state === "ok" ? "Copied" : label}
      </button>
      {state === "failed" && (
        <span role="status" className="text-[11px] text-mcz-ember">
          This browser wouldn't copy — select the text and copy it by hand.
        </span>
      )}
    </>
  );
}

// A block of text with its Copy at the top right. Every block of Sentence ConnectZ text wears one, so the member
// never hunts for it. The block reserves room for the button (`pt-9`) so it never sits over the words.
export function CopyBlock({ text, className = "", children, label = "Copy" }) {
  return (
    <div className={`relative ${className}`}>
      <div className="absolute right-2 top-2 z-10 flex flex-col items-end gap-1">
        <CopyButton text={text} label={label}
                    className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-black/50 px-2 py-1 text-[11px] text-white/80 hover:border-white/50 hover:text-white"
                    size={12} />
      </div>
      {children}
    </div>
  );
}
