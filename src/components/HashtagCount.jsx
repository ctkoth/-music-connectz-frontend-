import { countHint, countMax, platformFor } from "../hashtags.js";

export { hashtagBody } from "../hashtags.js";

// How many hashtags the member wants, most relevant first, and — when the screen sends the server's list — which
// platform the post is going to. Blank is "no preference" (the writer's own default, or the platform's when one is
// chosen), which is not the same as 0 ("none"), so the two are kept apart on screen and on the wire. Every number here
// is the server's: `max` is this surface's ceiling, and a platform's default and limit come from `platforms`.
export default function HashtagCount({ value, onChange, max = 30, className = "", platforms, platform = "", onPlatform }) {
  const chosen = platformFor(platform, platforms);
  const ceiling = countMax(chosen, max);
  const count = (
    <label className={`inline-flex items-center gap-1.5 text-[11px] text-white/60 ${className}`}>
      Hashtags
      <input type="number" min={0} max={ceiling} inputMode="numeric" data-nomemo="true"
             className="neon-input !w-16 !px-2 !py-1 text-[12px]" aria-label="Number of hashtags"
             placeholder={chosen && typeof chosen.default === "number" ? String(chosen.default) : "auto"} value={value}
             onChange={(e) => {
               const v = e.target.value;
               onChange(v === "" ? "" : Math.max(0, Math.min(ceiling, Math.floor(Number(v) || 0))));
             }} />
      <span className="text-white/55">{countHint(value, chosen)}</span>
    </label>
  );
  if (!Array.isArray(platforms) || platforms.length === 0 || typeof onPlatform !== "function") return count;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Hashtags for">
        <span className="text-[11px] text-white/60">For</span>
        {[{ key: "", label: "Any" }, ...platforms].map((p) => (
          <button key={p.key || "any"} type="button" aria-pressed={platform === p.key} onClick={() => onPlatform(p.key)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                    platform === p.key ? "border-mcz-cyan bg-mcz-cyan/15 text-mcz-cyan" : "border-white/15 text-white/70 hover:border-white/30"}`}>
            {p.label}
          </button>
        ))}
      </div>
      {chosen?.advice && <p className="text-[11px] leading-relaxed text-white/55">{chosen.advice}</p>}
      {count}
    </div>
  );
}
