// The rank reveal on a fresh coach result: the plan (which rungs light, when the one flash falls) and the sound that
// lands with it. rankReveal.js decides the pacing; this only runs it.
//
// It plays ONCE per result. A card that has already been revealed (the member left the screen and came back to the
// same result) comes back still, because a celebration that repeats every time a screen mounts is how a reward
// turns into noise, and the opt-in sound is the first thing somebody then switches off for good.
import { useEffect, useMemo } from "react";
import { playSound } from "./sound.js";
import { RANK_SOUND, revealPlan } from "./rankReveal.js";

const revealed = new WeakSet();

/** `enabled` is whether this card is a fresh result (the big ring). Returns the plan, or null when there is nothing to
 *  reveal: no rank, not fresh, or already shown. */
export function useRankReveal(card, enabled) {
  const earned = card?.overall?.tier?.key ?? null;
  const ladder = card?.ladder;
  const plan = useMemo(
    () => (enabled && card && !revealed.has(card) ? revealPlan(ladder, earned) : null),
    // The card object is the identity: a new result is a new card, and the same one never reveals twice.
    [enabled, card, ladder, earned],
  );
  useEffect(() => {
    if (!plan || !card) return undefined;
    revealed.add(card);
    const id = setTimeout(() => playSound(RANK_SOUND), plan.glowAt);
    return () => clearTimeout(id);
  }, [plan, card]);
  return plan;
}
