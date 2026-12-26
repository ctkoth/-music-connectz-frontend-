// "Recording from: USB audio ▾" — under a recorder, once there is something to choose: a mixer or interface is plugged in, or
// a Bluetooth headset is on, or this device was set to a particular input. The choice is this device's and every recorder in the app follows it. Free.
import { useCallback, useEffect, useState } from "react";
import { inputs, onAndroid, saveInput, savedInput, whichInput } from "../inputChoice.js";
import { bluetoothInput, namesKnown, pluggedInput } from "../inputPick.js";
import BluetoothMic from "./BluetoothMic.jsx";

export default function InputLine({ disabled = false, className = "" }) {
  const [list, setList] = useState([]);
  const [, redraw] = useState(0);
  const look = useCallback(() => inputs().then((ds) => setList(ds.filter((d) => d.kind === "audioinput"))), []);
  useEffect(() => {
    look();
    navigator.mediaDevices?.addEventListener?.("devicechange", look);
    // Android's WebView doesn't always say when something is plugged in, so it is asked.
    const t = onAndroid() ? setInterval(() => { if (document.visibilityState === "visible") look(); }, 4000) : 0;
    return () => { navigator.mediaDevices?.removeEventListener?.("devicechange", look); clearInterval(t); };
  }, [look]);
  const offer = <BluetoothMic quiet disabled={disabled} className={className} />;
  if (!namesKnown(list) || !(pluggedInput(list) || bluetoothInput(list) || savedInput())) return offer;
  const now = whichInput(list);
  return (
    <>
    <label className={`flex flex-wrap items-center gap-2 text-xs text-white/70 ${className}`} data-tour="input-line">
      🎛️ Recording from
      <select className="neon-input !w-auto max-w-[16rem] !py-1" data-nomemo="true" disabled={disabled} value={now.id} aria-label="Record from"
              onChange={(e) => { const d = list.find((x) => x.deviceId === e.target.value); saveInput(e.target.value, d?.label || ""); redraw((n) => n + 1); }}>
        <option value="">{onAndroid() ? "This phone's own choice" : "System default"}</option>
        {list.filter((d) => d.deviceId && d.deviceId !== "default" && d.deviceId !== "communications").map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label}</option>)}
      </select>
    </label>
    {offer}
    </>
  );
}
