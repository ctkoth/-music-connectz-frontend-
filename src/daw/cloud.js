// Open a DAW session on another device: the opt-in copy kept on the member's account.
//
// A session is made in IndexedDB on one device (store.js), so another device never saw it. When a member
// turns "Open on my other devices" on for a session, its arrangement is saved to /economy/dawz/sessions/
// and each sound goes up as an ordinary upload under their storage quota (so the cost is MB they already
// have, said before the switch). The other device lists those sessions and pulls one in when it is opened.
// The server decides what fits; nothing here invents a size limit.
import { api, apiBlob } from "../api.js";
import { getSource, loadSession, noteSession, putSource, saveSession } from "./store.js";
import { sourcesToSend } from "./cloudList.js";
import { deviceShape } from "../useScreenShape.js";

const BASE = "/api/economy/dawz/sessions/";
const enc = encodeURIComponent;
const STORE_MS = 600_000;       // after a sound has arrived, how long the server may take to put it away

/** What turning it on will add to storage: the sounds not yet uploaded, measured from the device's own copies. */
export async function sizeToSend(session, audio = {}) {
  let bytes = 0;
  for (const id of sourcesToSend(session, audio)) { const b = await getSource(id).catch(() => null); bytes += b?.size || 0; }
  return bytes;
}

export const listCloud = () => api(BASE).then((d) => d?.sessions || []);

/** "Keep everything on my account automatically", per device, on unless switched off. */
export const autoAccountOn = () => { try { return localStorage.getItem("mcz_daw_auto_account") !== "0"; } catch { return true; } };
/** A phone on mobile data, or one asked to save data: sounds are big, so nothing is sent there that wasn't asked for. */
export const onMeteredData = () => { const c = globalThis.navigator?.connection; return !!(c?.saveData || c?.type === "cellular"); };

// One send at a time for each session: two at once would each upload the same sounds and use the storage twice.
const sending = new Map();
/** Uploads the missing sounds, saves the arrangement, remembers the upload ids. Throws with the server's own sentence.
 *  `onStep(pct)` is how much of the sound is up, by size. */
export function syncSession(id, onStep) {
  const next = (sending.get(id) || Promise.resolve()).catch(() => {}).then(() => sendOne(id, onStep));
  sending.set(id, next);
  const done = () => { if (sending.get(id) === next) sending.delete(id); };
  next.then(done, done);
  return next;
}

async function sendOne(id, onStep) {
  const row = await loadSession(id);
  if (!row) throw new Error("That session isn't on this device.");
  const audio = { ...(row.cloud?.audio || {}) };
  const note = () => noteSession(id, { cloud: { on: !!row.cloud?.on, audio, syncedAt: row.cloud?.syncedAt || 0 } });
  const total = onStep ? await sizeToSend(row.session, audio) : 0;
  let up = 0;
  try {
    for (const sid of sourcesToSend(row.session, audio)) {
      const blob = await getSource(sid);
      if (!blob) continue;                                 // lost on this device: nothing to send, the session says so on open
      const form = new FormData();
      form.append("file", blob, `daw-${sid}.wav`);
      const res = await api("/api/economy/uploads/", { method: "POST", body: form, timeoutMs: STORE_MS, ...(onStep ? { onProgress: (p) => onStep(Math.min(99, Math.floor(((up + blob.size * (p.pct || 0) / 100) / total) * 100))) } : {}) });
      if (!res?.upload?.id) throw new Error("A sound didn't upload, so the session was not saved to your account.");
      audio[sid] = res.upload.id; up += blob.size;
      await note().catch(() => {});                        // each one as it lands: a closed tab carries on from here instead of sending it all twice
    }
    await api(`${BASE}${enc(id)}/`, { method: "PUT", body: { app: row.app, session: row.session, audio, updated: row.updated } });
  } catch (e) {
    // Sounds already up are remembered, so a retry sends only the rest rather than filling storage twice.
    await note().catch(() => {});
    throw e;
  }
  // `of` is the edit this copy holds, so opening the session again knows there is nothing new to send.
  await noteSession(id, { cloud: { on: true, audio, syncedAt: Date.now(), of: row.updated } });
  return row.updated;
}

/**
 * One sound: the direct media address first (no bytes through our servers), and — when the browser refuses to
 * read it, which is what a bucket without our domain in its CORS rules does — the same sound through the API.
 */
async function fetchSound(a) {
  try {
    const r = await fetch(a.url);
    if (r.ok) return await r.blob();
  } catch { /* blocked cross-origin or offline: try the API */ }
  if (!a.via_api) return null;
  try { return await apiBlob(a.via_api); } catch { return null; }
}

/** Brings the account's copy onto this device: the arrangement and every sound, then it is an ordinary local session. */
export async function pullSession(id) {
  const d = await api(`${BASE}${enc(id)}/`);
  const audio = {};
  let lost = 0;
  for (const [sid, a] of Object.entries(d.audio || {})) {
    if (!a?.url || a.missing) { lost += 1; continue; }
    const have = await getSource(sid).catch(() => null);
    if (have) { audio[sid] = a.id; continue; }
    const blob = await fetchSound(a);
    if (!blob) { lost += 1; continue; }
    await putSource(sid, blob);
    audio[sid] = a.id;
  }
  await saveSession(id, d.app, d.session, { on: true, audio, syncedAt: Date.now(), of: d.updated }, undefined, d.updated);
  return { lost, updated: d.updated };
}

/** Says this session was just opened here, so it is first in the list on every device. Never in the way of opening it. */
export async function markOpened(id) {
  await noteSession(id, { opened: Date.now(), opened_on: deviceShape() }).catch(() => {});
  await api(`${BASE}${enc(id)}/opened/`, { method: "POST", body: { on: deviceShape() } }).catch(() => { /* not on the account, or offline */ });
}

/** Removes the account's copy (and the sounds it uploaded). The copy on this device is untouched. */
export const removeCloud = (id) => api(`${BASE}${enc(id)}/`, { method: "DELETE" });
