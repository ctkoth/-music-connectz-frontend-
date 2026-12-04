// "Not me": a past take the member says was not their own performance. The server decides everything (what it leaves
// out, what stays paid, what happens to a public link — `takescorez.NOT_MINE_NOTE`); this only builds the request and the
// words around the control. Pure, so it runs under plain node.

export const notMineUrl = (appKey, id) => `/api/${appKey}/take/${id}/mine/`;
export const notMineBody = (mine) => ({ mine: !!mine });

// The confirm says what the press does, in the server's own words, because it is the one place a member is told before.
export const confirmText = (door) =>
  `${door?.label || "Not me"}?\n\n${door?.note || "It will stop counting in your scores. Nothing is deleted and you can put it back."}`;

// One line for a left-out row: the date, the score it had and when it was left out. A take with no score says so.
export function leftOutLine(r) {
  if (!r) return "";
  const score = r.exact != null ? Number(r.exact).toFixed(1) : r.overall != null ? String(r.overall) : null;
  const day = r.at ? new Date(r.at).toLocaleDateString() : "";
  return [day, score != null ? `${score}/10` : "not scored", r.genre || ""].filter(Boolean).join(" · ");
}

// "Is this you?": the server asks when a take's heard range is far from the member's usual one (`range_check` on a fresh result and
// on a history row). The question, its reason and its note are the server's; the answers are the same two calls as above — yes is
// `mine: true` (which also stops it being asked again), no is `mine: false` (Not me). Nothing is excluded until they answer.
export const askable = (check) => !!(check && check.id && check.question);
export const askAnswerLine = (mine) => (mine ? "Counted as yours. It won't ask again." : "Left out of your scores. Nothing was deleted.");
