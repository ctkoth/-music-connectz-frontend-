import { useEffect, useState } from "react";
import { api } from "../api.js";
import { goToSpot } from "../goto.js";

// A checklist of the optional parts of a profile (PersonalitieZ, LanguageZ, NationalitieZ, birthday, ReligionZ, PoliticZ, PreferenceZ,
// SubstanceZ, HealthZ). `done` is a fact read from the profile; nothing is required and none of it is a score. Adult-only items are
// simply absent for a known minor (the server decides). A failed fetch renders nothing.
const SPOT = { personality: "personalitiez", health: "healthz" };

const go = (i) => goToSpot(i.key === "health" ? "healthz" : i.tab, SPOT[i.key] || i.key);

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
          <li key={i.key} className="text-[12px]">
            <button type="button" onClick={() => go(i)} aria-label={`${i.done ? "Edit" : "Set"} ${i.label}`}
              className="flex w-full items-center gap-2 rounded-md px-1 py-1.5 text-left hover:bg-white/5">
              <span aria-hidden>{i.done ? "✅" : "⬜"}</span>
              <span className={`flex-1 ${i.done ? "text-white/70" : "font-semibold text-white"}`}>{i.label}</span>
              <span className="font-semibold text-mcz-cyan">{i.done ? "Edit →" : "Add it →"}</span>
            </button>
            {!i.done && <p className="pl-8 pr-1 text-white/55">{i.text}</p>}
          </li>
        ))}
      </ul>
    </details>
  );
}
