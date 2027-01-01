import { playSound } from "./sound.js";
// Send someone to the exact control a task is completed on.
//
// Switching tabs alone drops you at the top of an app and leaves you to hunt
// for the field OnboardZ just told you about. These helpers switch tabs AND
// land on the control: they wait for it to mount (the destination renders a
// beat after the tab change), scroll it into view, and flash a ring around it
// so there is no ambiguity about which thing was meant.
//
// Targets are the same data-tour="…" anchors the guided tour spotlights, so
// one anchor serves both and neither can drift from the other.

export const goToTab = (key) =>
  window.dispatchEvent(new CustomEvent("mcz-goto-tab", { detail: key }));

// A member's name/avatar shown anywhere in the app is never a dead end — this
// opens the same MemberProfile modal CommunityBar's online list uses, from
// wherever a username shows up (a post's author, a battle opponent, a
// comment, a collab partner…), without every one of those screens needing its
// own copy of the modal or a prop threaded down from App.jsx.
//
// Same event MentionParser's `goToProfile` dispatches for an @mention
// (`mcz-goto-profile`) — one wire for "open this member", not two. Use this
// helper rather than dispatching the event directly, so a future rename only
// happens here.
export const openMember = (username) =>
  username && window.dispatchEvent(new CustomEvent("mcz-goto-profile", { detail: username }));

const FLASH_MS = 2200;

/** Scroll to a data-tour anchor and flash it. Resolves false if it never mounts.
 *
 * A tab switch scrolls the page to the top, smoothly, and that scroll is still
 * running when a target that was already mounted gets found on the first tick
 * — it would win and leave the member at the top of the page. So the first
 * look is delayed past it, and the scroll is re-asserted once afterwards in
 * case anything else moved the page in the meantime. */
export function spotlight(target, { tries = 25, every = 120, delay = 400 } = {}) {
  return new Promise((resolve) => {
    let n = 0;
    const tick = () => {
      // Not the first match: an app that is recording stays mounted, hidden,
      // behind the one on screen, and its anchors are still in the document.
      const el = [...document.querySelectorAll(`[data-tour="${target}"]`)]
        .find((n) => !n.closest("[hidden]"));
      if (el) {
        // A closed section that is the target opens, so a door lands on the tool and not on its title.
        if (el.tagName === "DETAILS") el.open = true;
        const bring = () => el.scrollIntoView({ behavior: "smooth", block: "center" });
        bring();
        setTimeout(bring, 320);
        el.classList.add("mcz-spot");
        setTimeout(() => el.classList.remove("mcz-spot"), FLASH_MS);
        return resolve(true);
      }
      if (++n >= tries) return resolve(false);
      setTimeout(tick, every);
    };
    setTimeout(tick, delay);
  });
}

let asked = null;           // { target, at }: the last place somebody was sent, for an app whose target is on a page that isn't open

/** Run `fn(target)` for a target starting with `prefix`: the one that opened this app a moment ago, and any that comes while it is open. */
export function onSpot(prefix, fn) {
  if (asked && Date.now() - asked.at < 4000 && asked.target.startsWith(prefix)) fn(asked.target);
  const h = (e) => { if (String(e.detail || "").startsWith(prefix)) fn(e.detail); };
  window.addEventListener("mcz-spot", h);
  return () => window.removeEventListener("mcz-spot", h);
}

/** Open `tab` and land on `target` within it. */
export function goToSpot(tab, target) {
  asked = target ? { target, at: Date.now() } : null;
  if (target) window.dispatchEvent(new CustomEvent("mcz-spot", { detail: target }));
  // The cross-pollination sound. Every "nothing is a dead end" handoff in the
  // app comes through here, so one wire covers all of them — and it is the
  // quietest kind of confirmation on purpose: you are already looking at the
  // thing that just opened.
  playSound("open_in");
  goToTab(tab);
  return target ? spotlight(target) : Promise.resolve(false);
}
