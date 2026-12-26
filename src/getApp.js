// Fetching the new Android app from inside the old one. A download started inside the app goes nowhere, so Chrome fetches it.
import { appShell } from "./externalAuth.js";
import { BUILDS } from "./downloadBuilds.js";
import { copyText } from "./copyText.js";

/** -> a sentence to show, or "" when Chrome opened. */
export async function getNewApp() {
  const url = BUILDS.find((b) => b.key === "android").href;
  try {
    if (appShell() !== "android") throw new Error("no browser plugin");
    const { Browser } = await import("@capacitor/browser");
    await Browser.open({ url });
    return "";
  } catch { return await copyText(url) ? "Link copied. Paste it into Chrome to download it." : "Open musicconnectz.net in Chrome and download the Android app."; }
}
