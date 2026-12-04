// Pure words for the coach's "whose is this file?" question. The rule is the server's: a reference listen
// ("someone else's track") is read and forgotten — no take in the history, no XP, no best score, no share, nothing
// written (apps/economy/vocalcoach.py `_reference`). This only says so, beside the control, before Send.

export const WHOSE = [
  { key: "take", label: "My take", line: "Counts in your history, your progress and your best score." },
  { key: "reference", label: "Someone else's", line: "Read for a feel, then forgotten. It can't touch your best score or your history." },
];

// The question shows only for a file the member PICKED (a recorded take is obviously theirs), only until a
// result exists, and only where the server offers the listen at all.
export function askWhose({ trial, shell, uploaded, hasFile, recording, hasResult, available }) {
  return !!(!trial && !shell && uploaded && hasFile && !recording && !hasResult && available);
}

export const whoseLine = (mode) => (WHOSE.find((w) => w.key === mode) || WHOSE[0]).line;
