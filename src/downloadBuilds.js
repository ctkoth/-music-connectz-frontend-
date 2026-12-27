// Where the installed builds actually live — one place, so every screen that
// offers a download (SpecZ, the logged-out homepage) points at the same URL
// and can't drift apart.
//
// Both are built by CI on every push to main that touches `desktop/**` or
// `android/**` and published to a fixed release tag, so these links never go
// stale and never need a version in them.
import { HIDE_DOWNLOADS } from "./platform.js";

const REPO = "https://github.com/ctkoth/-music-connectz-frontend-/releases/download";

export const BUILDS = [
  { key: "win", emoji: "🪟", label: "Windows installer (.exe)",
    href: `${REPO}/exe-latest/MusicConnectZ-Setup.exe`,
    note: "Puts Music ConnectZ on your desktop and in the Start menu." },
  { key: "win-portable", emoji: "🥾", label: "Windows, portable (.exe)",
    href: `${REPO}/exe-latest/MusicConnectZ.exe`,
    note: "One file, installs nothing — run it from anywhere." },
  { key: "android", emoji: "🤖", label: "Android (.apk)",
    href: `${REPO}/apk-latest/MusicConnectZ.apk`,
    note: "Sideload build. Play Store release is separate." },
  // The Play bundle is the BACKEND's Android build (android/, the Trusted Web Activity), signed with the upload key and published
  // to its aab-latest release only when signed. This repo's Capacitor workflow used to publish one too, signed with the DEBUG key
  // and targeting API 34, which Play refuses on both counts; it no longer makes one.
  { key: "android-aab", emoji: "📦", label: "Android App Bundle (.aab)",
    href: "https://github.com/ctkoth/music-connectz-backend/releases/download/aab-latest/MusicConnectZ.aab",
    note: "Signed, for uploading to Google Play. It does not install on a phone." },
];

export const WINDOWS_EXE = BUILDS[0];

// Best-effort device detection so Landing and Register — which show ONE
// download tile, not a list — offer the build that actually installs on the
// visitor's device instead of defaulting to Windows for everyone, Android
// included. navigator.userAgent is spoofable; that's fine here, since the
// worst case is a visitor sees the "wrong" tile and the full list in SpecZ
// still has every option regardless of what this guesses.
export function detectPlatform() {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent || "";
  const hint = navigator.userAgentData?.platform || "";
  if (/android/i.test(ua) || /android/i.test(hint)) return "android";
  // Chrome's "Desktop site" on Android reports a Linux PC. A finger as the
  // PRIMARY pointer (the same test useScreenShape.js uses) is that phone; a
  // touchscreen Linux laptop still has a mouse as its primary pointer.
  const coarse = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  if (/linux/i.test(ua) && !/CrOS/.test(ua) && navigator.maxTouchPoints > 0 && coarse) return "android";
  // iPhone/iPad (an iPad says "Macintosh" but has touch). Neither build runs
  // there, so offering one is a dead end on the signup page.
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  if (/windows/i.test(ua) || /windows/i.test(hint)) return "win";
  return "other";
}

// The single tile Landing/Register lead with. Android on an Android visitor,
// the Windows installer for everyone else (iOS/Mac/Linux have no build yet,
// so Windows stays the fallback rather than showing nothing).
export function recommendedBuild() {
  if (HIDE_DOWNLOADS() || detectPlatform() === "ios") return null;
  return BUILDS.find((b) => b.key === detectPlatform()) || WINDOWS_EXE;
}

// What a platform is offered (Corey: take the .apk off desktop). The .apk installs only on an Android phone, so only an Android
// visitor sees it; on a computer it was a file to carry across, and is gone. The Play bundle (.aab) is shown on a computer, which
// is where Play Console is used — for now (Corey will say when to take it down). Pure on `platform` so it can be tested.
export function buildsFor(platform) {
  if (HIDE_DOWNLOADS()) return [];
  return BUILDS.filter((b) => (b.key === "android" ? platform === "android" : b.key === "android-aab" ? platform !== "ios" : true));
}

/** The Play bundle link on a computer (Windows, Mac, Linux or unidentified); never on a phone, where it would not install. */
export function aabOnDesktop(platform = detectPlatform()) {
  return !HIDE_DOWNLOADS() && (platform === "win" || platform === "other");
}
