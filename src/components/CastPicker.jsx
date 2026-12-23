// CastPicker — "Characters in it": the ONE cast list (CharacterZ: yours, the owner's, a group-mate's) offered by every maker.
// Decides nothing: the list and the maximum come from the maker's own GET, which reads the same server list everywhere.
export default function CastPicker({ characters, max = 6, value, onChange, disabled, what = "it" }) {
  if (!characters || characters.length === 0) return null;
  const toggle = (id) => onChange(value.includes(id) ? value.filter((i) => i !== id) : [...value, id].slice(0, max));
  return (
    <div className="space-y-1" data-tour="cast-picker">
      <p className="re-label">Characters in {what} (optional)</p>
      <p className="text-[11px] text-white/60">From CharacterZ. Up to {max}. Free.</p>
      <div className="flex flex-wrap gap-1.5">
        {characters.map((c) => (
          <button key={c.id} type="button" disabled={disabled} title={c.looks || ""} onClick={() => toggle(c.id)}
                  className={`pill text-[11px] ${value.includes(c.id) ? "!border-mcz-cyan !text-mcz-cyan" : ""}`}>{c.name}</button>
        ))}
      </div>
    </div>
  );
}
