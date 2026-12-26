// Recent sessions, at the top of every DAW and of DawZ: every session you have, whichever DAW it was made in and whichever device
// it was last opened on, last used first. The account is what makes it the same list everywhere (cloud.js); a session that is only
// on this device says so and says what keeping it on the account would take.
import { useCallback, useEffect, useRef, useState } from "react";
import { IconImg } from "../IconImg.jsx";
import { handOff } from "../handoff.js";
import { listSessions, loadSession } from "./store.js";
import { autoAccountOn, listCloud, onMeteredData, sizeToSend, syncSession } from "./cloud.js";
import { leftBehind, mb, mergeLists, usedLine } from "./cloudList.js";

export const DAW_NAMES = { arsenal: "⚔️ Arsenal", azrael: "☠️ Azrael", intuition: "💭 Intuition", formulawon: "🚦 FormulaWon", fruitymobius: "Fruity Möbius", witchcraft: "🔮 Witchcraft", trumptoupee: "🤵🏼‍♂️ Trump Toupee", studiodragon: "🐉 Studio Dragon" };
const DAW_ICONS = { arsenal: "arsenal.png", azrael: "azrael.png", intuition: "intuition.png", formulawon: "dawz_formulawon.png", fruitymobius: "fruity_mobius.png", witchcraft: "witchcraft.png", trumptoupee: "trump_toupee.png", studiodragon: "studiodragon.png" };
const SHOWN = 4;

/** "Put it on my other devices": what it takes is on the button before it is pressed. */
function KeepButton({ r, onKept, disabled }) {
  const [bytes, setBytes] = useState(null);
  const [state, setState] = useState("");
  const [pct, setPct] = useState(0);
  useEffect(() => {
    let live = true;
    loadSession(r.id).then((row) => sizeToSend(row?.session, row?.cloud?.audio)).then((n) => live && setBytes(n)).catch(() => {});
    return () => { live = false; };
  }, [r.id]);
  const keep = async () => {
    setState("busy");
    try { await syncSession(r.id, setPct); setState(""); onKept?.(); } catch (e) { setState(e.message); }
  };
  if (bytes == null) return null;
  return (
    <>
      <button type="button" disabled={disabled || state === "busy"} onClick={keep} className="mt-1 text-left text-[11px] text-mcz-cyan underline disabled:opacity-50">
        {state === "busy" ? `Sending it to your account… ${pct}%. Keep this page open.` : <>Put it on my other devices <span className="text-mcz-ember">−{mb(bytes)} MB storage</span></>}
      </button>
      {state && state !== "busy" && <p role="status" className="text-[11px] text-mcz-ember">{state}</p>}
    </>
  );
}

const tried = new Set();      // once a visit: one the account refused isn't sent again and again

/** Sends what only this device has, one session at a time. `now` is the one going up, `why` what the account said to the ones it refused. */
function useLeftBehind(rows, { listErr, currentId, disabled, onKept }) {
  const [now, setNow] = useState("");
  const [why, setWhy] = useState({});
  const [pct, setPct] = useState(0);
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  useEffect(() => {
    if (now || disabled || listErr || !autoAccountOn() || onMeteredData()) return undefined;
    const id = leftBehind(rows, currentId).find((x) => !tried.has(x));
    if (!id) return undefined;
    const t = setTimeout(async () => {                       // a moment after opening, so it never slows the session being opened
      tried.add(id); setPct(0); setNow(id);
      try { await syncSession(id, (n) => live.current && setPct(n)); if (live.current) await onKept?.(); } catch (e) { if (live.current) setWhy((w) => ({ ...w, [id]: e.message })); }
      if (live.current) setNow("");
    }, 1500);
    return () => clearTimeout(t);
  }, [rows, now, disabled, listErr, currentId, onKept]);
  return { now, why, pct };
}

export default function RecentSessions({ rows, listErr, currentId = "", disabled = false, onOpen, onKept }) {
  const [all, setAll] = useState(false);
  const { now, why, pct } = useLeftBehind(rows, { listErr, currentId, disabled, onKept });
  if (!rows.length) return null;
  const shown = all ? rows : rows.slice(0, SHOWN);
  return (
    <section className="re-card !p-3" data-tour="daw-recent" aria-label="Recent sessions">
      <h3 className="text-sm font-bold text-white">🕘 Recent sessions <span className="text-xs font-normal text-white/55">from every device you sign in on</span></h3>
      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
        {shown.map((r) => {
          const here = r.id === currentId, newer = r.remote === "newer";
          return (
            <li key={r.id} className={`rounded-xl border px-2 py-1.5 ${here ? "border-mcz-cyan/60 bg-mcz-cyan/5" : "border-white/10 bg-white/[0.03]"}`}>
              <button type="button" disabled={disabled || (here && !newer)} onClick={() => onOpen(r)} className="flex min-h-[44px] w-full items-center gap-2 text-left disabled:cursor-default">
                <IconImg icon={DAW_ICONS[r.app]} alt="" className="h-9 w-9 shrink-0 rounded-lg object-cover" fallback={<span className="text-2xl">🎛️</span>} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-white">{r.name || "Untitled session"}</span>
                  <span className="block text-[11px] leading-snug text-white/60">
                    {(DAW_NAMES[r.app] || r.app).replace(/^\P{L}+/u, "")} · {usedLine(r)}
                    {here && !newer && <span className="text-mcz-cyan"> · open now</span>}
                    {newer && <span className="text-mcz-gold"> · {here ? "newer copy on your account, tap to open it" : "newer on your account"}</span>}
                  </span>
                </span>
              </button>
              {r.shared && <p className="text-[11px] text-white/60">🤝 Shared in a collab</p>}
              {!r.cloud && !r.shared && !here && (now === r.id
                ? <p role="status" className="text-[11px] text-mcz-cyan">Sending it to your account… {pct}%. Your other devices get it when it's done; if you leave, it carries on next time.</p>
                : <>
                    <KeepButton r={r} onKept={onKept} disabled={disabled} />
                    <p className="text-[11px] text-white/50">Only on this device{why[r.id] ? `. Your account said: ${why[r.id]}` : ""}</p>
                  </>)}
            </li>
          );
        })}
      </ul>
      {rows.length > SHOWN && (
        <button type="button" className="mt-2 text-xs text-mcz-cyan underline" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${rows.length}`}</button>
      )}
      <details className="mt-2 text-[11px] text-white/60">
        <summary className="cursor-pointer text-mcz-cyan">Missing one from another device?</summary>
        <p className="mt-1">It hasn't left the device you made it on yet. On that device, open DawZ in the same browser (or in the Windows app, if you made it there) and leave it open for a minute. Every session with sound in it is sent to your account by itself, using your storage, and shows up here.</p>
      </details>
      {listErr && <p className="mt-1 text-[11px] text-mcz-gold" role="status">Your account didn't answer, so this is only what's on this device.</p>}
    </section>
  );
}

/** The same list on the DawZ screen, where no session is open. */
export function DawRecents() {
  const [rows, setRows] = useState([]);
  const [listErr, setListErr] = useState(false);
  const load = useCallback(async () => {
    const local = await listSessions().catch(() => []);
    let failed = false;
    const remote = await listCloud().catch(() => { failed = true; return []; });
    setRows(mergeLists(local, remote)); setListErr(failed);
  }, []);
  useEffect(() => { load(); }, [load]);
  return <RecentSessions rows={rows} listErr={listErr} onKept={load} onOpen={(r) => handOff(r.app, "", { sessionId: r.id })} />;
}
