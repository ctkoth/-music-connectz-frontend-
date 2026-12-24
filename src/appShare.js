// Sharing from inside the APK. Android's WebView has no `navigator.share` and the app has no address bar, so every
// share button that tests for `navigator.share` was hidden there and a page had no link anybody could get at.
// An APK built with the Share plugin gets `navigator.share` from it, which lights up every existing share button.
// An older APK reports the plugin unavailable and keeps copying the link.
import { Capacitor } from "@capacitor/core";

export function installAppShare({ cap = Capacitor, nav = globalThis.navigator, load = () => import("@capacitor/share") } = {}) {
  if (!nav || nav.share || cap.getPlatform() !== "android" || !cap.isPluginAvailable("Share")) return false;
  nav.share = async ({ title, text, url } = {}) => {
    const { Share } = await load();
    await Share.share({ title, text, url, dialogTitle: title });
  };
  return true;
}
