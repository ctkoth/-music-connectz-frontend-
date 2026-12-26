// Recent sessions, at the top of every DAW and of DawZ: every session you have, whichever DAW it was made in and whichever device
// it was last opened on, last used first. The account is what makes it the same list everywhere (cloud.js); a session that is only
// on this device says so and says what keeping it on the account would take.
import { useCallback, useEffect, useState } from "react";
import { IconImg } from "../IconImg.jsx";
import { handOff } from "../handoff.js";
import { listSessions, loadSession } from "./store.js";
import { listCloud, sizeToSend, syncSession } from "./cloud.js";
import { mb, mergeLists, usedLine } from "./cloudList.js";

export const DAW_NAMES = { arsenal: "⚔️ Arsenal", azrael: "☠️ Azrael", intuition: "💭 Intuition", formulawon: "🚦 FormulaWon", fruitymobius: "Fruity Möbius", witchcraft: "🔮 Witchcraft", trumptoupee: "🤵🏼‍♂️ Trump Toupee", studiodragon: "🐉 Studio Dragon" };
const DAW_ICONS = { arsenal: "arsenal.png", azrael: "azrael.png", intuition: "intuition.png", formulawon: "dawz_formulawon.png", fruitymobius: "fruity_mobius.png", witchcraft: "witchcraft.png", trumptoupee: "trump_toupee.png", studiodragon: "studiodragon.png" };
const SHOWN = 4;

/** "Put it on my other devices": what it takes is on the button before it is pressed. */
function KeepButton({ r, onKept, disabled }) {
  const [bytes, setBytes] = useState(null);
  const [state, setState] = useState("");
  useEffect(() => {
    let live = true;
    loadSession(r.id).then((row) => sizeToSend(row?.session, row?.cloud?.audio)).then((n) => live && setBytes(n)).catch(() => {});
    return () => { live = false; };
  }, [r.id]);
  const keep = async () => {
    setState("busy");
    try { await syncSession(r.id); setState(""); onKept?.(); } catch (e) { setState(e.message); }
  };
  if (bytes == null) return null;
  return (
    <>
      <button type="button" disabled={disabled || state === "busy"} onClick={keep} className="mt-1 text-left text-[11px] text-mcz-cyan underline disabled:opacity-50">
        {state === "busy" ? "Sending it to your account…" : <>Put it on my other devices <span className="text-mcz-ember">−{mb(bytes)} MB storage</span></>}
      </button>
      {state && state !== "busy" && <p role="status" className="text-[11px] text-mcz-ember">{state}</p>}
    </>
  );
}

export default function RecentSessions({ rows, listErr, currentId = "", disabled = false, onOpen, onKept }) {
  const [all, setAll] = useState(false);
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
              {!r.cloud && !here && <KeepButton r={r} onKept={onKept} disabled={disabled} />}
              {!r.cloud && !here && <p className="text-[11px] text-white/50">Only on this device</p>}
            </li>
          );
        })}
      </ul>
      {rows.length > SHOWN && (
        <button type="button" className="mt-2 text-xs text-mcz-cyan underline" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${rows.length}`}</button>
      )}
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
