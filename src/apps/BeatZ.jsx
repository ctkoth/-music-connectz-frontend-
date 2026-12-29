// BeatZ: producers license beats to artists, in real money (💵), and artists find them.
//
// What anybody hears is a tagged preview; the files people pay for are only ever in Licensed, for whoever holds the license. Prices,
// limits, the fee, the agreement and every refusal are the server's (beatz.py). The pieces are in components/beatz/.
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "../auth/AuthContext.jsx";
import { onHandoff } from "../handoff.js";
import { MONEY } from "../resources.js";
import { IconImg } from "../IconImg.jsx";
import Browse from "../components/beatz/Browse.jsx";
import Licensed from "../components/beatz/Licensed.jsx";
import MyBeats from "../components/beatz/MyBeats.jsx";
import Offers from "../components/beatz/Offers.jsx";
import SellBeat from "../components/beatz/SellBeat.jsx";

const VIEWS = [["browse", "Browse"], ["licensed", "Licensed"], ["offers", "Offers"], ["mine", "My beats"]];

export default function BeatZ() {
  const { user } = useAuth();
  const { search } = useLocation();
  const [link] = useState(() => { const p = new URLSearchParams(search), b = p.get("b"), by = p.get("by"); return { one: /^\d+$/.test(b || "") ? b : null, by: /^[\w.-]{1,150}$/.test(by || "") ? by : "" }; });
  const [view, setView] = useState("browse"), [meta, setMeta] = useState(null), [edit, setEdit] = useState(null), [fresh, setFresh] = useState(0), [note, setNote] = useState("");
  // A notice about a sale or an offer opens on that list; "sell a beat" elsewhere opens the form.
  useEffect(() => onHandoff("beatz", (p) => { if (["licensed", "offers", "mine", "sell"].includes(p?.view)) setView(p.view); }), []);
  useEffect(() => {
    // Back from the card page. The money lands when the card company tells the server, a moment after the page does.
    const how = new URLSearchParams(search).get("checkout");
    if (how === "success") setNote("Payment received. Your balance updates in a few seconds, then you can license the beat.");
    else if (how === "cancel") setNote("Nothing was charged.");
    if (how) window.history.replaceState(window.history.state, "", window.location.pathname);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (v) => { setNote(""); setEdit(null); setView(v); };
  const bump = () => setFresh((n) => n + 1);
  const form = view === "sell" || edit;
  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4">
      <header className="flex items-center gap-3">
        <IconImg icon="beatz.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24" />
        <div>
          <h2 className="sr-only">BeatZ</h2>
          <p className="text-sm text-white/60">Find a beat for your next song, or sell your own for {MONEY}.</p>
        </div>
      </header>
      <div className="flex gap-1 overflow-x-auto border-b border-white/15" role="tablist" aria-label="BeatZ">
        {VIEWS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={!edit && (view === k || (view === "sell" && k === "mine"))} data-tour={k === "mine" ? "beatz-mine" : undefined} onClick={() => go(k)}
          className={`min-h-[44px] shrink-0 border-b-2 px-3 text-sm ${view === k || (view === "sell" && k === "mine") ? "border-mcz-cyan font-semibold text-white" : "border-transparent text-white/65 hover:text-white"}`}>{l}</button>)}
      </div>
      {note && <p role="status" className="text-sm text-emerald-300">{note}</p>}
      {/* Browse stays mounted: it holds the search, and it is where the licenses and limits the other screens need come from. */}
      <div hidden={view !== "browse"}><Browse meta={meta} onMeta={setMeta} one={link.one} by={link.by} onLicensed={bump} onSell={() => go("sell")} /></div>
      {view === "licensed" && <Licensed fresh={fresh} onBrowse={() => go("browse")} />}
      {view === "offers" && <Offers onBought={() => { bump(); go("licensed"); }} />}
      {view === "mine" && !edit && meta && <MyBeats meta={meta} me={user?.username} fresh={fresh} onEdit={(b) => { setNote(""); setEdit(b); }} onSell={() => go("sell")} />}
      {form && meta && <SellBeat key={edit?.id || "new"} meta={meta} beat={edit} onCancel={() => go("mine")} onDone={(b) => { bump(); go("mine"); setNote(`“${b.title}” is on sale.`); }} />}
      {view !== "browse" && !meta && <p className="text-sm text-white/60"><Loader2 size={14} className="mr-1 inline animate-spin" />Loading…</p>}
    </div>
  );
}
