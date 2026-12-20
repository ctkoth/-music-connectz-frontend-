import { useEffect, useState } from "react";
import { api } from "../api.js";
import { goToSpot } from "../goto.js";

// A checklist of the optional parts of a profile (PersonalitieZ, LanguageZ, NationalitieZ, birthday, ReligionZ, PoliticZ, PreferenceZ,
// SubstanceZ, HealthZ). `done` is a fact read from the profile; nothing is required and none of it is a score. Adult-only items are
// simply absent for a known minor (the server decides). A failed fetch renders nothing.
const SPOT = { personality: "personalitiez", health: "healthz" };

export default function ProfileChecklist() {
  const [d, setD] = useState(null);
  useEffect(() => { api("/api/economy/profile/checklist/").then(setD).catch(() => {}); }, []);
  if (!d || !d.items?.length) return null;
  return (
    <details className="re-card" data-tour="profile-checklist" open={d.done < d.total}>
      <summary className="cursor-pointer text-sm font-semibold text-white">Profile checklist · {d.done} of {d.total} <span className="text-emerald-300">· free</span></summary>
      <p className="mt-1 text-[11px] text-white/55">{d.note}</p>
      <ul className="mt-2 space-y-1">
        {d.items.map((i) => (
          <li key={i.key} className="flex flex-wrap items-center gap-2 text-[12px]">
            <span aria-hidden>{i.done ? "✅" : "⬜"}</span>
            <span className={i.done ? "text-white/60" : "text-white"}>{i.label}</span>
            {!i.done && <>
              <span className="text-white/55">{i.text}</span>
              <button type="button" className="rounded-md bg-mcz-cyan/10 px-2 py-0.5 font-semibold text-mcz-cyan hover:bg-mcz-cyan/20" onClick={() => goToSpot(i.key === "health" ? "healthz" : i.tab, SPOT[i.key] || i.key)}>Add it →</button>
            </>}
          </li>
        ))}
      </ul>
    </details>
  );
}
