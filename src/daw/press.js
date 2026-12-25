// One press is one step of Undo: everything a finger, the mouse or a key does before it is let go comes back together. A dragged fader changes the
// session dozens of times on the way, and how many steps are kept is the plan's, so a single drag used to use up every step a member had.
//
// Pure (the clock and the events are handed in) and tested.
export const SETTLE_MS = 400;       // an edit this soon after the last one of the same press still belongs to it: a slider's final value arrives after the finger is up
export const TYPING_MS = 1000;      // keys pressed one after another in the same box, or on the same slider, are one press

export function presses(clock = () => performance.now()) {
  let id = 0, down = false, key = { on: null, at: -Infinity }, last = { id: -1, at: 0 };
  return {
    /** A press begins. `on` is the box or slider a key was pressed in (null for anything else, and for a finger or the mouse). */
    start(on = null) {
      const now = clock(), more = on && key.on === on && now - key.at < TYPING_MS;
      key = { on, at: now }; down = true;
      if (!more) id++;
    },
    end() { down = false; },
    /** Called for every edit: does it belong to the step that the last one began? */
    joins() {
      const now = clock(), same = last.id === id && (down || now - last.at < SETTLE_MS || (key.on && now - key.at < TYPING_MS));
      last = { id, at: now };
      return !!same;
    },
    /** After an Undo or a Redo the next edit is a step of its own. */
    forget() { last = { id: -1, at: 0 }; },
  };
}

/** Listen for presses on a page. -> stop() */
export function watchPresses(p, w = window) {
  const box = (el) => (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) ? el : null);
  const start = (e) => { if (e.type === "keydown") { if (!e.repeat) p.start(box(e.target)); } else p.start(); }, end = () => p.end();
  const on = [["pointerdown", start], ["keydown", start], ["pointerup", end], ["pointercancel", end], ["keyup", end], ["blur", end]];
  for (const [k, f] of on) w.addEventListener(k, f, true);
  return () => { for (const [k, f] of on) w.removeEventListener(k, f, true); };
}
