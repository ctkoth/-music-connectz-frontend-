// "Coach this track": the member's own SoundCloud track, fetched once by the server.
//
// Same OAuth trip as the import (SoundCloudImport.jsx): the marker tells
// /oauth/callback what the single-use code is for. No token is ever here — the
// code goes to the coach endpoint, which spends it and keeps nothing.
import { api } from "./api.js";
import { PROVIDERS, REDIRECT, clearFlowMarkers, pkceChallenge, rand } from "./oauthProviders.jsx";

const MARK = "mcz_sc_coach";
const OUTCOME = "mcz_sc_coach_outcome";

/** Leaves for SoundCloud. Throws with a sentence when it can't. */
export async function startTrackCoach(appKey, postId) {
  const config = await api("/api/auth/oauth-config/", { auth: false });
  if (!config?.soundcloud) throw new Error("SoundCloud isn't connected on this server yet.");
  clearFlowMarkers();
  const state = rand();
  const verifier = rand();
  sessionStorage.setItem("mcz_oauth_provider", "soundcloud");
  sessionStorage.setItem("mcz_oauth_state", state);
  sessionStorage.setItem("mcz_oauth_verifier", verifier);
  sessionStorage.setItem(MARK, JSON.stringify({ appKey, postId }));
  const sc = PROVIDERS.find((p) => p.key === "soundcloud");
  window.location.href = sc.auth(encodeURIComponent(config.soundcloud), state, await pkceChallenge(verifier));
}

export const trackCoachPending = () => !!sessionStorage.getItem(MARK);

/** Called by OAuthCallback. Returns the app to land on; the score, or why there
 *  isn't one, is left for that app's coach screen. The marker goes either way. */
export async function finishTrackCoach(code, verifier) {
  const { appKey, postId } = JSON.parse(sessionStorage.getItem(MARK));
  sessionStorage.removeItem(MARK);
  sessionStorage.removeItem("mcz_oauth_verifier");
  let outcome;
  try {
    outcome = { out: await api(`/api/${appKey}/coach/`, {
      method: "POST",
      body: { soundcloud_post_id: postId, code, redirect_uri: REDIRECT, code_verifier: verifier || "" },
      // Longer than the server's own budget, so the server's answer wins.
      timeoutMs: 150000,
    }) };
  } catch (e) {
    outcome = { error: e.message || "The coach couldn't take that one." };
  }
  sessionStorage.setItem(OUTCOME, JSON.stringify({ appKey, ...outcome }));
  return appKey;
}

/** The waiting outcome for this coach, once. Another coach's is left alone. */
export function takeTrackOutcome(appKey) {
  try {
    const o = JSON.parse(sessionStorage.getItem(OUTCOME) || "null");
    if (!o || o.appKey !== appKey) return null;
    sessionStorage.removeItem(OUTCOME);
    return o;
  } catch { return null; }
}
