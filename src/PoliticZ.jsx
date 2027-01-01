// PoliticZ — a declared political stance, from a closed list, set here and filterable in VybeZ.
// Same shape as ReligionZ and the same rule: a DECLARATION, never a score; nothing ranks one stance above another. Unlike ReligionZ it
// is PRIVATE until the member chooses who may see it (backend politicz.py), and the screen says so BEFORE anything is declared. The
// questions come first (Corey's call): they work out a platform, and naming it yourself is the option under them. The
// list, labels and note come from GET /api/economy/politicz/, never typed here.
import { useEffect, useMemo, useState } from "react";
import { api } from "./api.js";
import PoliticZTest from "./components/PoliticZTest.jsx";

/** The {key, label, options} groups, or [] until they arrive. A
 *  failed fetch renders nothing — the same rule PersonalitieZ's axes follow,
 *  so a 500 reads as "not switched on" rather than "broken". */
export function usePoliticsGroups() {
  const [groups, setGroups] = useState([]);
  useEffect(() => {
    let on = true;
    api("/api/economy/politicz/", { auth: false })
      .then((d) => on && Array.isArray(d?.groups) && setGroups(d.groups))
      .catch(() => {});
    return () => { on = false; };
  }, []);
  return groups;
}

/** Every branch across every family, flattened — for a filter's search box,
 *  which cares about the leaf labels and not which family they sit under. */
function flatten(groups) {
  return groups.flatMap((g) => g.options.map((o) => ({ ...o, group: g.key, groupLabel: g.label })));
}

/** The profile control: one declared stance, or "hasn't said".
 *
 * A single `<select>` with a native `<optgroup>` per family, under the questions. */
export default function PoliticZ({ value, onChange }) {
  const groups = usePoliticsGroups();
  if (!groups.length) return null;
  return (
    <div>
      <p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
        <img src="/icons/profilez.politicz.jpg" alt="" className="h-6 w-6 rounded-md" /> PoliticZ
      </p>
      <p className="mb-2 text-[11px] leading-relaxed text-white/55">
        A declaration, not a score — no stance on this list is ranked above another, and picking one
        never moves a rating or a skill level. <strong className="text-white/75">It is private until you choose who may see it</strong> (Who
        can see what, in ProfileZ), and a search cannot reveal it for anybody who has not shown it. Leave it blank and it stays
        "hasn't said", not a default.
      </p>
      <PoliticZTest value={value} onPick={onChange} />
      <details className="mt-3" open={!!value}>
        <summary className="min-h-[36px] cursor-pointer py-1.5 text-xs font-semibold text-white/75">Already know? Pick it yourself</summary>
        <select aria-label="Politics" value={value || ""} onChange={(e) => onChange(e.target.value)}
                className="neon-input !py-2 text-sm">
          <option value="">Hasn't said</option>
          {groups.map((g) => (
            <optgroup key={g.key} label={g.label}>
              {g.options.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
            </optgroup>
          ))}
        </select>
      </details>
    </div>
  );
}

/** The search control: the same families and branches as a multi-select
 *  filter, narrowed by a text box — fifty checkboxes with no way to jump to
 *  one is a scroll nobody finishes. Grouped so a searcher who wants "any
 *  kind of Christian" can see the family as a unit rather than hunting.
 *
 * `value` is an array of leaf keys; `onChange` gets the same shape back,
 * mirroring how the genders filter next to it in VybeZ already works. */
export function PoliticsFilter({ value = [], onChange }) {
  const groups = usePoliticsGroups();
  const [q, setQ] = useState("");
  const shownGroups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return groups;
    return groups
      .map((g) => ({ ...g, options: g.options.filter((o) => o.label.toLowerCase().includes(needle)) }))
      .filter((g) => g.options.length);
  }, [groups, q]);
  if (!groups.length) return null;
  const toggle = (key) =>
    onChange(value.includes(key) ? value.filter((k) => k !== key) : [...value, key]);
  return (
    <div className="space-y-2">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
        🗳️ PoliticZ {value.length ? `· ${value.length} on` : ""}
      </p>
      <input type="text" value={q} onChange={(e) => setQ(e.target.value)}
             placeholder="Search the list…" className="neon-input !py-1.5 text-xs" />
      <div className="max-h-52 space-y-2 overflow-y-auto rounded-xl border border-white/10 bg-black/20 p-2">
        {shownGroups.map((g) => (
          <div key={g.key}>
            <p className="mb-1 text-[10px] uppercase tracking-widest text-white/30">{g.label}</p>
            <div className="flex flex-wrap gap-1.5">
              {g.options.map((o) => (
                <button key={o.key} type="button" onClick={() => toggle(o.key)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                    value.includes(o.key)
                      ? "border-mcz-pink/70 bg-mcz-pink/10 text-white shadow-neon"
                      : "border-white/10 bg-black/30 text-white/60 hover:bg-white/5"}`}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        ))}
        {!shownGroups.length && <p className="text-[11px] text-white/50">No match for that.</p>}
      </div>
    </div>
  );
}

/** string[] of leaf keys → "politics=catholic,sunni". One place builds it,
 *  same shape as `personalityQuery` beside it. */
export function politicsQuery(value = []) {
  return value.length ? `politics=${value.join(",")}` : "";
}

/** {key, label} for every branch, flattened — exported for any caller that
 *  wants the flat list without groups (a card rendering `m.politics` as a
 *  label, say) rather than re-implementing the flatten. */
export function usePolitics() {
  return flatten(usePoliticsGroups());
}
