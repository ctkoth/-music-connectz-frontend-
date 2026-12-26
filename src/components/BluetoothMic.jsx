// Turning on a Bluetooth headset's mic in the Android app. `quiet` shows it only when a headset is connected and not yet usable,
// for a recorder that shouldn't carry a settings line nobody asked for. What it does to the sound is said before the press. Free.
import { useCallback, useEffect, useState } from "react";
import { allowBluetooth, bluetoothState, reopenApp } from "../bluetoothMic.js";
import { getNewApp } from "../getApp.js";
import { preferBluetooth } from "../inputChoice.js";
import { setLanding } from "../landing.js";

export default function BluetoothMic({ quiet = false, disabled = false, className = "" }) {
  const [st, setSt] = useState(null);
  const [said, setSaid] = useState("");
  const [busy, setBusy] = useState(false);
  const look = useCallback(() => bluetoothState().then(setSt), []);
  useEffect(() => {
    look();
    const again = () => { if (document.visibilityState === "visible") look(); };   // back from the phone's settings
    document.addEventListener("visibilitychange", again);
    const t = setInterval(again, 5000);
    return () => { document.removeEventListener("visibilitychange", again); clearInterval(t); };
  }, [look]);
  if (!st || (quiet && (st.old || !st.connected || (st.allowed && !st.restart)))) return null;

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
    <div className={`space-y-1 text-xs text-white/70 ${className}`} data-tour="bluetooth-mic">
      {st.old ? (
        <p>🎧 Your version of the app can't use a Bluetooth headset's mic. <button type="button" className={btn} onClick={async () => setSaid(await getNewApp())}>Get the new app · free</button></p>
      ) : st.allowed && !st.restart ? (
        <p>🎧 Bluetooth mics are on. {st.connected ? "Your headset is connected." : "Connect your headset in the phone's Bluetooth settings and it shows in the input list."}</p>
      ) : (
        <>
          <p className="flex flex-wrap items-center gap-2">🎧 {st.connected ? "Record with your Bluetooth headset?" : "Record with a Bluetooth headset"}
            <button type="button" className={btn} disabled={busy || disabled} onClick={st.restart ? reopen : turnOn}>{st.restart ? "Open the app again" : "Turn on its mic · free"}</button></p>
          <p className="text-white/50">Android asks about "Nearby devices", then the app closes and opens again once. Keep or send any take first.</p>
        </>
      )}
      <p className="text-white/50">It records like a phone call, and what you hear can drop to call quality while it's on. A wired mic or a mixer sounds much better.</p>
      {said && <p role="status" className="text-white">{said}</p>}
    </div>
  );
}
