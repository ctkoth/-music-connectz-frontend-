// The SentenceZ notes this device holds, for a screen that only reads them.
import { INDEX_KEY, noteName } from "./notes.js";
import { readDevice } from "./workSaveCore.js";
export { readDevice };
export const readIndex = () => {
  let list = [];
  try { const v = JSON.parse(localStorage.getItem(INDEX_KEY) || "[]"); if (Array.isArray(v)) list = v; } catch { /* nothing readable */ }
  const old = readDevice("sentencez", "lyrics");      // the one document SentenceZ kept before it held notes
  return old && !list.some((n) => n.wid === "lyrics") ? [...list, { wid: "lyrics", name: noteName(old.data?.title, old.data?.text), updated: old.updated }] : list;
};
