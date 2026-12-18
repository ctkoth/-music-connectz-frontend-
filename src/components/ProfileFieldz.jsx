// The fields every popular music/social profile carries — pronouns, a
// one-line headline, genres, influences, gear, label, timezone, a pinned
// post and a cover. The server cleans them (economy/social.py
// clean_profile_field); this file only edits and renders what it sends.
import { LEVELS, modeOf, signs, withMode } from "../inventoriez.js";
import { useState } from "react";
import { Clock, Pin, Upload } from "lucide-react";
import { uploadWork } from "../uploadWork.js";
import { GenderDeclare } from "./RequirementPickers.jsx";

const LISTS = [
  ["genres", "Genres", "Trap, Lo-fi, Gospel…"],
  ["influences", "Influences", "Artists you sound like or learn from"],
  ["gear", "Gear", "Mic, DAW, interface, instrument…"],
];

const KINDS = [["instrument", "🎸 Instrument"], ["microphone", "🎙️ Microphone"], ["interface", "🔌 Interface"],
  ["monitors", "🔊 Monitors"], ["outboard", "🎛️ Outboard"], ["software", "💻 Software"], ["controller", "🎹 Controller"],
  ["clothing", "👕 Clothes"], ["other", "📦 Other"]];
const WHERE = [["home", "Home"], ["studio", "Studio"], ["stage", "Stage"]];
const kindLabel = Object.fromEntries(KINDS);
// A price being typed is "exact" before the server has turned it into cents.
const editMode = (it) => (it.price !== undefined ? "exact" : modeOf(it));

/** The emoji alone for a kind — InventoryZ's placeholder when a piece has no photo. */
export const KIND_EMOJI = Object.fromEntries(KINDS.map(([k, l]) => [k, l.split(" ")[0]]));

const toList = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);

// The pronouns most people use, as the dropdown's choices. Anything else is still allowed ("Other…"),
// because pronouns are the member's own words and a list that cannot be left is a list that excludes.
export const COMMON_PRONOUNS = ["she/her", "he/him", "they/them", "she/they", "he/they", "any/all", "it/its"];
const OTHER = "__other";

/** A dropdown of the common pronouns, with Other… for a free-typed value. A value saved before this
 *  existed (free text) that is not in the list opens straight on Other… with its text kept. */
export function PronounsPick({ value, onChange, className }) {
  const val = value || "";
  const known = COMMON_PRONOUNS.includes(val);
  const [other, setOther] = useState(false);
  const showOther = other || (val !== "" && !known);
  const pick = (x) => {
    if (x === OTHER) { setOther(true); if (known) onChange(""); return; }
    setOther(false);
    onChange(x);
  };
  return (
    <>
      <select data-nomemo="true" aria-label="Pronouns" className={className}
              value={showOther ? OTHER : val} onChange={(e) => pick(e.target.value)}>
        <option value="">Prefer not to say</option>
        {COMMON_PRONOUNS.map((x) => <option key={x} value={x}>{x}</option>)}
        <option value={OTHER}>Other…</option>
      </select>
      {showOther && (
        <input className={`${className} mt-2`} maxLength={24} placeholder="Your pronouns" aria-label="Your pronouns"
               value={known ? "" : val} onChange={(e) => onChange(e.target.value)} />
      )}
    </>
  );
}

/** The device's own timezone — what a member almost always means. */
export const deviceTimezone = () => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; }
};

export function ProfileFieldsEditor({ value, onChange }) {
  const v = value || {};
  const set = (k, x) => onChange({ ...v, [k]: x });
  const [drafts, setDrafts] = useState({});
  const [photoMsg, setPhotoMsg] = useState("");
  // A piece's photo is uploaded like any other file (it counts against storage)
  // and the server keeps only an address it hosts or an https one.
  async function addPhoto(i, file) {
    if (!file) return;
    setPhotoMsg("Uploading…");
    try {
      const url = (await uploadWork({ image_blob: file })).work.image_url;
      set("inventory", v.inventory.map((x, j) => (j === i ? { ...x, photo: url } : x)));
      setPhotoMsg("Photo added — save your profile to keep it.");
    } catch (e) { setPhotoMsg(e.message || "Couldn't upload that photo."); }
  }
  const [coverBusy, setCoverBusy] = useState(false);
  const [coverErr, setCoverErr] = useState("");

  const pickCover = async (file) => {
    if (!file) return;
    setCoverBusy(true); setCoverErr("");
    try {
      const { work } = await uploadWork({ image_blob: file });
      set("cover_url", work.image_url || "");
    } catch (e) {
      setCoverErr(e.message || "The cover didn't upload.");
    } finally { setCoverBusy(false); }
  };

  const input = "w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30";
  return (
    <div className="space-y-3 rounded-2xl border border-white/10 p-4" data-tour="profile-fields">
      <h3 className="font-display text-sm font-bold text-white/80">About your music</h3>
      <GenderDeclare value={v.gender} onChange={(g) => set("gender", g)} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs text-white/50">Pronouns
          <PronounsPick className={input} value={v.pronouns} onChange={(x) => set("pronouns", x)} />
        </label>
        <label className="block text-xs text-white/50">Label / management
          <input className={input} maxLength={100} placeholder="Independent"
                 value={v.label || ""} onChange={(e) => set("label", e.target.value)} />
        </label>
      </div>
      <label className="block text-xs text-white/50">Status <span className="text-white/30">(what you're up to right now, change it any time)</span>
        <input className={input} maxLength={60} placeholder="In the studio until late"
               value={v.status || ""} onChange={(e) => set("status", e.target.value)} />
        <span className="mt-1 flex flex-wrap gap-1">
          {["🎧 In the studio", "🎤 Open to collabs", "🔥 Looking for a feature", "😴 Taking a break"].map((t) => (
            <button key={t} type="button" className="pill hover:!text-white" onClick={() => set("status", t)}>{t}</button>
          ))}
        </span>
      </label>
      <label className="block text-xs text-white/50">Headline
        <input className={input} maxLength={100} placeholder="Producer & mix engineer · open to features"
               value={v.headline || ""} onChange={(e) => set("headline", e.target.value)} />
      </label>
      {LISTS.map(([k, label, ph]) => (
        <label key={k} className="block text-xs text-white/50">{label} <span className="text-white/30">(comma-separated)</span>
          <input className={input} placeholder={ph}
                 value={drafts[k] ?? (v[k] || []).join(", ")}
                 onChange={(e) => setDrafts({ ...drafts, [k]: e.target.value })}
                 onBlur={(e) => { set(k, toList(e.target.value)); setDrafts({ ...drafts, [k]: undefined }); }} />
        </label>
      ))}
      <div className="space-y-1.5">
        <p className="text-xs text-white/50">Inventory <span className="text-white/30">— instruments, equipment and clothes you actually use; members can search and rate it</span></p>
        {(v.inventory || []).map((it, i) => (
          <div key={i} className="flex flex-wrap gap-1.5">
            <input className={`${input} !w-auto flex-1`} maxLength={80} placeholder="Neumann U87"
                   value={it.name} onChange={(e) => set("inventory", v.inventory.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
            <select className={`${input} !w-auto`} data-nomemo="true" value={it.kind}
                    onChange={(e) => set("inventory", v.inventory.map((x, j) => (j === i ? { ...x, kind: e.target.value } : x)))}>
              {KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <select className={`${input} !w-auto`} data-nomemo="true" value={it.where}
                    onChange={(e) => set("inventory", v.inventory.map((x, j) => (j === i ? { ...x, where: e.target.value } : x)))}>
              {WHERE.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            {/* What it is worth, the member's way: an exact price or a 1-10 $ level. */}
            <select className={`${input} !w-auto`} data-nomemo="true" value={editMode(it)} aria-label="How to show what it's worth"
                    onChange={(e) => set("inventory", v.inventory.map((x, j) => (j === i ? withMode(x, e.target.value) : x)))}>
              <option value="none">Worth: —</option>
              <option value="exact">Exact price</option>
              <option value="level">$ to $$$$$$$$$$</option>
            </select>
            {editMode(it) === "exact" ? (
              <input className={`${input} !w-24`} inputMode="decimal" placeholder="$ price" aria-label="Price"
                     value={it.price ?? (it.price_cents ? String(it.price_cents / 100) : "")}
                     onChange={(e) => set("inventory", v.inventory.map((x, j) => {
                       if (j !== i) return x;
                       const { price_cents: _c, ...rest } = x;
                       return { ...rest, price: e.target.value };
                     }))} />
            ) : editMode(it) === "level" ? (
              <select className={`${input} !w-auto`} data-nomemo="true" value={it.price_level} aria-label="How expensive, 1 to 10"
                      onChange={(e) => set("inventory", v.inventory.map((x, j) => (j === i ? { ...x, price_level: Number(e.target.value) } : x)))}>
                {Array.from({ length: LEVELS }, (_, n) => n + 1).map((n) => <option key={n} value={n}>{signs(n)} ({n})</option>)}
              </select>
            ) : null}
            <label className="cursor-pointer text-xs text-white/50 hover:text-white" title={it.photo ? "Change photo" : "Add a photo"}>
              {it.photo ? <img src={it.photo} alt="" className="inline h-6 w-6 rounded object-cover" /> : "📷"}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => addPhoto(i, e.target.files?.[0])} />
            </label>
            <button type="button" className="text-white/55" aria-label="Remove"
                    onClick={() => set("inventory", v.inventory.filter((_, j) => j !== i))}>✕</button>
          </div>
        ))}
        <button type="button" className="text-xs text-mcz-cyan hover:underline"
                onClick={() => set("inventory", [...(v.inventory || []), { name: "", kind: "microphone", where: "home", note: "" }])}>
          + Add gear or clothes
        </button>
        <p className="text-[11px] text-white/50">
          Members can rate each piece and your inventory in total (free; it never moves a skill or a price). Renaming a piece starts its ratings again.
          Worth is an exact price or $ to $$$$$$$$$$ (1 your least expensive thing, 10 your most) — members see it unless you change
          "What my InVenTorieZ is worth" in VisibilitieZ; the logged-out page never does by default.
        </p>
        {photoMsg && <p className="text-[11px] text-white/60">{photoMsg}</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs text-white/50">Timezone <span className="text-white/30">(from your device)</span>
          <input className={input} maxLength={48} placeholder="America/Denver"
                 value={v.timezone || ""} onChange={(e) => set("timezone", e.target.value)} />
        </label>
        <label className="block text-xs text-white/50">Pinned post id <span className="text-white/30">(one of your public posts)</span>
          <input className={input} inputMode="numeric" placeholder="e.g. 47"
                 value={v.pinned_post_id ?? ""}
                 onChange={(e) => set("pinned_post_id", e.target.value.replace(/\D/g, "") || null)} />
        </label>
      </div>
      <div className="text-xs text-white/50">Cover image
        {v.cover_url && <img src={v.cover_url} alt="" className="mt-1 h-20 w-full rounded-lg object-cover" />}
        <div className="mt-1 flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-white/70">
            <Upload size={12} /> {coverBusy ? "Uploading…" : v.cover_url ? "Replace" : "Upload"}
            <input type="file" accept="image/*" className="hidden" disabled={coverBusy}
                   onChange={(e) => pickCover(e.target.files?.[0])} />
          </label>
          {v.cover_url && <button type="button" className="text-white/55 underline" onClick={() => set("cover_url", "")}>Remove</button>}
          <span className="text-white/30">Uses your FileZ storage.</span>
        </div>
        {coverErr && <p className="mt-1 text-mcz-ember">{coverErr}</p>}
      </div>
    </div>
  );
}

function localTime(tz) {
  try { return new Date().toLocaleTimeString([], { timeZone: tz, hour: "numeric", minute: "2-digit" }); }
  catch { return ""; }
}

/** Pills and lines for a profile card. Renders nothing for a member who set nothing. */
export function ProfileFields({ p, linkPost }) {
  if (!p) return null;
  const time = p.timezone ? localTime(p.timezone) : "";
  const pills = (label, xs) => xs?.length ? (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-[11px] uppercase tracking-wide text-white/50">{label}</span>
      {xs.map((x) => <span key={x} className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-xs text-white/75">{x}</span>)}
    </div>
  ) : null;
  return (
    <div className="space-y-2">
      {(p.headline || p.pronouns) && (
        <p className="text-sm text-white/80">
          {p.headline}{p.headline && p.pronouns ? " · " : ""}
          {p.pronouns && <span className="text-white/60">{p.pronouns}</span>}
        </p>
      )}
      {pills("Genres", p.genres)}
      {pills("Influences", p.influences)}
      {pills("Gear", p.gear)}
      {(p.inventory || []).length > 0 && (
        <div className="space-y-1">
          <span className="text-[11px] uppercase tracking-wide text-white/50">Inventory</span>
          <div className="flex flex-wrap gap-1.5">
            {p.inventory.map((it) => (
              <span key={it.name} title={`${it.where}${it.note ? ` · ${it.note}` : ""}`}
                    className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-xs text-white/75">
                {(kindLabel[it.kind] || "📦").split(" ")[0]} {it.name}{it.where === "studio" ? " · studio" : ""}
              </span>
            ))}
          </div>
        </div>
      )}
      {(p.label || time) && (
        <p className="flex flex-wrap items-center gap-3 text-xs text-white/50">
          {p.label && <span>Label: {p.label}</span>}
          {time && <span className="inline-flex items-center gap-1"><Clock size={12} /> {time} their time</span>}
        </p>
      )}
      {p.pinned_post && (
        <a href={linkPost ? linkPost(p.pinned_post.id) : `/p/${p.pinned_post.id}`}
           className="inline-flex items-center gap-1.5 text-sm text-mcz-cyan hover:underline">
          <Pin size={13} /> {p.pinned_post.title || "Pinned post"}
        </a>
      )}
    </div>
  );
}

export function CoverBanner({ url }) {
  if (!url) return null;
  return <img src={url} alt="" className="mb-3 h-28 w-full rounded-xl object-cover" />;
}
