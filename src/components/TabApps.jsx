import { useState } from "react";
import { IconImg, iconSources } from "../IconImg.jsx";
import { goToSpot } from "../goto.js";
import TabInfoModal from "./TabInfoModal.jsx";
import { appsFor, openPlan, STATUS_LABEL, SOON } from "../tabApps.js";

// The apps inside a tab, as icons on that tab's own page. Pressing one opens a modal that says what it is in Corey's voice and,
// only when it can really be opened, a button that goes there. It decides nothing and spends nothing: the list, the status
// and the words are `tabApps.js`, and an app that is not built says so and is offered no door.
export default function TabApps({ tab }) {
  const [shown, setShown] = useState(null);
  const apps = appsFor(tab);
  if (!apps.length) return null;
  const plan = openPlan(shown);
  return (
    <section data-tour="tab-apps" aria-label="Apps in this tab" className="mb-3">
      <div className="flex flex-wrap gap-2">
        {apps.map((a) => (
          <button key={a.key} type="button" onClick={() => setShown(a)} aria-haspopup="dialog" data-tab-app={a.key}
                  title={`${a.name} — ${STATUS_LABEL[a.status]}`}
                  className={`flex w-[76px] flex-col items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-2 text-center hover:border-mcz-cyan/50 ${a.status === SOON ? "opacity-60" : ""}`}>
            {iconSources(a.icon).length
              ? <IconImg icon={a.icon} alt="" className="h-10 w-10 rounded-lg object-cover" fallback={<span className="text-3xl">{a.emoji}</span>} />
              : <span className="text-3xl" aria-hidden="true">{a.emoji}</span>}
            <span className="w-full break-words text-[10px] font-semibold leading-tight text-white/80">{a.name}</span>
          </button>
        ))}
      </div>
      <TabInfoModal open={!!shown} onClose={() => setShown(null)} icon={shown && iconSources(shown.icon).length ? shown.icon : ""}
                    title={shown ? `${shown.name} ${shown.emoji}` : ""} about={shown?.line || ""}
                    badge={shown ? STATUS_LABEL[shown.status] : ""}>
        {plan && (
          <button type="button" className="mt-4 w-full rounded-xl border border-mcz-cyan px-3 py-2 text-sm font-semibold text-white hover:bg-mcz-cyan/15"
                  onClick={() => { const p = plan; setShown(null); goToSpot(p.tab, p.target); }}>
            Open {shown.name}
          </button>
        )}
      </TabInfoModal>
    </section>
  );
}
