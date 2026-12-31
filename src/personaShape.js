// A member's PersonaZ as every screen should read them (runs in node). Some old saves hold the printed form of the record where its name goes
// ("{'name': 'Independent Artist', 'emoji': '🎤', 'skills': []}"), and some hold the label where the key goes. Both left a PersonaZ showing
// as code with no skills to tap. This turns them back into the PersonaZ they were; the next save keeps the repair.
import { PERSONA_LABELS } from "./personaSkills.js";

const plain = (s) => String(s || "").toLowerCase().replace(/[^a-z]/g, "");
const KEY_OF = { dj: "deejay" };
for (const [key, label] of Object.entries(PERSONA_LABELS)) { KEY_OF[plain(key)] = key; KEY_OF[plain(label)] = key; }

/** The record inside a printed one, or null when the text is an ordinary name. */
function unprint(text) {
  const t = String(text || "").trim();
  if (!t.startsWith("{")) return null;
  for (const s of [t, t.replace(/'/g, '"')]) {
    try { const o = JSON.parse(s); if (o && typeof o === "object") return o; } catch { /* cut short, or not that form */ }
  }
  // Cut off at the length limit: the name comes first, so it is still whole.
  const name = /["']name["']\s*:\s*(["'])(.*?)\1/.exec(t)?.[2];
  return name ? { name, skills: [] } : null;
}

function one(raw) {
  const p = typeof raw === "string" ? { key: raw, name: raw, skills: [] } : raw && typeof raw === "object" ? raw : {};
  const inner = unprint(p.name) || unprint(p.key);
  const name = inner ? inner.name || inner.key || "" : p.name || p.key || "";
  const old = inner ? inner.key || name : p.key || name;
  const key = KEY_OF[plain(old)] || KEY_OF[plain(name)] || old;
  const skills = [...(Array.isArray(p.skills) ? p.skills : []), ...(Array.isArray(inner?.skills) ? inner.skills : [])]
    .map((s) => (typeof s === "string" ? { name: s } : s)).filter((s) => s?.name);
  return { ...p, key, name: name || key, skills };
}

/** Every PersonaZ once, in order. A broken copy beside a good one joins it: no skill is dropped. */
export function personaList(personas) {
  const out = new Map();
  for (const p of (personas || []).map(one)) {
    if (!p.key) continue;
    const had = out.get(p.key);
    const names = new Set((had?.skills || []).map((s) => s.name));
    out.set(p.key, had ? { ...p, ...had, skills: [...had.skills, ...p.skills.filter((s) => !names.has(s.name))] } : p);
  }
  return [...out.values()];
}
