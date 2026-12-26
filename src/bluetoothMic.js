// The Android app's side of a Bluetooth headset's mic (android-overrides/BluetoothMicPlugin.java). A web page can't ask Android for
// "Nearby devices", so the app does. Everywhere else the browser asks for itself and there is nothing to do here.
import { Capacitor, registerPlugin } from "@capacitor/core";

const app = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
let plugin;
const native = () => { plugin ||= registerPlugin("BluetoothMic"); return plugin; };

/** null outside the Android app. Inside: { old: true } for a version without it, else { allowed, restart, connected }. */
export async function bluetoothState() {
  if (!app()) return null;
  if (!Capacitor.isPluginAvailable("BluetoothMic")) return { old: true };
  try { return await native().state(); } catch { return null; }
}

/** Android's own question. -> the state after the answer. */
export const allowBluetooth = () => native().allow();

/** Open the app again so the answer counts. What is on screen is saved first: a page that is ended from outside gets no chance to. */
export async function reopenApp() {
  window.dispatchEvent(new Event("pagehide"));
  await new Promise((ok) => setTimeout(ok, 1500));
  await native().restart();
}
