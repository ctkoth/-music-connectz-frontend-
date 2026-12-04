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
