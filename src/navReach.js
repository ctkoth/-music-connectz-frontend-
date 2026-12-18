// Whether the browser's history has somewhere to go from here. react-router keeps its position on
// `history.state.idx`, so "can I go back" is exact. The browser will not say whether there are entries
// AFTER this one (history.length also counts earlier page loads, so it always guessed "yes"), so forward
// is known the one way it can be: remember the furthest position reached in this page load. A new push
// discards whatever was ahead; going back leaves it ahead. After a full reload nothing is remembered, so
// forward reads "no" until the member has gone back again, which is the safe direction to be wrong in.
let furthest = 0;

export function noteMove(idx, type) {
  const at = Number.isInteger(idx) ? idx : 0;
  furthest = type === "POP" ? Math.max(furthest, at) : at;   // PUSH and REPLACE end whatever was ahead
  return furthest;
}

export function resetReach() { furthest = 0; }

export function historyReach(state, ahead = 0) {
  const idx = Number.isInteger(state?.idx) ? state.idx : 0;
  return { canBack: idx > 0, canForward: idx < ahead };
}
