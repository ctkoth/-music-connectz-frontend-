// The moment a score lands its BadgeZ rank: which rungs light up, in what order, when the single soft flash falls
// and when the sound is heard. A plan and nothing else, so it runs under plain node and a test can hold it to the rules:
//
//   - It exists only for a rung the SERVER named. A take under the first rung has no rank, so it has no reveal, no
//     flash and no sound: nothing here celebrates a number that has earned nothing.
//   - Rungs light from the lowest up to and including the one earned, one after another. Rungs above it are never
//     touched: the ladder shows what is still ahead, it does not pretend to have reached it.
//   - The flash is ONE soft pulse on the earned rung, after the rungs have lit. It does not repeat, and the sound
//     lands with it. (Movement is switched off for prefers-reduced-motion in index.css; the rung stays lit.)
//   - The sound is the opt-in one (`sound.js` is off until the member turns it on). It is only ever an accompaniment
//     to a rank already on screen, never the only signal.
//
// What the member sees is decided by the card's numbers, which are the server's. This file only paces it.

export const RANK_SOUND = "badge";

/** Gap between one rung lighting and the next, the wait before the first, and how long the flash lasts. */
export const STEP_MS = 110;
export const LEAD_MS = 150;
export const FLASH_MS = 1200;

/** The plan for a fresh result: `delays` is when each lit rung comes up (by key), `glowAt` when the earned rung flashes
 *  and the sound is heard, `lit` how many rungs light. Null when there is no rank to reveal. */
export function revealPlan(ladder, earnedKey, { step = STEP_MS, lead = LEAD_MS } = {}) {
  if (!Array.isArray(ladder) || !earnedKey) return null;
  const at = ladder.findIndex((r) => r && r.key === earnedKey);
  if (at < 0) return null;                     // a rung this ladder does not have is not celebrated
  const delays = {};
  for (let i = 0; i <= at; i++) delays[ladder[i].key] = lead + i * step;
  const glowAt = lead + at * step + 180;
  return { delays, earned: earnedKey, lit: at + 1, glowAt, endsAt: glowAt + FLASH_MS };
}

/** The sound this reveal earns, or null. One name, never chosen from a number on the client. */
export const rankSound = (plan) => (plan ? RANK_SOUND : null);
