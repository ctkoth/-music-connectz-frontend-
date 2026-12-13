// JournalZ wave 3 — something to write when the page is blank: prompts and templates. The server decides what a
// prompt is, which is today's, and how many templates a plan keeps (apps/economy/journalz_prompts.py); this only
// puts the words in the composer and builds the request, and never overwrites what the member already wrote.

/** A prompt goes in as the first line of the body, or after what is already there. Nothing is replaced. */
export function withPrompt(body, text) {
  const t = String(text || "").trim();
  const cur = String(body || "");
  if (!t) return cur;
  if (!cur.trim()) return `${t}\n\n`;
  if (cur.includes(t)) return cur;                       // pressing it twice must not stack the same question
  return `${cur.replace(/\s+$/, "")}\n\n${t}\n\n`;
}

/**
 * What the composer holds after a template is used. A title already typed stays; a body already typed keeps its words
 * and the skeleton is added after it; tags are merged up to the plan's tag count.
 */
export function withTemplate({ title = "", body = "", tags = [] } = {}, t = {}, tagCap = null) {
  const have = String(body || "");
  const add = String(t.body || "");
  const nextBody = !add ? have : !have.trim() ? add : have.includes(add) ? have : `${have.replace(/\s+$/, "")}\n\n${add}`;
  const merged = [...(tags || [])];
  for (const x of t.tags || []) if (!merged.includes(x)) merged.push(x);
  const room = tagCap == null ? merged : merged.slice(0, Math.max(tagCap, (tags || []).length));
  return { title: String(title || "").trim() ? title : String(t.title || ""), body: nextBody, tags: room };
}

/** The request that saves the composer as a template. Only the three things a template holds. */
export function saveBody(name, { title = "", body = "", tags = [] } = {}) {
  return { name: String(name || "").trim(), title: String(title || ""), body: String(body || ""), tags: tags || [] };
}

/** Whether there is anything to save, and what is missing in words. */
export function saveProblem(name, { title = "", body = "" } = {}) {
  if (!String(name || "").trim()) return "Name it first.";
  if (!String(title || "").trim() && !String(body || "").trim()) return "Write a title or some body first — an empty template starts nothing.";
  return "";
}

/** "2 of 3 templates of your own" / unlimited. */
export function quotaLine(s) {
  if (!s) return "";
  const used = Number(s.used) || 0;
  return s.limit == null ? `${used} templates of your own · as many as you like` : `${used} of ${s.limit} templates of your own`;
}

/** A NEW template can be saved only under the count; saving over a name is always allowed (the server's rule). */
export function canSaveNew(s, name = "") {
  if (!s || s.limit == null) return true;
  if ((s.mine || []).some((t) => t.name.toLowerCase() === String(name).trim().toLowerCase())) return true;
  return (Number(s.used) || 0) < s.limit;
}

/** The next prompt in a list after `key`, wrapping; with no current one, the first. */
export function nextPrompt(list, key) {
  const rows = list || [];
  if (!rows.length) return null;
  const i = rows.findIndex((p) => p.key === key);
  return rows[(i + 1) % rows.length];
}
