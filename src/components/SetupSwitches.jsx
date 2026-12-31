import { useEffect, useState } from "react";
import { goToSpot } from "../goto.js";
import { isSoundOn, playSound, setSoundOn } from "../sound.js";
import { saveVoice, useVoice } from "../voice.js";
import LangPicker from "./LangPicker.jsx";

// The few settings worth choosing first, as big switches that change the app the moment they are tapped. Each writes where its own screen
// writes (SoundZ, VoiceZ, the header's language flag, notifications), so the two can never disagree.
function Switch({ emoji, label, note, on, onClick, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onClick}
      className={`flex min-h-[4rem] w-full items-center gap-3 rounded-2xl border p-3 text-left transition active:scale-[0.98] ${on ? "border-mcz-cyan bg-mcz-cyan/10" : "border-white/15 bg-black/30"}`}>
      <span className="text-3xl" aria-hidden="true">{emoji}</span>
      <span className="min-w-0 flex-1"><span className="block text-base font-bold text-white">{label}</span><span className="block text-xs text-white/65">{note}</span></span>
      <span aria-hidden="true" className={`flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 ${on ? "justify-end border-mcz-cyan bg-mcz-cyan/30" : "justify-start border-white/25"}`}>
        <span className={`h-5 w-5 rounded-full ${on ? "bg-mcz-cyan" : "bg-white/45"}`} />
      </span>
    </button>
  );
}

export default function SetupSwitches({ push }) {
  const voice = useVoice();
  const [sound, setSound] = useState(isSoundOn);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    const again = () => setSound(isSoundOn());
    window.addEventListener("mcz-sound-changed", again);
    return () => window.removeEventListener("mcz-sound-changed", again);
  }, []);
  const talk = (key) => { setMsg(""); saveVoice({ [key]: !voice[key] }).catch((e) => setMsg(e.message || "Not saved. Try again.")); };
  return (
    <div className="space-y-2" data-tour="setup-switches">
      <Switch emoji={sound ? "🔊" : "🔇"} label="Sound" note="A little sound when you do things." on={sound} onClick={() => { setSoundOn(!sound); if (!sound) playSound("saved"); }} />
      <div className="flex min-h-[4rem] items-center gap-3 rounded-2xl border border-white/15 bg-black/30 p-3">
        <span className="min-w-0 flex-1"><span className="block text-base font-bold text-white">Language</span><span className="block text-xs text-white/65">Tap the flag or globe to change it.</span></span>
        <span className="[&_button[aria-haspopup]]:p-2 [&_button[aria-haspopup]]:text-3xl"><LangPicker /></span>
      </div>
      <Switch emoji="💬" label="Slang" note="Off gives you plain words." on={!!voice.slang} onClick={() => talk("slang")} />
      <Switch emoji="😀" label="Emoji" note="Extra emoji when the app talks to you." on={!!voice.emoji} onClick={() => talk("emoji")} />
      {push && <Switch emoji="🔔" label="Notifications" note={push.msg || (push.on ? "On. Change them any time in Settings." : "Hear when somebody rates or comments. Your browser asks once.")} on={push.on} disabled={push.on} onClick={push.turnOn} />}
      {msg && <p role="status" className="text-sm text-mcz-ember">{msg}</p>}
      <button type="button" className="re-link min-h-[44px] text-sm" onClick={() => goToSpot("settingz", "settingz:main")}>All settings →</button>
    </div>
  );
}
