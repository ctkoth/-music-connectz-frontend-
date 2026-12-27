import { inPlay } from "./playApp.js";

// Which native platform this page is in. Reads window.Capacitor rather than importing
// @capacitor/core, so it runs under plain node (the tests) and costs nothing on the web.
//
// iOS 1.0 ships without three things (play/apple-decisions-memo.md): ads, third-party
// sign-in, and purchases. Each is hidden here by ONE flag, so putting one back in 1.1 is
// a one-line change and nothing about the web, Android or desktop builds moves.
export const isIOS = () => {
  try {
    return typeof window !== "undefined" && window.Capacitor?.getPlatform?.() === "ios";
  } catch {
    return false;
  }
};

/** AdMob and the AdZ screen. A rewarded ad needs the real iOS app id and the tracking prompt. */
export const HIDE_ADS = () => isIOS();
/** Premium, StatZ and PromptZ checkout. Apple and Google both want their own billing for these; the Play app gets it after its first
 *  test (backend GOOGLE_PLAY.md section 9), and until then sells nothing. */
export const HIDE_PURCHASES = () => isIOS() || inPlay();
/** Google/GitHub/Spotify… sign-in. Apple wants Sign in with Apple beside any of them. */
export const HIDE_SOCIAL_LOGIN = () => isIOS();
/** HealthZ (sleep and conditions). Health data gets its own scrutiny on iOS and the privacy answers for
 *  1.0 do not cover it, so it waits for 1.1 (play/apple-decisions-memo.md). */
export const HIDE_HEALTH = () => isIOS() || inPlay();
/** Beliefs, orientation, substance use, rating looks, distance and the casino look: not in the first Play release. Each is its own
 *  line on Google's Data safety form or content rating, and none of them is what a music coach is for. They stay on the website. */
export const HIDE_SENSITIVE = () => inPlay();
/** Links to install the .apk, .exe or .aab. Google does not allow an app that offers another way to install itself. */
export const HIDE_DOWNLOADS = () => inPlay();
