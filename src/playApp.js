// Is this page running inside the Google Play app, which apps does that app have, and what may never be bought in it?
//
// One file on purpose. The Play app is this same website opened by a small Android app (a Trusted Web Activity), so nothing about the
// page itself says where it is; and Google does not allow an app to sell digital things unless it uses Google's own billing. Every
// screen that hides something asks here, and api.js refuses a purchase here too, so a button somebody forgets cannot sell anything.
//
// How it knows: the Android app adds ?app=play to the address it opens (MainActivity.kt), and Chrome names the app as where the page
// came from. It is remembered for THIS TAB only (sessionStorage): the app and the phone's own Chrome share localStorage, so
// remembering it there would switch the website itself into the Play version.
//
// Pure apart from detect(), so it runs under plain node (playApp.test.mjs).
export const PLAY_PACKAGE = "net.musicconnectz.app";
const KEY = "mcz_play_app";

export function detect(win = typeof window === "undefined" ? null : window) {
  if (!win) return false;
  let kept = "";
  try { kept = win.sessionStorage?.getItem(KEY) || ""; } catch { /* storage blocked: the address and the referrer still say */ }
  if (kept === "1") return true;
  let asked = false;
  try { asked = new URLSearchParams(win.location?.search || "").get("app") === "play"; } catch { /* not an address */ }
  const from = String(win.document?.referrer || "");
  const yes = asked || from.startsWith(`android-app://${PLAY_PACKAGE}/`) || from === `android-app://${PLAY_PACKAGE}`
    || from.startsWith(`android-app://${PLAY_PACKAGE}.debug`);
  if (yes) try { win.sessionStorage?.setItem(KEY, "1"); } catch { /* asked again on the next load */ }
  return yes;
}

let on = null;
export function inPlay() {
  if (on === null) on = detect();
  return on;
}
/** Tests only. */
export const setPlayForTest = (v) => { on = v; };

/** Take ?app=play off the address once it has been read, so a link copied from inside the app is the ordinary link. */
export function tidyAddress(win = window) {
  try {
    const u = new URL(win.location.href);
    if (u.searchParams.get("app") !== "play") return;
    u.searchParams.delete("app");
    win.history.replaceState(win.history.state, "", u.pathname + u.search + u.hash);
  } catch { /* the extra words in the address harm nothing */ }
}

// The first Play release (Corey, Dec 2026: "a strong MVP for the APK, AAB"). Everything else stays on the website, with the same account.
// Adding an app here is adding it to the store listing, the Data safety form and the content rating too.
export const PLAY_TABS = new Set([
  "toolz", "onboardz",
  "songz", "singz", "rapz", "guitarz", "bassz", "keyz", "drumz", "violinz", "flutez", "saxz", "clarinetz", "trumpetz", "producez", "dancez", "actz", "mimez",
  "arsenal", "mixconnectz", "metz", "tunerz", "chordz", "breathz", "bookz",
  "sentencez", "sentenceconnectz",
  "postz", "discover", "messagez", "profilez", "personaz", "voicez", "filez", "logz",
  "membershipz", "settingz", "soundz", "bugz",
]);

/** Can this tab be opened here? Always, anywhere but in the Play app. */
export const playHas = (tab, play = inPlay()) => !play || PLAY_TABS.has(tab);

// What is said when something points at an app the Play version doesn't have.
export const notHereLine = (label) => `${label} isn't in the Android app yet. It's on the Music ConnectZ website, with the same account.`;

// Requests that take money (a card, or the wallet's cash) for something digital. Refused before they are sent.
// 🍥 are earned and never sold, so what they buy is not a purchase and is not on this list.
const SELLS = [
  /^\/api\/economy\/checkout\//, /^\/api\/economy\/(founding|premium|statz)\/checkout\//, /^\/api\/economy\/founding\/claim\//,
  /^\/api\/economy\/membership\/upgrade\//, /^\/api\/economy\/energy\/buy\//, /^\/api\/economy\/promptz\/buy\//,
  /^\/api\/economy\/specz\/buy\//, /^\/api\/economy\/autotopup\/$/, /^\/api\/economy\/beatz\/\d+\/purchase\//,
  /^\/api\/economy\/merch\/(shop\/)?\d+\/buy\//, /^\/api\/economy\/postz\/\d+\/sale\//,
  /^\/api\/lessonz\/bookings\/$/, /^\/api\/lessonz\/posts\/\d+\/unlock\//,
];
export const NO_BUY = "That can't be bought in the Android app. Nothing was charged.";
export const sellsHere = (path, method = "GET", play = inPlay()) =>
  play && String(method).toUpperCase() !== "GET" && SELLS.some((r) => r.test(String(path).split("?")[0]));
