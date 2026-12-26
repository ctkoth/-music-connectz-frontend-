// Opening the input the member means, the same way in every recorder. The rule is inputPick.js; the choice is kept on this device
// only (`mcz_input`), because an input's id means nothing on another one.
import { namesKnown, pickInput } from "./inputPick.js";

const KEY = "mcz_input";
export const savedInput = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); return v && typeof v.id === "string" ? v : null; } catch { return null; } };
export const saveInput = (id, label = "") => { try { if (id) localStorage.setItem(KEY, JSON.stringify({ id, label })); else localStorage.removeItem(KEY); } catch { /* storage blocked: this visit only */ } };

export const onAndroid = () => typeof navigator !== "undefined" && /android/i.test(navigator.userAgent || "");

/** The inputs, or [] when the browser won't say or doesn't answer. */
export const inputs = () => Promise.race([
  Promise.resolve(navigator.mediaDevices?.enumerateDevices?.()).then((ds) => ds || []).catch(() => []),
  new Promise((ok) => setTimeout(() => ok([]), 1500)),
]);

export const whichInput = (devices, asked = "") => pickInput({ devices, asked, saved: savedInput(), android: onAndroid() });

const RAW = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };

/**
 * getUserMedia for the right input. `audio` is what the recorder would have asked for (true, or its own constraints), `asked` an
 * input id the member picked on that screen, `video` as usual. A chosen or plugged-in input is opened without the phone's voice
 * processing: it is meant for calls, it flattens music, and on Android it can send a mixer's place back to the phone's own mic.
 *
 * The first time a page ever opens a microphone the names are blank, so a mixer can't be told from the phone's own mic. Once it has
 * been allowed the names are read, and if the right input is another one it is opened instead.
 */
export async function openInput({ audio = true, video = false, asked = "" } = {}) {
  const ask = (pick) => {
    const base = audio && typeof audio === "object" ? audio : {};
    const a = pick.id ? { ...base, ...RAW, deviceId: { exact: pick.id } } : audio;
    return navigator.mediaDevices.getUserMedia({ audio: a, ...(video ? { video } : {}) });
  };
  const before = await inputs();
  let pick = whichInput(before, asked), stream;
  try { stream = await ask(pick); } catch (e) {
    // It went away between the list and the press, or refuses to open: the system's own input still records. A "no" is a no.
    if (!pick.id || e?.name === "NotAllowedError" || e?.name === "SecurityError") throw e;
    pick = { ...whichInput([], ""), gone: true }; stream = await ask({ id: "" });
  }
  if (!namesKnown(before)) {
    const better = whichInput(await inputs(), asked);
    if (better.id && better.id !== pick.id) {
      try {
        // The first one is let go before the other is opened: Android records from one input at a time.
        stream.getTracks().forEach((t) => t.stop());
        stream = await ask(better); pick = better;
      } catch { stream = await ask({ id: "" }); pick = { id: "", label: "", why: "system", gone: false }; }
    }
  }
  stream.mczInput = pick;
  return stream;
}
