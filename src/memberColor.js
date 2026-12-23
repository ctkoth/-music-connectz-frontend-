// A member's name colour, by what they hold. It uses the owner's chart palette (tierColor.js), so a Premium member is the
// same blue on a card as on a chart. Purple is the signed-in member's own card or profile. A member with no tier from the
// server gets no colour (nothing is invented).
import { tierOf } from "./tierColor.js";

export function memberColor(tier, isSelf = false) {
  if (isSelf) return tierOf("owner").hex;
  if (tier === "premium" || tier === "statz" || tier === "free") return tierOf(tier).hex;
  return null;
}
