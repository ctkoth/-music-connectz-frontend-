// The coach picker for a finished master. The SERVER orders the coaches and says what each one is for (`yours`, `mix`, `why`,
// `scores`); these helpers only split that list into the groups the screen shows, and build the hand-off to the coach the member picked.
// Pure, so it runs under plain node (coachChoice.test.mjs).

/** The server's order, split into groups. A coach is in exactly one group, and the order inside each group is the server's. */
export function coachGroups(choices) {
  const list = Array.isArray(choices) ? choices.filter((c) => c && c.app_key) : [];
  return {
    yours: list.filter((c) => c.yours),
    mix: list.filter((c) => !c.yours && c.mix),
    others: list.filter((c) => !c.yours && !c.mix),
  };
}

/** What a coach receives for a master: the file by its id, its title, and the address to play. The same hand-off every
 *  coach already takes from Doors and CoachMix, so the coach opens with the file loaded and its Send is where the run is paid. */
export function coachPayload({ uploadId, title = "", url = "" }) {
  return {
    kind: "upload",
    upload_id: uploadId,
    title: String(title || "").trim() || "Master",
    coach_kind: "audio",
    audio_url: url || "",
  };
}
