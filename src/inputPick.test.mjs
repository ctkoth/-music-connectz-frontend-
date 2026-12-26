import test from "node:test";
import assert from "node:assert/strict";
import { bluetoothInput, channelWord, isBluetooth, isPlugged, namesKnown, pickInput, pluggedInput } from "./inputPick.js";

const d = (deviceId, label) => ({ kind: "audioinput", deviceId, label });
// What Chrome on Android names its inputs.
const PHONE = [d("default", "Default"), d("sp", "Speakerphone"), d("ear", "Headset earpiece")];
const MIXER = [...PHONE, d("usb", "USB audio")];
const PC = [d("default", "Default - Microphone Array"), d("arr", "Microphone Array (Realtek)"), d("cam", "HD Webcam C920 (046d:082d)"), d("mg", "Line (MG-XU) (0499:1010)")];

test("a mixer, an interface or a wired headset counts as plugged in; a webcam or the phone's own mic doesn't", () => {
  for (const yes of ["USB audio", "Wired headset", "Line (Yamaha MG10XU)", "Scarlett 2i2 USB", "MG-XU (0499:1010)"]) assert.equal(isPlugged(yes), true, yes);
  for (const no of ["", "Speakerphone", "Headset earpiece", "HD Webcam C920 (046d:082d)", "Built-in Microphone", "Microphone Array (Realtek)"]) assert.equal(isPlugged(no), false, no);
  assert.equal(pluggedInput(PHONE), null);
  assert.equal(pluggedInput(PC).deviceId, "mg");
});

test("on Android a plugged-in mixer is used without being asked for", () => {
  assert.deepEqual(pickInput({ devices: MIXER, android: true }), { id: "usb", label: "USB audio", why: "plugged", gone: false });
  assert.equal(pickInput({ devices: PHONE, android: true }).why, "system");
  assert.equal(pickInput({ devices: PC }).id, "");          // on a computer it is offered, never switched to
});

test("what the member asked for wins, then what this device was set to", () => {
  assert.equal(pickInput({ devices: MIXER, asked: "sp", android: true }).id, "sp");
  assert.deepEqual(pickInput({ devices: MIXER, saved: { id: "sp", label: "Speakerphone" }, android: true }).why, "saved");
  // Same mixer, new id: found by its name.
  assert.equal(pickInput({ devices: PC, saved: { id: "old", label: "Line (MG-XU) (0499:1010)" } }).id, "mg");
});

test("an input chosen on another device is not asked for here, and it is said", () => {
  assert.deepEqual(pickInput({ devices: MIXER, asked: "id-from-the-pc", android: true }), { id: "usb", label: "USB audio", why: "plugged", gone: true });
  assert.deepEqual(pickInput({ devices: PHONE, asked: "id-from-the-pc" }), { id: "", label: "", why: "system", gone: true });
  // Before the names are given nobody can tell, so it is tried.
  const blank = [d("a", ""), d("b", "")];
  assert.equal(namesKnown(blank), false);
  assert.deepEqual(pickInput({ devices: blank, asked: "a" }), { id: "a", label: "", why: "asked", gone: false });
  assert.equal(pickInput({ devices: blank, asked: "x" }).id, "x");
});

test("an unplugged favourite falls back and says so", () => {
  assert.deepEqual(pickInput({ devices: PHONE, saved: { id: "usb", label: "USB audio" }, android: true }), { id: "", label: "", why: "system", gone: true });
});

test("channels in words", () => { assert.deepEqual([2, 1, 8, undefined].map(channelWord), ["stereo", "mono", "8 channels", ""]); });

test("a Bluetooth headset is used once it was turned on, after a mixer, and never by itself", () => {
  const HEAD = [...PHONE, d("bt", "Bluetooth headset")], on = { id: "", label: "", bt: true };
  for (const yes of ["Bluetooth headset", "Corey's AirPods Pro", "Headset (Galaxy Buds2 Hands-Free)"]) assert.equal(isBluetooth(yes), true, yes);
  for (const no of ["", "USB audio", "Speakerphone", "Wired headset", "Headset earpiece"]) assert.equal(isBluetooth(no), false, no);
  assert.equal(isPlugged("Bluetooth headset"), false);
  assert.equal(bluetoothInput(PHONE), null);
  assert.equal(pickInput({ devices: HEAD, android: true }).why, "system");
  assert.deepEqual(pickInput({ devices: HEAD, saved: on, android: true }), { id: "bt", label: "Bluetooth headset", why: "bluetooth", gone: false });
  assert.equal(pickInput({ devices: [...HEAD, d("usb", "USB audio")], saved: on, android: true }).id, "usb");
  // Switched off or out of range: the phone's own, and nothing is said to be missing.
  assert.deepEqual(pickInput({ devices: PHONE, saved: on, android: true }), { id: "", label: "", why: "system", gone: false });
  // Picked by name from the list, it stays picked even with a mixer there.
  assert.equal(pickInput({ devices: [...HEAD, d("usb", "USB audio")], saved: { id: "bt", label: "Bluetooth headset" }, android: true }).id, "bt");
});
