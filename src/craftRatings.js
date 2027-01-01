// The server waits up to two minutes for the AI to watch a video, so the page has to wait as long.
export const CRAFT_WAIT_MS = 150_000;

const NOT_ASKED = "no craft rating asked for";          // apps/economy/directz_app.py

// A member's own video that they asked the AI to rate, whether or not it managed to.
export const askedForCraft = (w) =>
  !!w?.mine && (w.craft?.score != null || (!!w.rating_note && w.rating_note !== NOT_ASKED));
