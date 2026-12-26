// The Android app's web page updates by itself; the app around it doesn't. A version from before it could use the microphone can't
// record at all, and the page is the only thing that can say so. Shown there and nowhere else, and put away for a week.
import { useState } from "react";
import { androidApp } from "../recorder.js";
import { appCutOff } from "../bluetoothMic.js";
import { getNewApp } from "../getApp.js";

const KEY = "mcz_oldapp_later2", WEEK = 7 * 864e5;
const later = () => { try { return Date.now() - Number(localStorage.getItem(KEY) || 0) < WEEK; } catch { return false; } };

export default function OldAppNotice() {
  const [gone, setGone] = useState(later);
  const [said, setSaid] = useState("");
  const old = androidApp() === "old";
  if (gone || !(old || appCutOff())) return null;
  const get = async () => setSaid(await getNewApp());
  return (
    <div role="status" className="mb-4 rounded-xl border border-mcz-gold/40 bg-mcz-gold/10 px-3 py-2 text-xs text-white/85">
      <p>🎙️ {old ? "Your app needs an update to record. The new one uses your phone's mic, Bluetooth headphones or earbuds, or a mixer or interface plugged into it."
        : "There's a new version of this app. It can record with Bluetooth headphones and earbuds, and sharing and Google sign-in work again in it."} It installs over this one, and your account and everything on it stay.</p>
      <p className="mt-1 flex flex-wrap items-center gap-3">
        <button type="button" className="re-btn !w-auto px-3 !py-1" onClick={get}>Get the new app · free</button>
        <button type="button" className="text-white/60 underline" onClick={() => { try { localStorage.setItem(KEY, String(Date.now())); } catch { /* asked again next time */ } setGone(true); }}>Later</button>
        {said && <span>{said}</span>}
      </p>
    </div>
  );
}
