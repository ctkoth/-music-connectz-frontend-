// A DAW session in a collab's shared storage: put one there, open it here, and send a save back.
//
// On this device it is an ordinary session whose row also says `shared`: which collab and file it is, the `rev` it was opened at or
// last saved as, and `of`, the edit that save holds (so what hasn't been sent yet is known). It is kept off the member's own account:
// its sounds are already stored once, against the plan that covers the collab.
import { api, apiBlob } from "../api.js";
import { getSource, listSessions, loadSession, noteSession, putSource, saveSession } from "./store.js";

const at = (deal) => `/api/economy/collab/${deal}/space/`;
const OFF_ACCOUNT = { on: false, optedOut: true };
const STORE_MS = 600_000;

export const turn = (deal, file, what) => api(`${at(deal)}files/${file}/turn/`, { method: "POST", body: { do: what } });

/** Sends the sounds the collab doesn't have yet. `onStep(pct)` by size. Each lands on its own, so a try again sends only the rest. */
async function sendSounds(deal, session, onStep) {
  const have = new Set((await api(`${at(deal)}sounds/`)).have);
  const todo = [];
  for (const src of Object.keys(session.sources || {})) if (!have.has(src)) { const b = await getSource(src).catch(() => null); if (b) todo.push([src, b]); }
  const total = todo.reduce((n, [, b]) => n + b.size, 0) || 1;
  let up = 0;
  for (const [src, blob] of todo) {
    const form = new FormData();
    form.append("src", src); form.append("file", blob, `${src}.wav`);
    await api(`${at(deal)}sounds/`, { method: "POST", body: form, timeoutMs: STORE_MS,
      onProgress: (p) => onStep?.(Math.min(99, Math.floor(((up + (blob.size * (p.pct || 0)) / 100) / total) * 100))) });
    up += blob.size;
  }
}

/** What putting a session there would add, in MB. */
export async function sizeToShare(session) {
  let n = 0;
  for (const src of Object.keys(session?.sources || {})) n += (await getSource(src).catch(() => null))?.size || 0;
  return n / 1048576;
}

/** Puts one of this device's sessions in a collab. The member's own stays as it is; the shared one is a session of its own. */
export async function putSession(deal, id, onStep) {
  const row = await loadSession(id);
  if (!row) throw new Error("That session isn't on this device.");
  await sendSounds(deal, row.session, onStep);
  const r = await api(`${at(deal)}session/`, { method: "PUT", body: { app: row.app, name: row.session.name, session: row.session } });
  const mine = await freeId(r.id), updated = Date.now();
  await saveSession(mine, row.app, row.session, OFF_ACCOUNT, { past: [], future: [] }, updated);
  await noteSession(mine, { shared: { deal, file: r.id, rev: r.rev, name: r.name, of: updated } });
  return { id: mine, app: row.app };
}

/** The local session that is this shared file, if it has been opened here before. */
const mineOf = async (file) => (await listSessions()).find((r) => r.shared?.file === file)?.id || "";
async function freeId(file) {
  const id = `shared-${file}`;
  return (await loadSession(id)) ? `${id}-${Math.random().toString(36).slice(2, 8)}` : id;
}

async function fetchSound(url) {
  try { const r = await fetch(url); if (r.ok) return await r.blob(); } catch { /* the bucket won't answer a script: ask our server for it */ }
  try { return await apiBlob(`${new URL(url).pathname}?via=1`); } catch { return null; }
}

/** Brings the newest onto this device. `own` makes it a session of the member's own, no longer joined to the collab. */
export async function pull(deal, file, { id = "", own = false, version = "", onStep } = {}) {
  const d = await api(`${at(deal)}files/${file}/${version ? `?v=${version}` : ""}`);
  const all = Object.entries(d.sounds || {}), total = all.reduce((n, [, s]) => n + s.size_bytes, 0) || 1;
  let got = 0;
  for (const [src, s] of all) {
    if (!(await getSource(src).catch(() => null))) { const b = await fetchSound(s.url); if (b) await putSource(src, b); }
    got += s.size_bytes; onStep?.(Math.min(99, Math.floor((got / total) * 100)));
  }
  const updated = Date.now();
  if (own) {
    const mine = `ses-${Math.random().toString(36).slice(2, 10)}${updated.toString(36)}`;
    await saveSession(mine, d.app, { ...d.session, name: d.name.slice(0, 60) }, undefined, undefined, updated);
    return { id: mine, app: d.app };
  }
  const here = id || await mineOf(file) || await freeId(file);
  await saveSession(here, d.app, { ...d.session, name: d.name.slice(0, 60) }, OFF_ACCOUNT, { past: [], future: [] }, updated);
  await noteSession(here, { shared: { deal, file, rev: d.rev, name: d.name, of: updated } });
  return { id: here, app: d.app };
}

export const unsentIn = (row) => !!row?.shared && row.updated !== row.shared.of;

/** Opening a shared session: the newest first, unless this device holds work that hasn't been sent (that is never replaced). */
export async function openShared(deal, file, onStep) {
  const id = await mineOf(file);
  const row = id ? await loadSession(id) : null;
  if (!row) return pull(deal, file, { onStep });
  if (unsentIn(row)) return { id, app: row.app };
  const d = await api(`${at(deal)}files/${file}/`).catch((e) => { if (e.status) throw e; return null; });    // offline: what is here opens
  return d && d.rev !== row.shared.rev ? pull(deal, file, { id, onStep }) : { id, app: row.app };
}

/** Sends this device's copy. Without the turn, or on top of something newer, the server keeps it as a file of its own (`own`). */
export async function saveShared(id, onStep) {
  const row = await loadSession(id);
  if (!row?.shared) throw new Error("That session isn't in a collab any more.");
  const { deal, file, rev } = row.shared;
  await sendSounds(deal, row.session, onStep);
  const r = await api(`${at(deal)}session/`, { method: "PUT", body: { app: row.app, name: row.session.name, session: row.session, file_id: file, rev } });
  const shared = { deal, file: r.id, rev: r.rev, name: r.name, of: row.updated };
  await noteSession(id, { shared });
  return { ...r, shared };
}
