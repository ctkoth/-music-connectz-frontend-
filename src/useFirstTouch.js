import { useEffect, useRef } from "react";

const KINDS = { pointerdown: "tap", touchstart: "tap", scroll: "scroll", keydown: "key" };

/** `fn(how)` once a visit, the first time a real finger, wheel or key touches the page. `isTrusted` is false for an event a script made. */
export function useFirstTouch(fn, ready = true) {
  const call = useRef(fn);
  useEffect(() => { call.current = fn; });
  useEffect(() => {
    if (!ready) return undefined;
    const stop = () => Object.keys(KINDS).forEach((k) => window.removeEventListener(k, on, true));
    function on(e) {
      if (!e.isTrusted) return;
      stop();
      call.current(KINDS[e.type]);
    }
    Object.keys(KINDS).forEach((k) => window.addEventListener(k, on, { capture: true, passive: true }));
    return stop;
  }, [ready]);
}
