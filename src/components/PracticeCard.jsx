// The closed door to a coach's own on-device tool. The tool loads when the card is opened, so a member who came to record a take (or
// anybody on another instrument, which shares this screen's code) never downloads it.
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { lazyRoute } from "../chunkError.js";
import { whenHanded } from "../handoff.js";

const TOOLS = {
  singz: { tour: "singz-singalong", title: "🎶 Sing along", line: "follow a melody and see your pitch on it", El: lazy(lazyRoute(() => import("./SingAlong.jsx"))) },
  rapz: { tour: "rapz-ridethebeat", title: "🥁 Ride the beat", line: "rap over a beat and see where every syllable landed", takes: "ridethebeat", El: lazy(lazyRoute(() => import("./RideTheBeat.jsx"))) },
  // `takes`: another part of the screen can hand this one something, which opens it.
  songz: { tour: "songz-songmap", title: "🗺️ Song map", line: "see what comes back, cut the clip, hear it opened another way", takes: "songmap", El: lazy(lazyRoute(() => import("./SongMap.jsx"))) },
};

export default function PracticeCard({ appKey }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const tool = TOOLS[appKey], takes = tool?.takes;
  useEffect(() => (takes ? whenHanded(takes, () => { if (box.current) box.current.open = true; setOpen(true); }) : undefined), [takes]);
  if (!tool) return null;
  return (
    <details ref={box} className="neon-frame p-4" data-tour={tool.tour} onToggle={(e) => { if (e.target === e.currentTarget) setOpen(e.currentTarget.open); }}>
      <summary className="cursor-pointer font-display text-lg font-extrabold text-mcz-cyan">{tool.title} <span className="font-sans text-xs font-normal text-white/60">— {tool.line} · free</span></summary>
      {open && <div className="mt-3"><Suspense fallback={<p className="text-xs text-white/50"><Loader2 size={13} className="mr-1 inline animate-spin" />Opening…</p>}><tool.El appKey={appKey} /></Suspense></div>}
    </details>
  );
}
