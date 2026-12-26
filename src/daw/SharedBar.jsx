// The strip over a DAW when the open session is shared in a collab: whose turn it is, what happens to a change, and what to do next.
// And, over any other session, the way to put it in one.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { goToSpot } from "../goto.js";
import { coverLine, openDeals, others, size } from "../collabSpace.js";
import { Cover } from "../components/CollabSpace.jsx";
import { putSession, sizeToShare } from "./shared.js";

const B = "re-btn !w-auto px-3 py-1";

export function SharedBar({ s, onNewest, disabled }) {
  if (!s.info) return null;
  const who = s.turn?.holder?.username;
  return (
    <section className="re-card space-y-2 !p-3 text-xs" data-tour="daw-shared" aria-label="Shared session">
      <p className="text-sm text-white">🤝 <b>{s.info.name}</b> <span className="text-white/60">is shared in a collab.</span>{" "}
        <button type="button" className="text-mcz-cyan underline" onClick={() => goToSpot("collabz", "collabz-deals")}>Open CollabZ</button></p>
      <p className="text-white/75">
        {s.state === "mine" && <><span className="text-emerald-300">It's your turn.</span> Every change is saved for everybody a few seconds after you make it.{s.turn.wanted_by && <b className="text-mcz-gold"> @{s.turn.wanted_by} would like a turn.</b>}</>}
        {s.state === "theirs" && <><b className="text-white">@{who} is working on this.</b> Play it all you like. What you change stays on this device until it's your turn.</>}
        {s.state === "free" && <>Nobody is working on it. Take the turn and your changes are saved for everybody.</>}
        {s.state === "newer" && <>There's a newer version than the one open here.{who ? ` @${who} is working on it.` : ""}</>}
        {s.state === "offline" && <>Can't reach the collab right now. Keep going: your work is safe on this device and is sent when it can be.</>}
      </p>
      <div className="flex flex-wrap gap-2">
        {s.state === "mine" && <button type="button" className={B} disabled={s.busy || disabled || !s.unsent} onClick={s.saveNow}>💾 {s.unsent ? "Save for everyone now · free" : "Everything is saved"}</button>}
        {s.state === "mine" && <button type="button" className={B} disabled={s.busy || disabled} onClick={s.pass}>✅ I'm done, pass it on · free</button>}
        {s.state === "newer" && <button type="button" className={B} disabled={disabled} onClick={onNewest}>Open the newest · free</button>}
        {s.state === "free" && <button type="button" className={B} disabled={disabled} onClick={s.takeIt}>🎛️ Take the turn · free</button>}
        {(s.state === "theirs" || (s.state === "newer" && who)) && <button type="button" className={B} disabled={s.turn?.asked} onClick={s.ask}>{s.turn?.asked ? "Asked for a turn" : "🙋 Ask for a turn · free"}</button>}
        {s.unsent && s.state === "theirs" && <button type="button" className={B} disabled={s.busy || disabled} onClick={s.saveNow}>Save mine beside it · free</button>}
      </div>
      {s.msg && <p role="status" className="text-white/70">{s.msg}</p>}
    </section>
  );
}

/** "Work on it with someone": pick a collab, see whose storage it uses and how much, then it goes there. */
export function PutInCollab({ session, sessionId, flush, onPut, disabled }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [deals, setDeals] = useState(null);
  const [pick, setPick] = useState("");
  const [space, setSpace] = useState(null);
  const [mb, setMb] = useState(0);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { sizeToShare(session).then(setMb).catch(() => {}); api("/api/economy/collab/").then((d) => setDeals(openDeals(d.deals, user?.username))).catch((e) => setMsg(e.message)); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setSpace(null); if (pick) api(`/api/economy/collab/${pick}/space/`).then(setSpace).catch((e) => setMsg(e.message)); }, [pick]);
  const go = async () => {
    setBusy(true); setMsg("");
    try { await flush(); const r = await putSession(Number(pick), sessionId, (pct) => setMsg(`Sending it to the collab… ${pct}%. Keep this page open.`)); setOpen(false); setMsg(""); setPick(""); await onPut(r); }
    catch (e) { setMsg(e.message); } finally { setBusy(false); }
  };
  if (!open) return <button type="button" className={B} disabled={disabled} data-tour="daw-share-collab" onClick={() => setOpen(true)}
                            title="Puts a copy of this session in a collab you're on. One of you works on it at a time, and your own session stays as it is.">🤝 Work on it with someone</button>;
  return (
    <div className="re-card w-full space-y-2 !p-3 text-xs" data-tour="daw-share-collab">
      <p className="flex justify-between gap-2 text-sm font-semibold text-white">Work on it with someone <button type="button" className="text-xs font-normal text-white/60 underline" onClick={() => setOpen(false)}>Close</button></p>
      {deals && deals.length === 0 && <p className="text-white/70">You're not on a collab yet. <button type="button" className="text-mcz-cyan underline" onClick={() => goToSpot("collabz", "collabz-start")}>Start one in CollabZ</button>, then come back here.</p>}
      {deals?.length > 0 && (
        <select className="neon-input" value={pick} data-nomemo="true" aria-label="Which collab" onChange={(e) => setPick(e.target.value)}>
          <option value="">Which collab?</option>
          {deals.map((d) => <option key={d.id} value={d.id}>{d.title || "Untitled deal"} · {others(d, user?.username).map((u) => `@${u}`).join(", ")}</option>)}
        </select>
      )}
      {space && !space.open && <Cover dealId={pick} s={space} onState={setSpace} onErr={setMsg} />}
      {space?.open && (
        <>
          <p className="text-white/70">{coverLine(space.cover)} {space.note}</p>
          <button type="button" className={B} disabled={busy || disabled || mb > space.cover.room_mb} onClick={go}>
            <span>🤝 Put it there · free <span className="text-mcz-ember">−{size(mb)} of {space.cover.mine ? "your" : `@${space.cover.username}'s`} storage</span></span></button>
          {mb > space.cover.room_mb && <p className="text-mcz-ember">There's {size(space.cover.room_mb)} left for this collab. {space.cover.mine ? "You can" : `@${space.cover.username} can`} raise the limit in CollabZ.</p>}
        </>
      )}
      {msg && <p role="status" className="text-mcz-gold">{msg}</p>}
    </div>
  );
}
