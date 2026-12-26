// The screens before sign-in have nothing to lose, so they don't ask: when a newer version is out, they load it by themselves. An app left
// open keeps the page it opened with, and a fix to signing in never reached the phones it was for. (Signed in, UpdateNotice asks.)
import { useEffect } from "react";
import { VERSION, newerBuild } from "./version.js";

const KEY = "mcz_fresh_reload";
/** Reload? Only for a real newer build, with nothing typed, and once for each build, so a host that is slow to agree can't loop. */
export const shouldRefresh = (running, remote, typed, last) => !typed && !!newerBuild(running, remote) && last !== remote.commit;

export function useFreshPage() {
  useEffect(() => {
    let dead = false;
    const check = async () => {
      try {
        const remote = await (await fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" })).json();
        const typed = [...document.querySelectorAll("input, textarea")].some((i) => !["checkbox", "radio", "hidden"].includes(i.type) && i.value);
        if (dead || !shouldRefresh(VERSION, remote, typed, sessionStorage.getItem(KEY))) return;
        sessionStorage.setItem(KEY, remote.commit);
        window.location.reload();
      } catch { /* offline, or storage blocked: stay as it is */ }
    };
    check();
    // Coming back from Google also lands here; that sign-in gets to finish first.
    let wait = 0;
    const back = () => { clearTimeout(wait); if (document.visibilityState === "visible") wait = setTimeout(check, 1500); };
    document.addEventListener("visibilitychange", back);
    return () => { dead = true; clearTimeout(wait); document.removeEventListener("visibilitychange", back); };
  }, []);
}
