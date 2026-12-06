import { useState } from "react";
import { Info, X } from "lucide-react";
import { markSeen, readSeen } from "../appAbout.js";
import { aboutInVoice } from "../appAboutVoice.js";
import { useVoice } from "../voice.js";

// The card at the top of an app that says what it is. Read from `appAbout.js` and nothing else, and it decides nothing:
// it never gates an app, never charges, and a missing description simply draws nothing. After it has been read it
// folds to one quiet line ("What is this?") instead of greeting a member on every open for ever.
export default function AppIntro({ tab, label, onOpen, labelOf }) {
  const voice = useVoice();
  const about = aboutInVoice(tab, voice);
  const storage = typeof window !== "undefined" ? window.localStorage : null;
  const [seen, setSeen] = useState(() => readSeen(storage));
  const [forced, setForced] = useState(null);   // the tab the member re-opened it for
  if (!about) return null;
  const open = forced === tab || !seen.includes(tab);
  if (!open) {
    return (
      <button type="button" onClick={() => setForced(tab)} data-app-intro-toggle
              className="mb-2 inline-flex items-center gap-1 text-[11px] text-white/50 hover:text-white">
        <Info size={12} /> What is {label || "this"}?
      </button>
    );
  }
  const close = () => { setSeen(markSeen(storage, tab)); setForced(null); };
  return (
    <section data-app-intro={tab} aria-label={`What ${label || "this app"} is`}
             className="mb-3 space-y-1.5 rounded-xl border border-mcz-cyan/25 bg-mcz-cyan/[0.04] p-3 text-[12px] leading-relaxed text-white/75">
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1"><b className="text-white">What it is · </b>{about.does}</p>
        <button type="button" onClick={close} aria-label="Got it, hide this" className="shrink-0 rounded p-1 text-white/50 hover:bg-white/10 hover:text-white">
          <X size={14} />
        </button>
      </div>
      <p><b className="text-white">You get · </b>{about.gets}</p>
      <p><b className="text-white">Cost · </b>{about.cost}</p>
      {about.note && <p className="text-mcz-gold">{about.note}</p>}
      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
        <span className="text-white/50">Next:</span>
        {about.next.map((k) => (
          <button key={k} type="button" onClick={() => onOpen(k)}
                  className="rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white/80 hover:border-white/40">
            {labelOf(k) || k}
          </button>
        ))}
        <button type="button" onClick={close} className="ml-auto text-[11px] text-white/50 underline hover:text-white">Got it</button>
      </div>
    </section>
  );
}
