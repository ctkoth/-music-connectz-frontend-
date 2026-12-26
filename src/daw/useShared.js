// The live half of a shared session in a DAW: taking the turn when it opens, saying "still here", sending each change, and passing it on.
import { useCallback, useEffect, useRef, useState } from "react";
import { loadSession } from "./store.js";
import { barState } from "../collabSpace.js";
import { saveShared, turn as say, unsentIn } from "./shared.js";

const QUIET_MS = 6000, BEAT_MS = 60000;

/** `info` is the row's `shared` for the session that is open (null for any other). `edited` changes with every edit. */
export function useShared(sessionId, edited, isOpened) {
  const [info, setInfo] = useState(null);
  const [turn, setTurn] = useState(null);
  const [unsent, setUnsent] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const live = useRef(null);                                   // the file this screen is on now, so a late answer about another is dropped
  const done = useRef(false);                                  // passed on by hand: the turn isn't taken back by itself
  const deal = info?.deal, file = info?.file;

  const save = useCallback(async (id) => {
    setBusy(true);
    try {
      const r = await saveShared(id, (pct) => setMsg(`Sending the new sounds… ${pct}%`));
      setInfo((x) => (x && x.deal === r.shared.deal ? r.shared : x));
      setUnsent(unsentIn(await loadSession(id)));
      setMsg(r.own ? `Somebody else had saved since, so yours is kept beside it as “${r.name}”. Nothing was overwritten.`
        : `Saved for everyone · ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}${r.missing ? `. ${r.missing} sound${r.missing === 1 ? " isn't" : "s aren't"} on this device, so ${r.missing === 1 ? "it" : "they"} didn't go.` : ""}`);
      return true;
    } catch (e) { setMsg(`Not sent yet: ${e.message} It's safe on this device.`); return false; } finally { setBusy(false); }
  }, []);

  const speak = useCallback(async (what) => {
    try { const t = await say(deal, file, what); if (live.current === file) { setTurn(t); if (what === "ask") setMsg("Asked. You'll be told when it's your turn."); } return t; }
    catch (e) {
      if (live.current !== file) return null;
      if (e.status === 409 && e.data?.holder) { const t = await say(deal, file, "keep").catch(() => null); setTurn(t); } else if (e.status) setMsg(e.message); else setTurn(null);
      return null;
    }
  }, [deal, file]);

  useEffect(() => {
    if (!file) { live.current = null; setTurn(null); setMsg(""); return undefined; }
    live.current = file; done.current = false;
    loadSession(sessionId).then((r) => setUnsent(unsentIn(r))).catch(() => {});
    speak("take");
    const t = setInterval(() => speak("keep"), BEAT_MS);
    const id = sessionId;
    return () => {                                             // leaving: what's left is sent, then the turn is passed on
      clearInterval(t); live.current = null;
      if (done.current) return;
      setTimeout(async () => {
        const row = await loadSession(id).catch(() => null);
        const held = await say(deal, file, "keep").catch(() => null);
        if (held?.holder?.mine && unsentIn(row)) await saveShared(id).catch(() => {});
        if (held?.holder?.mine) say(deal, file, "give").catch(() => {});
      }, 400);                                                 // after the device's own save has landed
    };
  }, [deal, file, sessionId]); // eslint-disable-line react-hooks/exhaustive-deps

  const mine = !!turn?.holder?.mine;
  useEffect(() => {
    if (!file || isOpened(edited)) return undefined;
    setUnsent(true);
    if (!mine) return undefined;
    const t = setTimeout(() => save(sessionId), QUIET_MS);
    return () => clearTimeout(t);
  }, [edited, file, mine, sessionId]); // eslint-disable-line react-hooks/exhaustive-deps

  const pass = async () => { if (unsent && !(await save(sessionId))) return; done.current = true; await speak("give"); setMsg("Passed on. You can still listen."); };
  const takeIt = () => { done.current = false; return speak("take"); };
  return { info, setInfo, turn, unsent, msg, busy, state: info ? barState({ turn, rev: info.rev, unsent }) : "", pass, takeIt, ask: () => speak("ask"), saveNow: () => save(sessionId) };
}
