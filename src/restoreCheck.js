// The one check a copy of a lost file must pass before it is sent to be put back: it has to be the same recording. For a file
// the server kept, that means the same number of bytes, and the server refuses any other size and changes nothing
// (apps/economy/uploadrestore.py). So a mismatch is said here, before a file of tens of megabytes is uploaded only to be refused.
//
// Pure, so it runs under plain node (restoreCheck.test.mjs).

/** A sentence when `fileBytes` cannot be the original, or null when it may be. An unknown original (0 or missing) returns null:
 *  then the server is the one that decides. */
export function restoreSizeProblem(fileBytes, originalBytes) {
  const original = Number(originalBytes);
  if (!(original > 0)) return null;
  const file = Number(fileBytes);
  if (file === original) return null;
  return `That file is ${file.toLocaleString()} bytes and the master is ${original.toLocaleString()} bytes. `
    + "Only the same recording can go back, so nothing was sent.";
}
