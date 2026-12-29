// What a SIGNED-IN member does, sent to the owner-only path (backend memberpath.py): where they joined from, a tab they opened, an app
// file they pressed download on. Navigation only — never content. Fire and forget, outside any guard a feature depends on, and silent
// when nobody is signed in (a count must never touch a page). The server ignores a `join` for any account older than half an hour,
// so calling it on every sign-in is safe and cannot rewrite where somebody came from.
import { api, tokenStore } from "./api.js";
import { stepBody } from "./memberStepCore.js";
import { deviceShape } from "./useScreenShape.js";

export function memberStep(kind, key = "") {
  const body = stepBody(kind, key);
  if (!body) return false;
  try { if (!tokenStore.get()) return false; } catch { return false; }
  api("/api/economy/memberstep/", { method: "POST", body: { ...body, device: deviceShape() } }).catch(() => {});
  return true;
}
