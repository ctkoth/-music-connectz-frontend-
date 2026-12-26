// Opening the input the member means, the same way in every recorder. The rule is inputPick.js; the choice is kept on this device
// only (`mcz_input`), because an input's id means nothing on another one.
import { isBluetooth, namesKnown, pickInput } from "./inputPick.js";

const KEY = "mcz_input";
export const savedInput = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); return v && typeof v.id === "string" ? v : null; } catch { return null; } };
export const saveInput = (id, label = "") => { try { if (id) localStorage.setItem(KEY, JSON.stringify({ id, label })); else localStorage.removeItem(KEY); } catch { /* storage blocked: this visit only */ } };

/** Use the headset's mic whenever one is connected. Set by turning Bluetooth mics on, and dropped by picking anything else. */
export const preferBluetooth = () => { try { localStorage.setItem(KEY, JSON.stringify({ id: "", label: "", bt: true })); } catch { /* storage blocked: it can still be picked from the list */ } };

export const onAndroid = () => typeof navigator !== "undefined" && /android/i.test(navigator.userAgent || "");

/** The inputs, or [] when the browser won't say or doesn't answer. */
export const inputs = () => Promise.race([
  Promise.resolve(navigator.mediaDevices?.enumerateDevices?.()).then((ds) => ds || []).catch(() => []),
  new Promise((ok) => setTimeout(() => ok([]), 1500)),
]);

export const whichInput = (devices, asked = "") => pickInput({ devices, asked, saved: savedInput(), android: onAndroid() });

const RAW = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
// A headset's mic is a phone-call mic, and on Android it is the call path that leads to it. Asked for as music, the phone may answer
// with its own mic instead. So this one alone keeps the call's echo cancelling; the other two would only thin the voice further.
const CALL = { echoCancellation: true, noiseSuppression: false, autoGainControl: false };
// `ticks` is the timing test, which listens for a sound the device itself is playing: exactly what echo cancelling takes away.
const how = (pick, ticks) => (onAndroid() && isBluetooth(pick.label) ? { ...CALL, ...(ticks ? { echoCancellation: false, noiseSuppression: true } : {}), channelCount: { ideal: 1 } } : RAW);

/** A Bluetooth mic takes a second or two to connect after it opens, and gives pure silence until then. Waits for the first real
 *  sound, so the start of a take isn't lost. Never longer than `most`: a headset that stays silent is the level bar's to show. */
async function heard(stream, most = 3000) {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  const c = new C();
  try {
    if (c.state !== "running") c.resume().catch(() => {});
    const a = c.createAnalyser(), buf = new Float32Array(a.fftSize);
    c.createMediaStreamSource(new MediaStream(stream.getAudioTracks())).connect(a);
    for (const end = performance.now() + most; performance.now() < end;) {
      a.getFloatTimeDomainData(buf);
      if (buf.some((x) => x !== 0)) return;
      await new Promise((ok) => setTimeout(ok, 60));
    }
  } catch { /* no way to listen in: record as it is */ } finally { c.close().catch(() => {}); }
}

/**
 * getUserMedia for the right input. `audio` is what the recorder would have asked for (true, or its own constraints), `asked` an
 * input id the member picked on that screen, `video` as usual. A chosen or plugged-in input is opened without the phone's voice
 * processing: it is meant for calls, it flattens music, and on Android it can send a mixer's place back to the phone's own mic.
 *
 * The first time a page ever opens a microphone the names are blank, so a mixer can't be told from the phone's own mic. Once it has
 * been allowed the names are read, and if the right input is another one it is opened instead.
 */
export async function openInput({ audio = true, video = false, asked = "", ticks = false } = {}) {
  const ask = (pick) => {
    const base = audio && typeof audio === "object" ? audio : {};
    const a = pick.id ? { ...base, ...how(pick, ticks), deviceId: { exact: pick.id } } : audio;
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
  if (onAndroid() && isBluetooth(pick.label)) await heard(stream);
  stream.mczInput = pick;
  return stream;
}
