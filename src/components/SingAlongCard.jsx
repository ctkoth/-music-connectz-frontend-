// The closed door to Sing along, on SingZ. The practice tool itself loads when it is opened, so a member who came to record a take
// (or anybody on another instrument, which shares this screen's code) never downloads it.
import { Suspense, lazy, useState } from "react";
import { Loader2 } from "lucide-react";
import { lazyRoute } from "../chunkError.js";

const SingAlong = lazy(lazyRoute(() => import("./SingAlong.jsx")));

export default function SingAlongCard({ appKey }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="neon-frame p-4" data-tour={`${appKey}-singalong`} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer font-display text-lg font-extrabold text-mcz-cyan">🎶 Sing along <span className="font-sans text-xs font-normal text-white/60">— follow a melody and see your pitch on it · free</span></summary>
      {open && <div className="mt-3"><Suspense fallback={<p className="text-xs text-white/50"><Loader2 size={13} className="mr-1 inline animate-spin" />Opening…</p>}><SingAlong appKey={appKey} /></Suspense></div>}
    </details>
  );
}
