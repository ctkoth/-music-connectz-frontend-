// VoiceZ StyleZ — every character's voice side by side.
//
// CharacterZ holds a voice per character and VoiceZ owns the dials; this is the
// screen that puts them next to each other, so you can hear whether two
// characters actually sound different before MangaZ writes their lines. It
// decides nothing: dials, labels and each character's settings are the server's
// (/characterz/, /voicez/), a dial with no label is left out rather than guessed,
// and a failed fetch says so. Free; nothing is spent or earned here.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { asList } from "../shape.js";
import { IconImg } from "../IconImg.jsx";
import { goToSpot } from "../goto.js";

const optionLabel = (dial, value) => asList(dial.options).find((o) => o.key === value)?.label;

export default function VoiceZStyleZ() {
  const [chars, setChars] = useState(null);
  const [dials, setDials] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    Promise.all([api("/api/economy/characterz/"), api("/api/economy/voicez/")])
      .then(([c, v]) => { setChars(asList(c?.cast || c?.characters)); setDials(asList(v?.dials).filter((d) => d.group === "tone" && d.label)); })
      .catch((e) => setErr(e?.message || "Your voices didn't load."));
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4" data-tour="voicezstylez">
      <div className="re-card space-y-1">
        <h2 className="flex items-center gap-3 font-display text-xl font-extrabold">
          <IconImg icon="voicezstylez.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24" /> <span className="sr-only">VoiceZ StyleZ</span>
        </h2>
        <p className="text-sm text-white/60">Your characters' voices side by side. Free — nothing is spent or earned here.</p>
      </div>
      {err && <p role="alert" className="re-card text-sm text-mcz-ember">{err}</p>}
      {chars && chars.length === 0 && (
        <div className="re-card space-y-2">
          <p className="text-sm text-white/70">No characters yet — a voice belongs to a character.</p>
          <button className="re-btn !w-auto px-4" onClick={() => goToSpot("characterz", "")}>Make one in CharacterZ →</button>
        </div>
      )}
      {chars && chars.length > 0 && dials && (
        <div className="re-card overflow-x-auto">
          <p className="mb-1 text-[10px] text-white/40 sm:hidden">Swipe sideways to compare every character.</p>
          <table className="w-full min-w-[480px] text-left text-[12px]">
            <thead>
              <tr className="text-white/60">
                <th className="py-1 pr-3 font-normal" />
                {chars.map((c) => <th key={c.id} className="px-2 py-1 font-semibold text-white/85">{c.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {dials.map((dl) => (
                <tr key={dl.key} className="border-t border-white/10">
                  <th className="sticky left-0 bg-[#0b0b14] py-1 pr-3 font-normal text-white/60">{dl.label}</th>
                  {chars.map((c) => (
                    <td key={c.id} className="px-2 py-1 text-white/80">{optionLabel(dl, (c.spec || {})[dl.key]) || "—"}</td>
                  ))}
                </tr>
              ))}
              <tr className="border-t border-white/10">
                <th className="sticky left-0 bg-[#0b0b14] py-1 pr-3 align-top font-normal text-white/60">Summary</th>
                {chars.map((c) => <td key={c.id} className="px-2 py-1 align-top text-white/70">{c.voice_summary}</td>)}
              </tr>
            </tbody>
          </table>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="re-btn !w-auto px-4" onClick={() => goToSpot("characterz", "")}>Edit a character's voice →</button>
            <button className="re-btn !w-auto px-4" onClick={() => goToSpot("voicez", "")}>Your voices in VoiceZ →</button>
          </div>
        </div>
      )}
    </div>
  );
}
