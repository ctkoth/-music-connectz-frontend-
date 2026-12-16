// Whether the browser's history has somewhere to go from here. react-router keeps its position on
// `history.state.idx`, so "can I go back" is exact; "can I go forward" is whether the browser holds
// entries after this one. Pure, so it can be tested without a browser.
export function historyReach(state, length) {
  const idx = Number.isInteger(state?.idx) ? state.idx : 0;
  return { canBack: idx > 0, canForward: idx < Math.max(0, (length || 1) - 1) };
}
