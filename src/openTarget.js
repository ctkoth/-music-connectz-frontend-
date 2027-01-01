import { goToSpot } from "./goto.js";
import { handOff } from "./handoff.js";

/** Go where a target points (notifTarget.js), for the ones that open inside the app. One with an `href` is an ordinary link. */
export function openTarget(t) {
  const hand = t.hand || (t.day ? { day: t.day } : t.view ? { view: t.view } : null);
  if (t.say) handOff("messagez", "messagez-compose", { people: [t.say] });
  else if (hand) handOff(t.tab, t.tab, hand);
  else goToSpot(t.tab, t.target);
}
