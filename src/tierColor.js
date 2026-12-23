// The colour a member's name wears, by what they hold: Premium blue, StatZ green, Free gray, and purple for the
// signed-in member's own card or profile. A member with no tier from the server gets no colour (nothing is invented).
export function memberColor(tier, isSelf = false) {
  if (isSelf) return "text-purple-400";
  if (tier === "premium") return "text-blue-400";
  if (tier === "statz") return "text-emerald-400";
  if (tier === "free") return "text-gray-400";
  return "";
}
