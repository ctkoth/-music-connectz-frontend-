// VideoZ's videos, kept on this device (IndexedDB) so that closing the tab, a reload or a crash loses nothing. A project in the editor points at its
// files by addresses that die with the tab; here the files themselves are kept once each and a project names them. `pack` and `unpack` are pure and
// tested. Nothing here reaches the server.
const DB = "mcz_videoz";
const DAY = 86400000;

/** A project as it is stored: every file by its id. A file that was already lost keeps the id it had, in case it comes back. */
export const pack = (p, idOf) => ({ ...p, clips: p.clips.map(({ src, lost, ...c }) => { const id = lost || (src ? idOf(src) : ""); return id ? { ...c, file: id } : c; }) });
/** Back again: `urlOf(id)` is a fresh address, or "" for a file that isn't on this device any more. -> { project, lost: names } */
export function unpack(row, urlOf) {
  const lost = [], clips = (row?.clips || []).map(({ file, ...c }) => { if (!file) return { ...c, src: "" }; const src = urlOf(file); if (!src) lost.push(c.name || c.kind); return src ? { ...c, src } : { ...c, src: "", lost: file }; });
  return { project: { ...row, clips }, lost: [...new Set(lost)] };
}
export const filesOf = (row) => [...new Set((row?.clips || []).map((c) => c.file).filter(Boolean))];
/** Which kept files nothing uses any more. One put away in the last day is left: another tab may be about to name it. */
export const unused = (files, rows, now) => { const used = new Set(rows.flatMap((r) => filesOf(r.project))); return files.filter((f) => !used.has(f.id) && now - (f.at || 0) > DAY).map((f) => f.id); };

const ask = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function open() {
  if (typeof indexedDB === "undefined") throw new Error("This browser isn't keeping files for this site.");
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore("projects", { keyPath: "id" }); r.result.createObjectStore("files", { keyPath: "id" }); };
  return ask(r);
}
async function run(store, mode, fn) {
  const db = await open();
  try {
    return await new Promise((ok, no) => { const tx = db.transaction(store, mode); let out; Promise.resolve(fn(tx.objectStore(store))).then((v) => { out = v; }, no); tx.oncomplete = () => ok(out); tx.onabort = tx.onerror = () => no(tx.error || new Error("This device wouldn't keep it. It may be out of space.")); });
  } finally { db.close(); }
}

export const listProjects = () => run("projects", "readonly", (s) => ask(s.getAll())).then((rows) => rows.sort((a, b) => b.updated - a.updated));
export const saveProject = (row) => run("projects", "readwrite", (s) => ask(s.put(row)));

// The address a file has in this tab, both ways.
const ids = new Map(), urls = new Map();
export const idOf = (src) => ids.get(src) || "";
/** Keep the file behind an address of this tab. The same address twice is the same file. -> its id */
export async function keepFile(src) {
  if (!src || ids.has(src)) return idOf(src);
  const blob = await (await fetch(src)).blob(), id = `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  ids.set(src, id); urls.set(id, src);
  try { await run("files", "readwrite", (s) => ask(s.put({ id, blob, at: Date.now() }))); } catch (e) { ids.delete(src); urls.delete(id); throw e; }
  return id;
}
/** Open a kept project: its files get addresses in this tab. */
export async function openProject(id) {
  const row = await run("projects", "readonly", (s) => ask(s.get(id)));
  if (!row) throw new Error("That video isn't on this device any more.");
  for (const f of filesOf(row.project)) {
    if (urls.has(f)) continue;
    const kept = await run("files", "readonly", (s) => ask(s.get(f)));
    if (kept?.blob) { const src = URL.createObjectURL(kept.blob); urls.set(f, src); ids.set(src, f); }
  }
  return { row, ...unpack(row.project, (f) => urls.get(f) || "") };
}
/** Remove a project, and every file no other project uses. */
export async function removeProject(id) {
  const row = await run("projects", "readonly", (s) => ask(s.get(id)));
  await run("projects", "readwrite", (s) => ask(s.delete(id)));
  const others = new Set((await listProjects()).flatMap((r) => filesOf(r.project)));
  for (const f of filesOf(row?.project)) if (!others.has(f)) await run("files", "readwrite", (s) => ask(s.delete(f)));
}
/** Clear out files left behind by clips that were deleted. */
export async function sweepFiles() {
  const rows = await listProjects(), files = await run("files", "readonly", (s) => new Promise((ok, no) => { const out = [], c = s.openCursor(); c.onerror = () => no(c.error); c.onsuccess = () => { const r = c.result; if (!r) return ok(out); out.push({ id: r.value.id, at: r.value.at }); r.continue(); }; }));
  for (const id of unused(files, rows, Date.now())) if (!urls.has(id)) await run("files", "readwrite", (s) => ask(s.delete(id)));
}
