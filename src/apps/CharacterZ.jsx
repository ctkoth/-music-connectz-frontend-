// CharacterZ — FaceZ with PersonalitieZ, and a voice. The cast MangaZ draws and writes.
//
// Decides nothing: the limit, the dials, the axes and the likeness rule are all
// /api/economy/characterz/. A look is a drawing or your own face, never another real
// person's, and the screen says so before anything is picked.
import { useEffect, useState } from "react";
import { voiceArt } from "../voiceArt.js";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { IconImg } from "../IconImg.jsx";
import { goToSpot } from "../goto.js";
import PlansLink from "../components/PlansLink.jsx";
import { onHandoff } from "../handoff.js";
import LoadGate from "../components/LoadGate.jsx";
import Empty from "../components/Empty.jsx";
import PersonalitieZ from "../PersonalitieZ.jsx";
import InterestPicker from "../components/InterestPicker.jsx";
import SendTo from "../components/SendTo.jsx";

const blank = { name: "", looks: "", bio: "", personality: "", hobbies: [], spec: {}, sample: "", upload_id: null, look_attested: false, min_tier: "", share_groups: [], details: {} };

const NICE = (k) => String(k).replace(/_/g, " ");

const tagsOf = (v) => (v || []).join(", ");
const splitTags = (s) => s.split(",").map((x) => x.trimStart()).filter((x, i, a) => x !== "" || i === a.length - 1);

// Everything a profile holds, for a character: declared by the maker, fiction, never scored. Options are the server's.
function Details({ o, value, onChange }) {
  if (!o) return null;
  const set = (k, v) => { const n = { ...value }; if (v === "" || v == null || (Array.isArray(v) && v.length === 0) ||
                                  (typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0)) delete n[k]; else n[k] = v; onChange(n); };
  const text = (k, label, rows) => (
    <label className="block space-y-1">
      <span className="text-[11px] text-white/60">{label}</span>
      {rows ? <textarea className="neon-input text-sm" rows={rows} maxLength={o.text[k]} value={value[k] || ""} onChange={(e) => set(k, e.target.value)} />
            : <input className="neon-input !py-2 text-sm" maxLength={o.text[k]} value={value[k] || ""} onChange={(e) => set(k, e.target.value)} />}
    </label>
  );
  const tags = (k, label, ph) => (
    <label className="block space-y-1">
      <span className="text-[11px] text-white/60">{label}</span>
      <input className="neon-input !py-2 text-sm" placeholder={ph} maxLength={400} value={tagsOf(value[k])} onChange={(e) => set(k, splitTags(e.target.value))} />
    </label>
  );
  const groupedSelect = (k, label, groups) => (
    <label className="block space-y-1">
      <span className="text-[11px] text-white/60">{label}</span>
      <select className="neon-input !py-2 text-sm" data-nomemo="true" value={value[k] || ""} onChange={(e) => set(k, e.target.value)}>
        <option value="">Hasn't said</option>
        {(groups || []).map((g) => <optgroup key={g.key} label={g.label}>{g.leaves.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}</optgroup>)}
      </select>
    </label>
  );
  const langs = value.languages || {};
  const subs = value.substances || {};
  return (
    <details className="space-y-3" data-tour="characterz-details" open={Object.keys(value).length > 0}>
      <summary className="re-label cursor-pointer">Profile — who they are</summary>
      <p className="text-[11px] text-white/60">All of it is declared by you, for a character. None of it is scored or about a real person.</p>
      {text("biography", "Biography", 4)}
      {text("appearance", "Appearance", 3)}
      {tags("characteristics", "Characteristics", "stubborn, generous, a terrible liar")}
      {tags("interests", "Interests", "tide pools, vinyl, old maps")}
      {tags("dislikes", "Dislikes", "mornings, small talk")}
      {text("secrets", "Secrets — they know these; the writer keeps them hidden unless the story reveals them. Others you share them with never read this.", 2)}
      <div className="grid gap-2 sm:grid-cols-2">
        {text("occupation", "Occupation")}{text("location", "Where they live")}
        {text("species", "Species")}{text("gender", "Gender")}{text("pronouns", "Pronouns")}
        <label className="block space-y-1"><span className="text-[11px] text-white/60">Age</span>
          <input className="neon-input !py-2 text-sm" type="number" min={0} max={9999} value={value.age ?? ""} onChange={(e) => set("age", e.target.value)} /></label>
        <label className="block space-y-1"><span className="text-[11px] text-white/60">Relationship status</span>
          <select className="neon-input !py-2 text-sm" data-nomemo="true" value={value.relationship_status || ""} onChange={(e) => set("relationship_status", e.target.value)}>
            <option value="">Hasn't said</option>
            {o.relationships.filter((r) => r !== "unsaid").map((r) => <option key={r} value={r}>{NICE(r)}</option>)}
          </select></label>
        {groupedSelect("religion", "Religion", o.religion_groups)}
        {groupedSelect("politics", "Politics", o.politics_groups)}
      </div>
      <div className="space-y-1">
        <span className="text-[11px] text-white/60">Languages</span>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(langs).map(([k, lv]) => (
            <button key={k} type="button" className="pill text-[11px]" title="Remove" onClick={() => { const n = { ...langs }; delete n[k]; set("languages", n); }}>
              {o.languages.find((l) => l.key === k)?.label || k} · {lv} ✕</button>
          ))}
        </div>
        <select className="neon-input !py-2 text-sm" data-nomemo="true" value="" onChange={(e) => e.target.value && set("languages", { ...langs, [e.target.value]: "fluent" })}>
          <option value="">+ Add a language</option>
          {o.languages.filter((l) => !langs[l.key]).map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}
        </select>
        {Object.keys(langs).map((k) => (
          <div key={k} className="flex flex-wrap items-center gap-1.5 text-[11px] text-white/60"><span className="w-28">{o.languages.find((l) => l.key === k)?.label || k}</span>
            {o.levels.map((lv) => <button key={lv} type="button" onClick={() => set("languages", { ...langs, [k]: lv })}
              className={`pill text-[11px] ${langs[k] === lv ? "!border-mcz-cyan !text-mcz-cyan" : ""}`}>{lv}</button>)}</div>
        ))}
      </div>
      {o.substances?.length > 0 && !o.no_substances && (
        <div className="space-y-1">
          <span className="text-[11px] text-white/60">Substances (the character's; left out if your own profile is a teen's)</span>
          {o.substances.map((s) => (
            <div key={s.key} className="flex flex-wrap items-center gap-1.5 text-[11px] text-white/60"><span className="w-28">{s.label}</span>
              {o.frequencies.map((fq) => <button key={fq.key} type="button"
                onClick={() => set("substances", subs[s.key] === fq.key ? Object.fromEntries(Object.entries(subs).filter(([k]) => k !== s.key)) : { ...subs, [s.key]: fq.key })}
                className={`pill text-[11px] ${subs[s.key] === fq.key ? "!border-mcz-cyan !text-mcz-cyan" : ""}`}>{fq.label}</button>)}</div>
          ))}
        </div>
      )}
    </details>
  );
}

const TIER_WORD = { free: "Free", premium: "Premium", statz: "StatZ" };

// Who else may cast this character. Decides nothing: the tiers and the member's own groups are the server's.
function Sharing({ d, f, set }) {
  const groups = d.my_groups || [];
  const picked = f.share_groups || [];
  const toggle = (id) => set("share_groups", picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
  if (!d.can_gate && groups.length === 0) return null;
  return (
    <div className="space-y-2" data-tour="characterz-share">
      <p className="re-label">Share</p>
      {d.can_gate && (
        <div className="space-y-1">
          <p className="text-[11px] text-white/60">Owner: let members cast this character, by membership. Private is the default.</p>
          <div className="flex flex-wrap gap-1.5">
            {[["", "Private"], ...(d.gate_tiers || []).map((t) => [t, `${TIER_WORD[t] || t} and up`])].map(([k, label]) => (
              <button key={k || "none"} type="button" onClick={() => set("min_tier", k)}
                      className={`pill text-[11px] ${(f.min_tier || "") === k ? "!border-mcz-cyan !text-mcz-cyan" : ""}`}>{label}</button>
            ))}
          </div>
        </div>
      )}
      {groups.length > 0 && (
        <div className="space-y-1">
          <p className="text-[11px] text-white/60">Let the people in these groups cast them. They see "shared by you", never which group they are in. Free.</p>
          <div className="flex flex-wrap gap-1.5">
            {groups.map((g) => (
              <button key={g.id} type="button" onClick={() => toggle(g.id)}
                      className={`pill text-[11px] ${picked.includes(g.id) ? "!border-mcz-cyan !text-mcz-cyan" : ""}`}>{g.title || "Untitled group"}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Editor({ d, start, onSaved, onCancel }) {
  const [f, setF] = useState(start || blank);
  const [images, setImages] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    api("/api/economy/uploads/").then((r) => setImages((r.uploads || []).filter((u) => String(u.content_type).startsWith("image"))))
      .catch(() => setImages([]));
  }, []);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  async function save() {
    setBusy(true); setErr("");
    try {
      const body = { name: f.name, looks: f.looks, bio: f.bio, personality: f.personality, hobbies: f.hobbies || [], spec: f.spec, sample: f.sample,
                     upload_id: f.upload_id || null, look_attested: f.look_attested,
                     details: f.details || {}, share_groups: f.share_groups || [], ...(d.can_gate ? { min_tier: f.min_tier || "" } : {}) };
      const r = start?.id ? await api(`/api/economy/characterz/${start.id}/`, { method: "PATCH", body })
                          : await api("/api/economy/characterz/", { method: "POST", body });
      onSaved(r);
    } catch (e) { setErr(e.message || "Couldn't save that character."); }
    finally { setBusy(false); }
  }
  return (
    <div className="re-card space-y-3">
      <input className="neon-input !py-2" placeholder="Name" maxLength={60} value={f.name} onChange={(e) => set("name", e.target.value)} aria-label="Name" />
      <div className="space-y-1">
        <p className="re-label">Look</p>
        <p className="text-[11px] text-mcz-gold">{d.likeness}</p>
        <div className="flex flex-wrap gap-2">
          {(images || []).slice(0, 24).map((u) => (
            <button key={u.id} type="button" onClick={() => set("upload_id", f.upload_id === u.id ? null : u.id)}
                    className={`h-16 w-16 overflow-hidden rounded-lg ring-2 ${f.upload_id === u.id ? "ring-mcz-cyan" : "ring-transparent"}`}>
              <img src={u.url} alt={u.name} className="h-full w-full object-cover" />
            </button>
          ))}
          {images && images.length === 0 && <Empty className="text-xs" text="No images in FileZ yet." action="Add one" onAction={() => goToSpot("filez", "filez-list")} />}
        </div>
        {f.upload_id && (
          <label className="flex items-center gap-2 text-xs text-white/70">
            <input type="checkbox" checked={f.look_attested} onChange={(e) => set("look_attested", e.target.checked)} />
            This is a drawing, or my own face.
          </label>
        )}
        <input className="neon-input !py-2 text-sm" placeholder="Their look in words (helps keep them consistent)" maxLength={300}
               value={f.looks} onChange={(e) => set("looks", e.target.value)} aria-label="Looks" />
      </div>
      <div className="space-y-1">
        <p className="re-label">Personality</p>
        <PersonalitieZ value={f.personality} onChange={(v) => set("personality", v)} />
      </div>
      <div className="space-y-2">
        <p className="re-label">Hobbies</p>
        <p className="text-[11px] text-white/60">What they like doing. Their lines in MangaZ can lean on it. It is flavour — nothing here is scored.</p>
        <input className="neon-input !py-2 text-sm" placeholder="street racing, pottery, night markets" maxLength={400}
               value={(f.hobbies || []).join(", ")}
               onChange={(e) => set("hobbies", e.target.value.split(",").map((s) => s.trimStart()).filter((s, i, a) => s !== "" || i === a.length - 1))}
               aria-label="Hobbies" />
        <InterestPicker
          persona={{ key: "", name: f.name, skills: [] }}
          title="🎙️ Say what they're into"
          placeholder="She's always sketching on the train and collecting synth pedals…"
          kept="Nothing you say is stored. Only the hobbies you pick are kept."
          interests={f.hobbies || []}
          setInterests={(list) => set("hobbies", list)}
        />
      </div>
      <div className="space-y-2">
        <p className="re-label">Voice</p>
        <textarea className="neon-input text-sm" rows={2} placeholder="Who they are, how they talk" maxLength={1200}
                  value={f.bio} onChange={(e) => set("bio", e.target.value)} aria-label="Who they are" />
        {d.dials.filter((x) => x.type === "choice" || x.group).map((dl, i, all) => (
          <div key={dl.key} className="flex flex-wrap items-center gap-1.5">
            {dl.group_label && dl.group !== all[i - 1]?.group && dl.group !== "tone" && (
              <p className="w-full pt-1 text-[11px] font-semibold text-mcz-cyan">{dl.group_label}</p>
            )}
            <span className="w-28 text-[11px] text-white/50">{dl.label}</span>
            {dl.options.map((o) => (
              <button key={o.key} type="button" title={o.result}
                      onClick={() => set("spec", { ...f.spec, [dl.key]: o.key })}
                      className={`pill text-[11px] ${(f.spec?.[dl.key] ?? dl.default) === o.key ? "!border-mcz-cyan !text-mcz-cyan" : ""}`}>{o.label}</button>
            ))}
          </div>
        ))}
        <textarea className="neon-input text-sm" rows={2} placeholder="A few lines in their voice (optional)" maxLength={2000}
                  value={f.sample} onChange={(e) => set("sample", e.target.value)} aria-label="Sample" />
      </div>
      <Details o={d.details_options} value={f.details || {}} onChange={(v) => set("details", v)} />
      <Sharing d={d} f={f} set={set} />
      <div className="flex gap-2">
        <button className="neon-btn-primary !w-auto px-5" disabled={busy || !f.name.trim() || (f.upload_id && !f.look_attested)} onClick={save}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : null} Save character <span className="text-emerald-300">Free</span>
        </button>
        <button className="text-sm text-white/50" onClick={onCancel}>Cancel</button>
      </div>
      {err && <p role="alert" className="text-xs text-mcz-ember">{err}</p>}
    </div>
  );
}

// Characters other people made that this member may cast, and the ones a higher tier would open.
function SharedCast({ d }) {
  const open = [...(d.shared || []).map((c) => ({ ...c, from: "from us" })), ...(d.from_groups || []).map((c) => ({ ...c, from: `shared by @${c.by}` }))];
  const locked = d.shared_locked || [];
  if (open.length === 0 && locked.length === 0) return null;
  return (
    <div className="re-card space-y-2" data-tour="characterz-shared">
      <p className="text-xs font-semibold uppercase tracking-widest text-white/60">You can cast these · free, and not counted against your plan</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {open.map((c) => (
          <div key={c.id} className="flex gap-3">
            {c.image ? <img src={c.image} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
                     : <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-white/5 text-2xl">🎭</div>}
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{c.name}</p>
              <p className="text-[11px] text-white/55">{c.from}</p>
              <button className="re-link text-xs" onClick={() => goToSpot("mangaz", "mangaz-new")}>Use in MangaZ →</button>
            </div>
          </div>
        ))}
        {locked.map((c) => (
          <div key={c.id} className="flex gap-3 opacity-80">
            {c.image ? <img src={c.image} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover grayscale" />
                     : <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-white/5 text-2xl">🔒</div>}
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{c.name}</p>
              <p className="text-[11px] text-mcz-gold">Opens with {TIER_WORD[c.needs] || c.needs}</p>
              <PlansLink />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CharacterZ() {
  const [d, setD] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [edit, setEdit] = useState(null);
  const load = () => api("/api/economy/characterz/").then((r) => { setD(r); setLoadErr(""); })
    .catch((e) => setLoadErr(e.message || "CharacterZ didn't load."));
  useEffect(() => { load(); }, []);
  // From ImageZ: "Make a character from it" opens a new character with that picture as the look.
  useEffect(() => onHandoff("characterz", (p) => { if (p?.upload_id) setEdit({ ...blank, upload_id: p.upload_id }); }), []);
  if (!d) return <LoadGate error={loadErr} what="your characters" onRetry={load} />;
  const mine = d.characters.filter((c) => !c.min_tier);
  const full = mine.length >= d.limit;

  async function remove(c) {
    if (!window.confirm(`Delete ${c.name}? Pages already made keep their drawings.`)) return;
    try { await api(`/api/economy/characterz/${c.id}/`, { method: "DELETE" }); load(); } catch (e) { setLoadErr(e.message); }
  }
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4">
      <div className="re-card space-y-1">
        <h2 className="flex items-center gap-3 font-display text-xl font-extrabold">
          <IconImg icon="characterz.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24" /> <span className="sr-only">CharacterZ</span>
        </h2>
        <p className="text-sm text-white/60">A face, a personality and a voice. MangaZ draws them and writes their lines in that voice.</p>
        <p className="text-[11px] text-white/55">{mine.length} / {d.limit} on your plan
          {d.tiers?.statz > d.limit ? ` · StatZ holds ${d.tiers.statz}` : ""}{d.tiers?.statz > d.limit && <> <PlansLink /></>}</p>
      </div>
      {d.from_us?.length > 0 && (
        <div className="re-card space-y-2" data-tour="characterz-from-us">
          <p className="text-xs font-semibold uppercase tracking-widest text-white/60">From us · everybody has these</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {d.from_us.map((c) => (
              <div key={c.key} className="flex gap-3">
                {voiceArt(c.key) ? <img src={voiceArt(c.key)} alt={c.name} loading="lazy" className="h-20 w-20 shrink-0 rounded-lg object-cover" />
                                 : <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-white/5 text-2xl">{c.emoji || "🎭"}</div>}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="font-semibold">{c.name} {c.type && <span className="text-[11px] font-normal text-white/55">({c.type})</span>}</p>
                  <p className="line-clamp-3 text-[12px] text-white/60">{c.bio}</p>
                  <button className="re-link text-xs" onClick={() => goToSpot("voicez", "voicez-characters")}>Pick where they speak →</button>
                </div>
              </div>
            ))}
          </div>
          {d.from_us_note && <p className="text-[11px] text-white/55">{d.from_us_note}</p>}
        </div>
      )}
      {edit ? (
        <Editor d={d} start={edit === "new" ? null : edit} onCancel={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />
      ) : (
        <div className="flex flex-wrap gap-2">
          <button className="neon-btn-primary !w-auto px-4" disabled={full} onClick={() => setEdit("new")}><Plus size={14} /> New character</button>
          {d.characters.length > 0 && (
            <button className="re-btn !w-auto px-4" onClick={() => goToSpot("mangaz", "mangaz-new")}>Make a page in MangaZ →</button>
          )}
          {full && <span className="text-xs text-mcz-ember">Your plan holds {d.limit}. Remove one, or upgrade for more.</span>}
        </div>
      )}
      {d.characters.length === 0 && !edit && <Empty text="No characters yet. Make the first one above." />}
      <SharedCast d={d} />
      <div className="grid gap-3 sm:grid-cols-2">
        {d.characters.map((c) => (
          <div key={c.id} className="re-card flex gap-3">
            {c.image ? <img src={c.image} alt="" className="h-20 w-20 shrink-0 rounded-lg object-cover" />
                     : <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-white/5 text-2xl">🎭</div>}
            <div className="min-w-0 flex-1 space-y-1">
              {c.min_tier && <p className="text-[11px] text-mcz-gold">Shared with {TIER_WORD[c.min_tier]} and up</p>}
              {(c.share_groups || []).length > 0 && <p className="text-[11px] text-mcz-cyan">Shared with {c.share_groups.length} of your groups</p>}
              <p className="font-semibold">{c.name} {c.personality && <span className="text-[11px] text-white/55">{c.personality.replace(/-/g, "·")}</span>}</p>
              <p className="text-[12px] text-white/55">{c.voice_summary}</p>
              {c.bio && <p className="line-clamp-2 text-[12px] text-white/60">{c.bio}</p>}
              {c.details?.biography && <p className="line-clamp-2 text-[12px] text-white/60">{c.details.biography}</p>}
              {c.details?.characteristics?.length > 0 && <p className="line-clamp-1 text-[11px] text-white/60">✨ {c.details.characteristics.join(", ")}</p>}
              {c.hobbies?.length > 0 && <p className="line-clamp-1 text-[11px] text-white/60">🎯 {c.hobbies.join(", ")}</p>}
              <div className="flex gap-3 text-xs">
                <button className="re-link" onClick={() => setEdit(c)}>Edit</button>
                <button className="text-white/55 hover:text-mcz-ember" onClick={() => remove(c)} aria-label={`Delete ${c.name}`}><Trash2 size={12} /></button>
              </div>
              <SendTo from="characterz" kind="text" item={{ title: c.name, text: [c.bio, c.details?.biography, c.details?.appearance].filter(Boolean).join("\n\n") }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
