// What a report about an AI answer carries: a name for the thing and the words the member was shown. Most answers are
// never stored, so the words have to travel with the report. Pure, so it runs under plain node.
export const EXCERPT_MAX = 4000;          // the server's own cap (apps/economy/moderation.py)
const SKIP = /(^|_)(id|key|url|urls|image|mask|media|token|src|links?|shop|price|took|against|sources|exports|share|share_url|photo|kept_photo|doors?)$/i;

// Every sentence in an answer, in the order it was given. Numbers, ids, links and file data are not the AI's words.
export function aiWords(x) {
  const out = [];
  const walk = (v, k) => {
    if (out.length > 300 || v == null || (k && SKIP.test(k))) return;
    if (typeof v === "string") { const t = v.trim(); if (t && !/^(data|blob):/i.test(t) && !out.includes(t)) out.push(t); }
    else if (Array.isArray(v)) v.forEach((y) => walk(y));
    else if (typeof v === "object") for (const [n, y] of Object.entries(v)) walk(y, n);
  };
  walk(x);
  return out.join("\n");
}

// A picture, clip or song is named by its address. File data held only in this browser has none the owner could open.
function address(media) {
  const m = String(media || "");
  if (/^https?:\/\//i.test(m)) return m;
  return /^\/[^/]/.test(m) ? `${globalThis.location?.origin || ""}${m}` : "";
}

export function aiExcerpt(said, media) {
  const file = address(media);
  const tail = file ? `\nFile: ${file}` : "";
  return (aiWords(said).slice(0, Math.max(0, EXCERPT_MAX - tail.length)) + tail).trim();
}

// `ai:<app>:<id>`. An answer with no id of its own is named by its words, so two reports of it meet in one row.
export function aiRef(app, id, excerpt) {
  let name = String(id ?? "").replace(/[^\w-]/g, "").slice(0, 80);
  if (!name) {
    let h = 5381;
    for (const c of excerpt) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
    name = `w${h.toString(36)}`;
  }
  return `ai:${app}:${name}`;
}
