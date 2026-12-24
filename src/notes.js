// SentenceZ's notes: the pure part, with no imports, so it runs under plain node.
// A note is one kept work (src/workSave.js, app "sentencez"); this device also keeps an index so the list works offline.
export const INDEX_KEY = "mcz_notes";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The HTML a note opens with. Notes written before formatting held plain `text`, one lyric line per line. */
export function noteHtml(data) {
  if (typeof data?.html === "string") return data.html;
  const text = String(data?.text || "").replace(/\r\n?/g, "\n");
  return text ? text.split("\n").map((l) => `<p>${esc(l)}</p>`).join("") : "";
}

/** The list: every note on the account or this device, once each, newest first, matching the search. */
export function mergeNotes(remote, local, query = "") {
  const by = new Map();
  for (const n of [...(remote || []), ...(local || [])]) {
    const had = by.get(n.wid);
    const meta = { pinned: !!(n.pinned ?? had?.pinned), folder: n.folder ?? had?.folder ?? "", tags: n.tags ?? had?.tags ?? [] };   // a device copy has no pin, folder or tags: keep the account's
    if (!had || Number(n.updated) > Number(had.updated)) by.set(n.wid, { wid: n.wid, name: n.name || "", updated: Number(n.updated) || 0, ...meta });
    else if (n.pinned !== undefined || n.folder !== undefined) by.set(n.wid, { ...had, ...meta });
  }
  const q = query.trim().toLowerCase();
  return [...by.values()].filter((n) => !q || n.name.toLowerCase().includes(q)).sort((a, b) => (b.pinned - a.pinned) || (b.updated - a.updated));
}

/** What a note is listed as: its title, else its first line. */
export const noteName = (title, text) => String(title || "").trim() || String(text || "").trim().split("\n")[0].slice(0, 80) || "Untitled";

export const wordCount = (text) => (String(text || "").trim().match(/\S+/g) || []).length;

/** A whole document, for Word (.doc is HTML that Word opens) and for printing. `html` comes from the editor's own schema. */
/** A checklist item is a live checkbox in the editor; Word and a print page get a plain ☐ or ☑ in front of the words instead. */
export function exportHtml(html) {
  return String(html || "").replace(/<li\b[^>]*data-type="taskItem"[^>]*>\s*<label>[\s\S]*?<\/label>\s*<div>/g,
    (m) => `<li style="list-style:none"><div style="display:inline-block;vertical-align:top">${/data-checked="true"/.test(m) ? "☑" : "☐"}&nbsp;</div><div style="display:inline-block;vertical-align:top">`)
    // Word does not know <figure>: a placed picture becomes an aligned block with its caption as a line under it.
    .replace(/<figure\b[^>]*data-align="(left|center|right)"[^>]*>([\s\S]*?)<\/figure>/g, (_, side, inner) =>
      `<div align="${side}" style="text-align:${side};margin:6pt 0">${inner.replace(/<figcaption>/g, `<p align="${side}" style="font-size:10pt;font-style:italic">`).replace(/<\/figcaption>/g, "</p>")}</div>`);
}

export function noteDocument(title, html) {
  const heading = esc(String(title || "").trim() || "Untitled");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${heading}</title><style>
@page { margin: 2.2cm; } body { font-family: Georgia, serif; color: #111; background: #fff; line-height: 1.6; font-size: 12pt; }
p { margin: 0 0 6pt; min-height: 1em; } blockquote { border-left: 3px solid #999; padding-left: 10pt; }
table { border-collapse: collapse; width: 100%; margin: 6pt 0; } td, th { border: 1px solid #888; padding: 4pt 6pt; vertical-align: top; } th { background: #eee; text-align: left; } td p, th p { margin: 0; } a { color: #1a55b8; } img { max-width: 100%; height: auto; }
</style></head><body><h1>${heading}</h1>${exportHtml(html)}</body></html>`;
}
