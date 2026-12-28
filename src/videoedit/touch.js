// The timeline's sums for a finger and a small screen. Pure and tested; Timeline.jsx turns touches into calls.
export const ZOOM = { min: 1, max: 200 };
export const cleanZoom = (z) => Math.min(ZOOM.max, Math.max(ZOOM.min, Number(z) || 40));
export const HOLD_MS = 280;           // a finger resting this long picks a clip up; sooner is a swipe or a tap
export const SLOP = 9;                // how far a resting finger may wander and still be resting

/** The zoom that shows the whole video in `px` of lane, with a little room after it. */
export const fitZoom = (length, px) => (length > 0 && px > 0 ? cleanZoom((px - 24) / length) : 40);
/** Where the lane has to be scrolled so `time` stays `x` pixels from its left edge at this zoom. */
export const scrollFor = (time, x, zoom) => Math.max(0, time * zoom - x);
/** The scroll that brings a playhead back into view, or null when it can be seen already. */
export function follow(t, zoom, scroll, view) {
  const x = t * zoom - scroll;
  return x >= 0 && x <= view - 12 ? null : Math.max(0, t * zoom - Math.min(40, view / 4));
}
/** Pixels a frame to scroll while something is dragged at the edge of the lanes: none away from it, faster the closer it gets. */
export function edgePush(x, left, right, reach = 36, most = 10) {
  if (x > right - reach) return Math.ceil(Math.min(1, (x - (right - reach)) / reach) * most);
  if (x < left + reach) return -Math.ceil(Math.min(1, (left + reach - x) / reach) * most);
  return 0;
}
/** Two fingers' distance now against when they landed. */
export const pinched = (zoom0, d0, d) => cleanZoom(d0 > 0 ? (zoom0 * d) / d0 : zoom0);

/** The settings a clip has, as tabs, in the order somebody reaches for them. */
export function tabsFor(kind) {
  const pic = kind === "video" || kind === "image";
  return [
    kind === "text" && ["words", "Words"],
    kind === "wave" && ["wave", "Visualizer"],
    ["timing", "Timing"],
    pic && ["look", "Look"],
    kind !== "audio" && ["place", "Size & motion"],
    (kind === "video" || kind === "audio") && ["sound", "Sound"],
    pic && ["words", "Words"],
    pic && ["crop", "Crop"],
    pic && ["green", "Green screen"],
    kind === "image" && ["lip", "Lip-sync"],
  ].filter(Boolean);
}
