// LessonZ: watch a recorded lesson, book a live one, or teach.
//
// Prices, open times, what is held and who may press what are the server's (apps/lessonz). The pieces are in components/lessonz/.
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { IconImg } from "../IconImg.jsx";
import { onSpot } from "../goto.js";
import { onHandoff } from "../handoff.js";
import { waitingOnMe } from "../lessons.js";
import Live from "../components/lessonz/Live.jsx";
import Mine from "../components/lessonz/Mine.jsx";
import Teach from "../components/lessonz/Teach.jsx";
import Watch, { Lesson } from "../components/lessonz/Watch.jsx";
import { Failed } from "../components/lessonz/bits.jsx";

const VIEWS = [["watch", "Watch"], ["live", "Live"], ["mine", "My lessons"], ["teach", "Teach"]];
const SPOT = { "lessonz-browse": "live", "lessonz-bookings": "mine", "lessonz-teach": "teach" };
const ANCHOR = Object.fromEntries(Object.entries(SPOT).map(([a, v]) => [v, a]));

export default function LessonZ() {
  const { user } = useAuth(), { search } = useLocation();
  const [meta, setMeta] = useState(null), [err, setErr] = useState(null), [view, setView] = useState("watch"), [lesson, setLesson] = useState(null), [offer, setOffer] = useState(null), [note, setNote] = useState("");
  const [data, setData] = useState(null), [dataErr, setDataErr] = useState(null);
  const load = () => api("/api/lessonz/meta/").then((d) => { setMeta(d); setErr(null); }).catch(setErr);
  const book = useCallback(() => api("/api/lessonz/bookings/").then((d) => { setData(d); setDataErr(null); }).catch(setDataErr), []);
  useEffect(() => { load(); }, []);
  // Booking is for checked adults; everybody else has none, and asking would only be refused.
  useEffect(() => { if (meta?.verified) book(); else if (meta) setData({ as_student: [], as_teacher: [] }); }, [meta, book]);
  const go = (v) => { setNote(""); setLesson(null); setOffer(null); setView(v); };
  useEffect(() => onSpot("lessonz", (t) => SPOT[t] && go(SPOT[t])), []);
  useEffect(() => onHandoff("lessonz", (p) => { if (p.lesson) { go("watch"); setLesson(p.lesson); } else if (p.offer) { go("live"); setOffer(p.offer); } }), []);
  useEffect(() => {
    const q = new URLSearchParams(search), c = q.get("c"), o = q.get("o"), how = q.get("checkout");
    if (/^\d+$/.test(c || "")) { go("watch"); setLesson(Number(c)); } else if (/^\d+$/.test(o || "")) { go("live"); setOffer(Number(o)); }
    if (how === "success") setNote("Payment received. Your balance updates in a few seconds.");
    else if (how === "cancel") setNote("Nothing was charged.");
    if (how) window.history.replaceState(window.history.state, "", window.location.pathname);
  }, [search]);
  const waiting = data ? waitingOnMe([...data.as_student, ...data.as_teacher]) : 0;
  // To this app's own top, not the page's: on a phone the page has a screenful above it, and the lesson opened out of sight.
  const tabs = useRef(null), up = () => setTimeout(() => tabs.current?.scrollIntoView({ block: "start" }), 0);
  const booked = () => { book(); go("mine"); setNote("Asked. You'll be told when they answer."); up(); };
  const top = (fn) => (id) => { fn(id); up(); };
  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4">
      <header className="flex items-center gap-3">
        <IconImg icon="lessonz.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24" />
        <div><h2 className="sr-only">LessonZ</h2><p className="text-sm text-white/70">Learn it from somebody who can do it. Watch at your own pace, or book them live.</p></div>
      </header>
      <div ref={tabs} className="flex scroll-mt-28 gap-1 overflow-x-auto border-b border-white/15" role="tablist" aria-label="LessonZ">
        {VIEWS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={view === k} data-tour={ANCHOR[k]} onClick={() => go(k)} className={`min-h-[44px] shrink-0 border-b-2 px-3 text-sm ${view === k ? "border-mcz-gold font-semibold text-white" : "border-transparent text-white/65 hover:text-white"}`}>{l}{k === "mine" && waiting > 0 && <span className="ml-1.5 rounded-full bg-mcz-gold px-1.5 text-xs font-bold text-black" aria-label={`${waiting} waiting on you`}>{waiting}</span>}</button>)}
      </div>
      {note && <p role="status" className="text-sm text-emerald-300">{note}</p>}
      {!meta && (err ? <Failed err={err} onAgain={load} /> : <p className="text-sm text-white/60"><Loader2 size={14} className="mr-1 inline animate-spin" />Loading…</p>)}
      {meta && lesson && <Lesson key={lesson} id={lesson} skills={meta.skills} onBack={() => setLesson(null)} />}
      {meta && !lesson && <>
        {view === "watch" && <Watch skills={meta.skills} onOpen={top(setLesson)} onTeach={() => go("teach")} />}
        {view === "live" && <Live meta={meta} open={offer} onOpen={top(setOffer)} onBooked={booked} onTeach={() => go("teach")} onWatch={() => go("watch")} />}
        {view === "mine" && <Mine meta={meta} data={data} err={dataErr} load={book} onOpen={top(setLesson)} onFind={() => go("watch")} />}
        {view === "teach" && <Teach meta={meta} owner={!!user?.is_owner} onOpen={top(setLesson)} onTurn={up} />}
      </>}
    </div>
  );
}
