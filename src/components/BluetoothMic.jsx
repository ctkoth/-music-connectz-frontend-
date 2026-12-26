// Headsets and earbuds in the Android app: turning on their mic, and saying what is really connected. `notice` is the card at the top of
// every screen, shown only while a headset is on and its mic isn't usable yet. What it does to the sound is said before the press. Free.
import { useCallback, useEffect, useState } from "react";
import { allowBluetooth, bluetoothState, reopenApp } from "../bluetoothMic.js";
import { getNewApp } from "../getApp.js";
import { preferBluetooth } from "../inputChoice.js";
import { setLanding } from "../landing.js";

const KEY = "mcz_headset_later", WEEK = 7 * 864e5;
const later = () => { try { return Date.now() - Number(localStorage.getItem(KEY) || 0) < WEEK; } catch { return false; } };

export default function BluetoothMic({ notice = false, disabled = false }) {
  const [st, setSt] = useState(null);
  const [said, setSaid] = useState("");
  const [busy, setBusy] = useState(false);
  const [gone, setGone] = useState(() => notice && later());
  const look = useCallback(() => bluetoothState().then(setSt), []);
  useEffect(() => {
    if (gone) return undefined;
    look();
    const again = () => { if (document.visibilityState === "visible") look(); };   // back from the phone's settings
    document.addEventListener("visibilitychange", again);
    const t = setInterval(again, 5000);
    return () => { document.removeEventListener("visibilitychange", again); clearInterval(t); };
  }, [look, gone]);
  // In a phone's browser the browser asks for itself; what is left is which one to pick.
  if (!st) return !notice && /android|iphone|ipad/i.test(navigator.userAgent) ? <p className="text-xs text-white/70" data-tour="bluetooth-mic">🎧 Bluetooth headphones or earbuds: connect them in your phone's settings, allow the microphone here, then pick them under Input.</p> : null;
  const on = st.allowed && !st.restart, name = st.name || "Your Bluetooth headset";
  if (notice && (gone || st.old || !st.connected || on)) return null;

  const reopen = async () => {
    preferBluetooth();
    setLanding(window.location.pathname + window.location.search);
    setSaid("Opening the app again…");
    try { await reopenApp(); } catch { setSaid("Close the app and open it again, and your headset is ready."); }
  };
  const turnOn = async () => {
    setBusy(true); setSaid("");
    try {
      const now = await allowBluetooth();
      setSt(now);
      if (!now.allowed) setSaid("Android said no. To allow it: phone Settings, Apps, Music ConnectZ, Permissions, Nearby devices.");
      else if (now.restart) await reopen();
      else preferBluetooth();
    } catch { setSaid("That didn't work. Close the app, open it again and try once more."); } finally { setBusy(false); }
  };
  const btn = "re-btn !w-auto px-3 !py-1";
  return (
    <div className={`space-y-1 text-xs text-white/80 ${notice ? "mb-4 rounded-xl border border-mcz-cyan/40 bg-mcz-cyan/10 px-3 py-2" : ""}`} data-tour={notice ? "headset-notice" : "bluetooth-mic"} role={notice ? "status" : undefined}>
      {st.old ? (
        <p>🎧 Your version of the app can't use a Bluetooth headset or earbuds to record. <button type="button" className={btn} onClick={async () => setSaid(await getNewApp())}>Get the new app · free</button></p>
      ) : on ? (
        <p>🎧 {st.connected ? <><b className="text-white">{name}</b> is connected and can record.</> : "Bluetooth headsets and earbuds are on. Connect yours in the phone's Bluetooth settings and it's ready here."}</p>
      ) : (
        <>
          <p className="flex flex-wrap items-center gap-2"><span>🎧 {st.connected ? <><b className="text-white">{name}</b> is connected. Record with it?</> : "Record with Bluetooth headphones or earbuds"}</span>
            <button type="button" className={btn} disabled={busy || disabled} onClick={st.restart ? reopen : turnOn}>{st.restart ? "Open the app again" : "Turn it on · free"}</button>
            {notice && <button type="button" className="text-white/60 underline" onClick={() => { try { localStorage.setItem(KEY, String(Date.now())); } catch { /* asked again next time */ } setGone(true); }}>Later</button>}</p>
          <p className="text-white/60">Android asks about "Nearby devices", then the app closes and opens again once. Keep or send any take first. A Bluetooth mic sounds like a phone call.</p>
        </>
      )}
      {!notice && st.usb && !st.usbMic && <p>🔌 {st.usbName || "What you plugged in"} plays sound over its cable, but your phone sees no microphone on it, so the phone's own mic records.</p>}
      {said && <p role="status" className="text-white">{said}</p>}
    </div>
  );
}
