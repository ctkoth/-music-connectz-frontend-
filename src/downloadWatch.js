// What a signed-in member downloads, for the owner's list: the app it came from and the TYPE of file ("songz.png"), never its name
// or contents (memberpath.py keeps nothing else). One listener for every download link in the app, so a new one is covered the day
// it ships. Main site only: main.jsx starts it, the standalone apps do not.
import { downloadKey } from "./memberStepCore.js";
import { memberStep } from "./memberStep.js";
import { currentTab } from "./tabOpen.js";

export function startDownloadWatch() {
  const note = (a) => {
    try {
      const k = downloadKey(currentTab(), a.getAttribute("download"), a.href);
      if (k) memberStep("download", k);
    } catch { /* a count never breaks a download */ }
  };
  document.addEventListener("click", (e) => { const a = e.target?.closest?.("a[download]"); if (a) note(a); }, true);
  // Most savers click a link they never put on the page, and that click never reaches the document.
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function clickAndNote() {
    if (!this.isConnected && this.hasAttribute("download")) note(this);
    return click.call(this);
  };
}
