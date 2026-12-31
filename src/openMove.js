import { goToSpot } from "./goto.js";
import { handOff } from "./handoff.js";

/** Open a "next move": one that is done inside OnboardZ opens there on that very step, the rest open their own control. */
export const openMove = (m) => (m.inOnboard ? handOff("onboardz", "start-game", { step: m.key }) : goToSpot(m.tab, m.target));
