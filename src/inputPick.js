// Which microphone, mixer or interface to record from. Pure (tested under node); inputChoice.js does the asking.
//
// A device's id belongs to one browser on one machine, so an id saved in a session that is opened somewhere else names nothing
// there. The order is always: what was asked for, if it is attached; what this device was set to; on Android, a USB input that is
// plugged in; then a Bluetooth headset, once the member has turned those on; and last, whatever the system uses.

const NOT_A_LINE = /webcam|camera|\bcam\b|built-?in|internal|speakerphone|earpiece|stereo mix|virtual|cable output/i;
// Chrome on Android calls every mixer and interface "USB audio"; on a computer a USB device's name ends in its (vendor:product) ids.
const PLUGGED = /\busb\b|\([0-9a-f]{4}:[0-9a-f]{4}\)|interface|mixer|line in|^line\b|wired headset|yamaha|behringer|focusrite|scarlett|presonus|m-audio|steinberg|\bmotu\b|audient|zoom |tascam|mackie|soundcraft|allen ?& ?heath/i;

/** Is this input something plugged in to record with (a mixer, an interface, a wired headset), going by its name? */
export const isPlugged = (label) => !!label && PLUGGED.test(label) && !NOT_A_LINE.test(label);

/** A headset or earbuds on Bluetooth, going by the name. Never chosen for anybody who didn't ask: it records at phone-call quality. */
export const isBluetooth = (label) => !!label && /bluetooth|airpods|earbuds|\bbuds\b|hands-?free|\bble\b/i.test(label);

const real = (devices) => (devices || []).filter((d) => d.kind === "audioinput" && d.deviceId && d.deviceId !== "default" && d.deviceId !== "communications");

/** The plugged-in input to offer, or null. */
export const pluggedInput = (devices) => real(devices).find((d) => isPlugged(d.label)) || null;

/** The Bluetooth headset's mic, or null. */
export const bluetoothInput = (devices) => real(devices).find((d) => isBluetooth(d.label)) || null;

/** Have the names been given yet? Browsers leave them blank until a microphone has been allowed once. */
export const namesKnown = (devices) => real(devices).some((d) => d.label);

/**
 * -> { id, label, why, gone }. `id` "" is the system's own choice. `why` is "asked" | "saved" | "plugged" | "bluetooth" | "system".
 * `gone` is true when a named input was asked for and isn't attached here.
 */
export function pickInput({ devices, asked = "", saved = null, android = false }) {
  const list = real(devices), known = namesKnown(devices);
  const as = (d, why, gone = false) => ({ id: d.deviceId, label: d.label || "", why, gone });
  const want = asked && list.find((d) => d.deviceId === asked);
  if (want) return as(want, "asked");
  const gone = !!asked && known;
  // Ids can change when a browser's data is cleared or a mixer moves to another port; the name doesn't.
  const mine = saved?.id && (list.find((d) => d.deviceId === saved.id) || (saved.label && list.find((d) => d.label === saved.label)));
  if (mine) return as(mine, "saved", gone);
  const usb = android && pluggedInput(devices);
  if (usb) return as(usb, "plugged", gone);
  // `bt` with no id is "use my headset when it's connected", from turning them on. A mixer somebody plugs in still comes first.
  const bt = saved?.bt && !saved.id && bluetoothInput(devices);
  if (bt) return as(bt, "bluetooth", gone);
  // Nothing is named yet, so whether the asked-for one is here can't be told: try it.
  if (asked && !known) return { id: asked, label: "", why: "asked", gone: false };
  return { id: "", label: "", why: "system", gone: gone || !!(saved?.id && known) };
}

/** "stereo" / "mono" / "" — what the input is really giving, from the open track's own settings. */
export const channelWord = (n) => (n === 2 ? "stereo" : n === 1 ? "mono" : n > 2 ? `${n} channels` : "");
